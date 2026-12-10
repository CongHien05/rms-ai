"""Evaluate locked synthetic research candidates without fitting or selecting."""
from __future__ import annotations

import argparse
from dataclasses import replace
from datetime import date
from decimal import Decimal
import gzip
from pathlib import Path
import platform
from tempfile import TemporaryDirectory
from time import perf_counter

import numpy as np
from sklearn.metrics import (accuracy_score, average_precision_score, brier_score_loss,
                             confusion_matrix, log_loss, precision_recall_fscore_support,
                             roc_auc_score)

from .features import eligible, extract
from .predict import batch, infer, load_model
from .schemas import (DEMO_LABEL, FINAL, PROTOCOL, CandidateContext, TaskContext, canonical,
                      digest, load_protocol, read_json, write_json)
from .synthetic import read_split
from .train import labeled, vector


def calibration(y: np.ndarray, score: np.ndarray, bins: int) -> tuple[float, list[dict]]:
    order = np.argsort(score, kind="stable")
    buckets = []
    for indexes in np.array_split(order, min(bins, len(order))):
        buckets.append({"count": len(indexes), "meanProbability": float(np.mean(score[indexes])),
                        "observedRate": float(np.mean(y[indexes]))})
    ece = sum(bucket["count"] * abs(bucket["meanProbability"] - bucket["observedRate"])
              for bucket in buckets) / len(y)
    return ece, buckets


def metrics(y: np.ndarray, score: np.ndarray, threshold: float, bins: int) -> dict:
    predicted = score >= threshold
    precision, recall, f1, _ = precision_recall_fscore_support(
        y, predicted, average="binary", zero_division=0)
    ece, buckets = calibration(y, score, bins)
    return {
        "rows": len(y), "positive": int(y.sum()), "negative": int((1 - y).sum()),
        "threshold": threshold, "accuracy": accuracy_score(y, predicted),
        "precision": float(precision), "recall": float(recall), "f1": float(f1),
        "rocAuc": roc_auc_score(y, score), "averagePrecision": average_precision_score(y, score),
        "brier": brier_score_loss(y, score), "ece": ece, "logLoss": log_loss(y, score),
        "confusionMatrix": confusion_matrix(y, predicted, labels=[0, 1]).tolist(),
        "reliability": buckets,
    }


def compare_ci(rows: list[dict], y: np.ndarray, model: np.ndarray, dummy: np.ndarray,
               protocol: dict) -> dict:
    projects = {}
    for index, row in enumerate(rows):
        projects.setdefault(row["projectId"], []).append(index)
    groups = list(projects.values())
    rng = np.random.default_rng(protocol["seed"])
    improvements, aucs = [], []
    for _ in range(protocol["metrics"]["bootstrapReplicates"]):
        indexes = np.concatenate([groups[i] for i in rng.integers(0, len(groups), size=len(groups))])
        if np.unique(y[indexes]).size < 2:
            continue
        improvement = ((dummy[indexes] - y[indexes]) ** 2 - (model[indexes] - y[indexes]) ** 2).mean()
        improvements.append(improvement)
        aucs.append(roc_auc_score(y[indexes], model[indexes]))
    tail = (1 - protocol["metrics"]["bootstrapConfidence"]) / 2
    return {"projects": len(groups), "validReplicates": len(aucs),
            "brierImprovementCI": np.quantile(improvements, (tail, 1-tail)).tolist(),
            "rocAucCI": np.quantile(aucs, (tail, 1-tail)).tolist()}


def probabilities(model: dict, rows: list[dict]) -> np.ndarray:
    values = [vector(row, model["features"]) for row in rows]
    return np.array([result["probability"] for index in range(0, len(values), 100)
                     for result in batch(model, values[index:index + 100], explain=False)])


def benchmarks(model_dir: Path, record: dict, model: dict, rows: list[dict], limits: dict) -> dict:
    started = perf_counter()
    load_model(model_dir / record["file"], record["sha256"], research_only=True)
    cold_seconds = perf_counter() - started
    timings = {}
    for size in limits["batchSizes"]:
        data = [vector(row, model["features"]) for row in rows[:size]]
        if len(data) != size:
            raise ValueError("Development dataset too small for benchmark")
        for _ in range(limits["warmup"]):
            batch(model, data)
        elapsed = []
        for _ in range(limits["repetitions"]):
            started = perf_counter()
            batch(model, data)
            elapsed.append((perf_counter() - started) * 1000)
        timings[str(size)] = {"p50": float(np.quantile(elapsed, 0.5)),
                              "p95": float(np.quantile(elapsed, 0.95))}
    return {"coldLoadSeconds": cold_seconds, "warmMilliseconds": timings}


def feature_importance(model: dict, rows: list[dict], protocol: dict) -> dict:
    """Permutation delta in Brier on validation only; not candidate-level XAI."""
    y = np.array([row["label"] for row in rows])
    baseline = brier_score_loss(y, probabilities(model, rows))
    rng = np.random.default_rng(protocol["seed"])
    results = {}
    for feature in model["features"]:
        changes = []
        for _ in range(protocol["metrics"]["importanceRepeats"]):
            other = rng.permutation(len(rows))
            permuted = [
                {**row, "features": {**row["features"], feature: rows[index]["features"][feature]}}
                for row, index in zip(rows, other, strict=True)
            ]
            # Keep coupled features coherent for the two bounded relations.
            if feature in ("estimatedHours", "remainingHours"):
                valid = [i for i, row in enumerate(permuted)
                         if row["features"]["estimatedHours"] <= row["features"]["remainingHours"]]
            elif feature in ("historicalOnTimeRate", "historicalTaskCount"):
                valid = [i for i, row in enumerate(permuted)
                         if row["features"]["historicalOnTimeRate"] is None
                         or row["features"]["historicalTaskCount"] not in (None, 0)]
            else:
                valid = list(range(len(rows)))
            matched = [rows[i] for i in valid]
            original_loss = (baseline if len(valid) == len(rows)
                             else brier_score_loss(y[valid], probabilities(model, matched)))
            changes.append((brier_score_loss(y[valid], probabilities(model, [permuted[i] for i in valid]))
                            - original_loss, len(valid)))
        results[feature] = {"meanBrierIncrease": float(np.mean([delta for delta, _ in changes])),
                            "minimumMatchedRows": min(count for _, count in changes)}
    return results


def demonstration(models: dict, output: Path, training: dict, protocol: dict) -> dict:
    selected = models[training["selectedA"]]
    enhanced = models[training["selectedB"]]
    task = TaskContext(date(2025, 1, 6), date(2025, 1, 9), Decimal("12"), 0)
    pool = (
        CandidateContext("DEV-Alpha", frozenset({0}), Decimal("40"), Decimal("14"), 7,
                         expertise=0.4, experience=3, history_count=8, history_rate=0.5),
        CandidateContext("DEV-Beta", frozenset({0}), Decimal("24"), Decimal("4"), 1,
                         expertise=0.9, experience=8, history_count=12, history_rate=0.83),
        CandidateContext("DEV-Gamma-cold", frozenset({0}), Decimal("32"), Decimal("16"), 3,
                         expertise=None, experience=None, history_count=0, history_rate=None),
        CandidateContext("DEV-Partial", frozenset({0}), Decimal("24"), Decimal("19"), 5),
        CandidateContext("DEV-OtherSkill", frozenset({1}), Decimal("40"), Decimal("0"), 0),
        CandidateContext("DEV-ExistingAllocation", frozenset({0}), Decimal("40"), Decimal("5"), 1,
                         same_project_allocation=True),
        CandidateContext("DEV-Inactive", frozenset({0}), Decimal("40"), Decimal("5"), 1,
                         active_dev=False),
    )
    accepted = [candidate for candidate in pool if eligible(task, candidate)]
    inputs = [vector({"features": extract(task, item)}, selected["features"]) for item in accepted]
    predictions = batch(selected, inputs)
    input_by_candidate = {item.key: features for item, features in zip(accepted, inputs, strict=True)}
    raw_rows = {item.key: prediction for item, prediction in zip(accepted, predictions, strict=True)}
    rule = sorted(accepted, key=lambda item: (-(item.declared - item.allocated), item.key))
    learned = sorted(accepted, key=lambda item: (-raw_rows[item.key]["probability"],
                                                  -(item.declared - item.allocated), item.key))
    identical_a = infer(selected, inputs[0])
    identical_b = infer(selected, dict(reversed(tuple(inputs[0].items()))))
    changes = {
        "estimatedHours": (replace(task, estimate=Decimal("17")), pool[1]),
        "daysUntilDeadline": (replace(task, deadline=date(2025, 1, 11)), pool[1]),
        "remainingHours": (task, replace(pool[1], declared=Decimal("36"), allocated=Decimal("6"))),
        "workloadRatio": (task, replace(pool[1], declared=Decimal("40"), allocated=Decimal("20"))),
        "activeTaskCount": (task, replace(pool[1], active_tasks=8)),
    }
    perturbation = {}
    for name, (context, candidate) in changes.items():
        inputs_changed = vector({"features": extract(context, candidate)}, selected["features"])
        value = infer(selected, inputs_changed)
        perturbation[name] = {"input": inputs_changed, "probability": value["probability"],
                              "delta": value["probability"] - predictions[1]["probability"]}
    history_case = vector({"features": extract(task, pool[2])}, enhanced["features"])
    cold_prediction = infer(enhanced, history_case)
    invalid = [candidate.key for candidate in pool if not eligible(task, candidate)]
    failures = []
    winner = training["models"][training["selectedA"]]
    try:
        load_model(output / winner["file"], "0" * 64)
    except ValueError:
        failures.append("checksum")
    with TemporaryDirectory() as temp:
        path = Path(temp) / "bad.json.gz"
        try:
            load_model(path, winner["sha256"])
        except ValueError:
            failures.append("missing")
        payload = gzip.compress(canonical({**selected, "schemaVersion": "invalid-schema"}), mtime=0)
        path.write_bytes(payload)
        try:
            load_model(path, digest(payload))
        except ValueError:
            failures.append("schema")
    explanations = {}
    for family in ("logistic", "tree", "forest"):
        model = models[f"A-{family}"]
        entry = infer(model, vector({"features": extract(task, pool[1])}, model["features"]))
        explanation = entry["explanation"]
        entry["closureError"] = abs(explanation["base"] + sum(explanation["factors"].values())
                                    - explanation["value"])
        explanations[family] = entry
    checks = {
        "sameEligibilityDifferentContext": len(accepted) == 3 and inputs[0] != inputs[1],
        "identicalFeatures": identical_a == identical_b,
        "featurePerturbation": any(abs(row["delta"]) > 1e-8 for row in perturbation.values()),
        "coldStart": history_case["historicalTaskCount"] == 0 and history_case["historicalOnTimeRate"] is None,
        "invalidCandidate": len(invalid) == 4 and all(item.key not in raw_rows for item in pool[3:]),
        "modelFailure": sorted(failures) == ["checksum", "missing", "schema"],
        "ruleVsModelRanking": len(rule) == len(learned) == len(predictions),
    }
    return {
        "checks": checks, "features": input_by_candidate, "predictions": raw_rows,
        "identicalScores": [identical_a["probability"], identical_b["probability"]],
        "featurePerturbation": perturbation, "coldStart": {"features": history_case, "prediction": cold_prediction},
        "excluded": invalid, "modelFailureCases": failures, "explanations": explanations,
        "ruleOrder": [item.key for item in rule], "learnedOrder": [item.key for item in learned],
        "closureTolerance": protocol["gates"]["Q5"]["absoluteParityTolerance"],
    }


def run(dataset: Path, replay: Path, output: Path, hardware: str) -> None:
    start = perf_counter()
    protocol = load_protocol()
    training = read_json(output / "training.json")
    manifest = read_json(dataset / "manifest.json")
    if training["protocolSha256"] != digest(PROTOCOL.read_bytes()):
        raise ValueError("Evaluation protocol no longer matches training")
    if training["datasetManifestSha256"] != digest((dataset / "manifest.json").read_bytes()):
        raise ValueError("Evaluation dataset no longer matches training")
    if training["finalSplitsOpened"]:
        raise ValueError("Training must not read final splits")
    if any(digest((Path(__file__).parent / name).read_bytes()) != sha
           for name, sha in training["sourceSha256"].items()):
        raise ValueError("Research source differs from the training snapshot")
    if (replay / "manifest.json").read_bytes() != (dataset / "manifest.json").read_bytes():
        raise ValueError("Generator replay did not match")
    models = {name: load_model(output / record["file"], record["sha256"], research_only=True)
              for name, record in training["models"].items()}
    selection = labeled(read_split(dataset, "selection", manifest))
    demo = demonstration(models, output, training, protocol)
    timings = {name: benchmarks(output, record, models[name], selection, protocol["gates"]["Q4"])
               for name, record in training["models"].items()}
    importance = {name: feature_importance(models[training[name]], selection, protocol)
                  for name in ("selectedA", "selectedB")}
    # The lock is created before opening the final splits. It prevents an accidental second measured run.
    with (output / "final-read.lock").open("xb") as lock:
        lock.write(canonical({"protocolSha256": training["protocolSha256"],
                              "trainingSha256": digest((output / "training.json").read_bytes()),
                              "splits": list(FINAL)}))
    model_results = {name: {} for name in models}
    winner = training["selectedA"]
    intervals = None
    for split in FINAL:
        rows = labeled(read_split(dataset, split, manifest))
        y = np.array([row["label"] for row in rows])
        all_scores = {name: probabilities(model, rows) for name, model in models.items()}
        for name, scores in all_scores.items():
            model_results[name][split] = metrics(y, scores, training["models"][name]["threshold"],
                                                 protocol["metrics"]["equalFrequencyBins"])
        if split == "holdout":
            intervals = compare_ci(rows, y, all_scores[winner], all_scores["A-dummy"], protocol)
    gates = quality_gates(protocol, model_results, training, intervals, timings, demo)
    status = "ML RESEARCH GO WITH CONDITIONS" if all(value == "PASS" for value in gates.values()) else "MODEL NO-GO"
    write_json(output / "metrics.json", {
        "label": DEMO_LABEL, "protocolStatus": protocol["status"], "results": model_results,
        "selectedA": winner, "selectedB": training["selectedB"], "holdoutIntervalsForA": intervals,
        "latency": timings, "featureImportanceOnSelection": importance, "gates": gates,
        "researchRecommendation": status, "applicationAcceptance": "NOT RUN",
        "hardware": hardware, "os": platform.platform(), "benchmarkConcurrency": 1,
        "reproducedDatasetManifest": True, "evaluationSeconds": perf_counter() - start,
    })
    write_json(output / "demonstrations.json", demo)
    write_json(output / "inference-example.json", [next(iter(demo["features"].values()))])
    files = [path for path in sorted(output.iterdir()) if path.is_file() and path.name != "SHA256SUMS.txt"]
    (output / "SHA256SUMS.txt").write_text(
        "".join(f"{digest(path.read_bytes())}  {path.name}\n" for path in files),
        encoding="utf-8", newline="\n")
    print(f"{status}: {gates}")


def quality_gates(protocol: dict, results: dict, training: dict, intervals: dict,
                  timings: dict, demo: dict) -> dict:
    winner = training["selectedA"]
    record = training["models"][winner]
    limits = protocol["gates"]
    q3 = limits["Q3"]
    timing = timings[winner]
    tolerance = limits["Q5"]["absoluteParityTolerance"]
    values = {
        "Q1": intervals["projects"] >= limits["Q1"]["minimumProjects"]
            and intervals["brierImprovementCI"][0] > limits["Q1"]["brierImprovementLowerBound"]
            and intervals["rocAucCI"][0] > limits["Q1"]["aucLowerBound"],
        "Q2": results[winner]["holdout"]["ece"] <= limits["Q2"]["maxECE"],
        "Q3": all(min(results[winner][split]["positive"], results[winner][split]["negative"])
                  >= q3["minimumEachClass"]
                  and results[winner][split]["brier"] - results["A-dummy"][split]["brier"]
                  <= q3["maximumBrierDegradation"]
                  and results[winner][split]["rocAuc"] > q3["minimumAUROC"]
                  for split in ("cold", "stress")),
        "Q4": timing["coldLoadSeconds"] <= limits["Q4"]["coldLoadSeconds"]
            and timing["warmMilliseconds"]["100"]["p95"] <= limits["Q4"]["p95MillisecondsAt100"]
            and record["bytes"] <= limits["Q4"]["maxArtifactBytes"],
        "Q5": training["winnerRepeatFitDigestMatched"]
            and all(row["rawParityError"] <= tolerance and row["calibratedParityError"] <= tolerance
                    for row in training["models"].values())
            and all(row["closureError"] <= tolerance for row in demo["explanations"].values()),
        "Q6_isolated": all(demo["checks"].values()),
    }
    return {name: "PASS" if passed else "FAIL" for name, passed in values.items()}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--replay", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--hardware", required=True)
    args = parser.parse_args()
    run(args.dataset, args.replay, args.out, args.hardware)


if __name__ == "__main__":
    main()
