"""Fit and lock candidates from development data only."""
from __future__ import annotations

import argparse
import gzip
from pathlib import Path
import sys
from time import perf_counter

import numpy as np
import sklearn
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import balanced_accuracy_score, brier_score_loss
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from .features import OPTIONAL, validate_features
from .predict import batch, load_model
from .schemas import (DEMO_LABEL, DEVELOPMENT, PROTOCOL, RESEARCH_ONLY, SCHEMA_VERSION,
                      canonical, digest, load_protocol, read_json, write_json)
from .synthetic import read_split

MODELS = ("dummy", "logistic", "tree", "forest")


def feature_sets(protocol: dict) -> dict[str, list[str]]:
    groups = protocol["featureGroups"]
    return {
        "A": groups["A"], "B": groups["A"] + groups["expertise"] + groups["history"],
        "A+expertise": groups["A"] + groups["expertise"],
        "A+history": groups["A"] + groups["history"],
    }


def labeled(rows: list[dict]) -> list[dict]:
    return [row for row in rows if row["labelState"] == "MATURE" and row["label"] in (0, 1)]


def vector(row: dict, names: list[str]) -> dict:
    return {name: row["features"][name] for name in names}


def matrix(rows: list[dict], names: list[str]) -> tuple[np.ndarray, np.ndarray]:
    features = [vector(row, names) for row in rows]
    for item in features:
        validate_features(item, tuple(names))
    return np.array([list(item.values()) for item in features], dtype=np.float64), np.array(
        [row["label"] for row in rows], dtype=np.int64)


def pipeline(family: str, config: dict, seed: int) -> Pipeline:
    options = {
        "dummy": lambda: DummyClassifier(strategy="prior"),
        "logistic": lambda: LogisticRegression(random_state=seed, max_iter=1000, **config),
        "tree": lambda: DecisionTreeClassifier(random_state=seed, **config),
        "forest": lambda: RandomForestClassifier(random_state=seed, n_jobs=1, **config),
    }
    steps = [("impute", SimpleImputer(strategy="median", add_indicator=True, keep_empty_features=True))]
    if family == "logistic":
        steps.append(("scale", StandardScaler()))
    return Pipeline(steps + [("classification", options[family]())])


def fit_model(family: str, config: dict, seed: int, train: tuple) -> Pipeline:
    model = pipeline(family, config, seed)
    model.fit(*train)
    if list(model.classes_) != [0, 1]:
        raise ValueError("Both outcome classes are required")
    return model


def logit(probability: np.ndarray, clip: float) -> np.ndarray:
    clipped = np.clip(probability, clip, 1 - clip)
    return np.log(clipped / (1 - clipped)).reshape(-1, 1)


def select_calibration(model: Pipeline, family: str, data: dict, selection: dict) -> tuple:
    x_select, y_select = data["selection"]
    raw = model.predict_proba(x_select)[:, 1]
    raw_brier = brier_score_loss(y_select, raw)
    if family == "dummy":
        return None, raw, raw, raw_brier, None
    x_cal, y_cal = data["calibration"]
    clip = selection["calibrationClip"]
    calibrator = LogisticRegression(C=1).fit(logit(model.predict_proba(x_cal)[:, 1], clip), y_cal)
    adjusted = calibrator.predict_proba(logit(raw, clip))[:, 1]
    adjusted_brier = brier_score_loss(y_select, adjusted)
    if raw_brier - adjusted_brier < selection["calibrationMinImprovement"]:
        return None, raw, raw, raw_brier, adjusted_brier
    return {
        "slope": float(calibrator.coef_[0, 0]), "intercept": float(calibrator.intercept_[0]),
        "clip": clip,
    }, raw, adjusted, raw_brier, adjusted_brier


def export_tree(estimator) -> list:
    tree = estimator.tree_
    values = tree.value[:, 0, :]
    probability = values[:, 1] / values.sum(axis=1)
    return [[int(feature), float(threshold), int(left), int(right), float(p)]
            for feature, threshold, left, right, p in zip(
                tree.feature, tree.threshold, tree.children_left, tree.children_right,
                probability, strict=True)]


def export_model(model: Pipeline, family: str, names: list[str], version: str,
                 calibration: dict | None) -> dict:
    estimator = model.named_steps["classification"]
    if family == "dummy":
        parameters = {"probability": float(estimator.class_prior_[1])}
    elif family == "logistic":
        scaler = model.named_steps["scale"]
        parameters = {"coefficients": estimator.coef_[0].tolist(),
                      "intercept": float(estimator.intercept_[0]), "mean": scaler.mean_.tolist(),
                      "scale": scaler.scale_.tolist()}
    else:
        trees = [estimator] if family == "tree" else estimator.estimators_
        parameters = {"trees": list(map(export_tree, trees))}
    imputer = model.named_steps["impute"]
    enhanced = bool(set(names) & OPTIONAL)
    return {
        "schemaVersion": SCHEMA_VERSION, "modelVersion": version, "label": DEMO_LABEL,
        "researchOnly": enhanced, "additionalLabel": RESEARCH_ONLY if enhanced else None,
        "features": names, "imputation": imputer.statistics_.tolist(),
        "missingIndicators": imputer.indicator_.features_.tolist(),
        "calibration": calibration, "parameters": {"family": family, **parameters},
    }


def threshold(y: np.ndarray, scores: np.ndarray, grid: list[float]) -> float:
    return max(grid, key=lambda t: (balanced_accuracy_score(y, scores >= t), -abs(t - 0.5), -t))


def train_candidate(proto: dict, group: str, family: str, names: list[str], data: dict,
                    selection_rows: list[dict], output: Path) -> dict:
    x_tune, y_tune = data["tune"]
    trials = []
    for config in proto["models"][family]:
        fitted = fit_model(family, config, proto["seed"], data["train"])
        loss = float(brier_score_loss(y_tune, fitted.predict_proba(x_tune)[:, 1]))
        trials.append((loss, config, fitted))
    tune_brier, config, fitted = min(trials, key=lambda trial: trial[0])
    selection_rules = proto["selection"]
    calibration, raw, selected, raw_brier, calibrated_brier = select_calibration(
        fitted, family, data, selection_rules)
    threshold_value = threshold(data["selection"][1], selected, selection_rules["thresholdGrid"])
    version = f"{proto['id']}-{group}-{family}"
    artifact = export_model(fitted, family, names, version, calibration)
    payload = gzip.compress(canonical(artifact), compresslevel=7, mtime=0)
    path = output / f"{group}-{family}.model.json.gz"
    path.write_bytes(payload)
    checksum = digest(payload)
    loaded = load_model(path, checksum, research_only=True)
    goldens = [vector(row, names) for row in selection_rows[:100]]
    predictions = batch(loaded, goldens)
    raw_error = max(abs(pred["rawProbability"] - reference)
                    for pred, reference in zip(predictions, raw[:100], strict=True))
    calibrated_error = max(abs(pred["probability"] - reference)
                           for pred, reference in zip(predictions, selected[:100], strict=True))
    if max(raw_error, calibrated_error) > proto["gates"]["Q5"]["absoluteParityTolerance"]:
        raise ValueError(f"Exported inference parity failed: {version}")
    return {
        "group": group, "family": family, "file": path.name, "sha256": checksum,
        "bytes": len(payload), "modelVersion": version, "params": config,
        "tuneBrier": tune_brier, "selectionBrier": float(brier_score_loss(data["selection"][1], selected)),
        "selectionRawBrier": raw_brier, "selectionTrialCalibratedBrier": calibrated_brier,
        "calibrated": calibration is not None, "threshold": threshold_value,
        "rawParityError": raw_error, "calibratedParityError": calibrated_error,
        "trialResults": [{"params": spec, "tuneBrier": loss} for loss, spec, _ in trials],
    }


def select_candidate(records: dict, group: str, rules: dict) -> dict:
    ordered = [records[f"{group}-{name}"] for name in rules["modelOrder"]]
    best = min(record["selectionBrier"] for record in ordered)
    return next(record for record in ordered
                if record["selectionBrier"] <= best + rules["simplicityBrierTolerance"])


def run(dataset: Path, output: Path) -> tuple[str, str]:
    started = perf_counter()
    protocol = load_protocol()
    protocol_hash = digest(PROTOCOL.read_bytes())
    manifest = read_json(dataset / "manifest.json")
    if manifest["protocolSha256"] != protocol_hash:
        raise ValueError("Dataset does not use the sealed research protocol")
    rows = {name: labeled(read_split(dataset, name, manifest)) for name in DEVELOPMENT}
    output.mkdir(parents=True, exist_ok=False)
    registry = {}
    groups = feature_sets(protocol)
    for group, names in groups.items():
        datas = {name: matrix(data, names) for name, data in rows.items()}
        families = MODELS if group in ("A", "B") else (protocol["selection"]["ablationModel"],)
        for family in families:
            registry[f"{group}-{family}"] = train_candidate(
                protocol, group, family, names, datas, rows["selection"], output)
    selected = {group: select_candidate(registry, group, protocol["selection"]) for group in ("A", "B")}
    winner = selected["A"]
    names = groups["A"]
    data = {name: matrix(data, names) for name, data in rows.items()}
    replicate = fit_model(winner["family"], winner["params"], protocol["seed"], data["train"])
    calibration, *_ = select_calibration(replicate, winner["family"], data, protocol["selection"])
    retrained = export_model(replicate, winner["family"], names, winner["modelVersion"], calibration)
    reproducible = digest(gzip.compress(canonical(retrained), compresslevel=7, mtime=0)) == winner["sha256"]
    write_json(output / "feature-schema.json", {
        "version": SCHEMA_VERSION, "featureSets": groups, "researchOnlySets": ["B", "A+expertise", "A+history"],
        "label": DEMO_LABEL, "additionalLabel": RESEARCH_ONLY,
    })
    write_json(output / "protocol-snapshot.json", protocol)
    manifest_hash = digest((dataset / "manifest.json").read_bytes())
    write_json(output / "dataset-manifest.json", manifest)
    write_json(output / "training.json", {
        "label": DEMO_LABEL, "approval": "RESEARCH ONLY — NOT A RELEASE ARTIFACT",
        "baseline": protocol["baseline"], "seed": protocol["seed"], "protocolSha256": protocol_hash,
        "datasetManifestSha256": manifest_hash, "datasetVersion": manifest["datasetVersion"],
        "trainingSplits": list(DEVELOPMENT), "finalSplitsOpened": [],
        "sourceSha256": {
            path.name: digest(path.read_bytes())
            for path in sorted(Path(__file__).parent.glob("*.py"))
        },
        "versions": {"python": sys.version.split()[0], "sklearn": sklearn.__version__, "numpy": np.__version__},
        "selectedA": f"A-{winner['family']}", "selectedB": f"B-{selected['B']['family']}",
        "models": registry, "winnerRepeatFitDigestMatched": reproducible,
        "trainingSeconds": perf_counter() - started,
    })
    return f"A-{winner['family']}", f"B-{selected['B']['family']}"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    candidate, research_candidate = run(args.dataset, args.out)
    print(f"Locked on validation: {candidate} and {research_candidate}. Final datasets unopened.")


if __name__ == "__main__":
    main()
