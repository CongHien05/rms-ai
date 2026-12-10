"""Checksum-verified JSON inference harness. No pickle or service registration."""
from __future__ import annotations

import argparse
import gzip
from io import BytesIO
import json
from math import isfinite, log
from pathlib import Path

from .explain import score, sigmoid
from .features import OPTIONAL, RANGES, validate_features
from .schemas import DEMO_LABEL, RESEARCH_ONLY, SCHEMA_VERSION, digest, read_json

MAX_ARTIFACT = 10 * 1024 * 1024
MAX_UNCOMPRESSED = 64 * 1024 * 1024


def numbers(values: list, count: int) -> bool:
    return (len(values) == count and all(type(value) in (int, float) and isfinite(value)
                                         for value in values))


def validate_model(model: dict) -> None:
    if model["schemaVersion"] != SCHEMA_VERSION or model["label"] != DEMO_LABEL:
        raise ValueError("Model artifact schema or provenance mismatch")
    names = model["features"]
    indicators = model["missingIndicators"]
    if (not names or len(set(names)) != len(names) or not set(names) <= RANGES.keys()
            or any(type(index) is not int or not 0 <= index < len(names)
                   or names[index] not in OPTIONAL for index in indicators)
            or len(set(indicators)) != len(indicators)
            or not numbers(model["imputation"], len(names))):
        raise ValueError("Invalid artifact feature mapping")
    if model["researchOnly"] is not bool(set(names) & OPTIONAL):
        raise ValueError("Invalid research-only status")
    if model["researchOnly"] and model.get("additionalLabel") != RESEARCH_ONLY:
        raise ValueError("Missing research-only provenance")
    count = len(names) + len(indicators)
    params = model["parameters"]
    family = params["family"]
    calibration = model["calibration"]
    if calibration is not None and (
        not numbers([calibration[key] for key in ("slope", "intercept", "clip")], 3)
        or not 0 < calibration["clip"] < 0.5
    ):
        raise ValueError("Invalid calibration parameters")
    if family == "dummy":
        if not 0 <= params["probability"] <= 1:
            raise ValueError("Invalid baseline probability")
    elif family == "logistic":
        if (not all(numbers(params[key], count) for key in ("mean", "scale", "coefficients"))
                or min(params["scale"]) <= 0 or not numbers([params["intercept"]], 1)):
            raise ValueError("Invalid logistic parameters")
    elif family in ("tree", "forest"):
        trees = params["trees"]
        if not trees or (family == "tree" and len(trees) != 1):
            raise ValueError("Invalid number of trees")
        for nodes in trees:
            if not nodes:
                raise ValueError("Empty learned tree")
            for node_index, node in enumerate(nodes):
                if not numbers(node, 5):
                    raise ValueError("Invalid learned node")
                feature, _, left, right, probability = node
                if (not 0 <= probability <= 1 or type(feature) is not int
                        or (feature != -2 and not (
                            0 <= feature < count and type(left) is int and type(right) is int
                            and node_index < left < len(nodes) and node_index < right < len(nodes)))):
                    raise ValueError("Invalid learned tree topology")
    else:
        raise ValueError("Unexpected estimator family")


def load_model(path: Path, expected_sha: str, *, research_only: bool = False) -> dict:
    try:
        with path.open("rb") as stream:
            payload = stream.read(MAX_ARTIFACT + 1)
        if len(payload) > MAX_ARTIFACT or digest(payload) != expected_sha:
            raise ValueError("Artifact checksum mismatch or size limit exceeded")
        with gzip.GzipFile(fileobj=BytesIO(payload)) as stream:
            decoded = stream.read(MAX_UNCOMPRESSED + 1)
        if len(decoded) > MAX_UNCOMPRESSED:
            raise ValueError("Artifact JSON exceeds size limit")
        model = json.loads(decoded)
        validate_model(model)
        if model["researchOnly"] and not research_only:
            raise ValueError("Explicit research-only mode required")
        return model
    except (OSError, EOFError, KeyError, TypeError, IndexError, AttributeError) as exc:
        raise ValueError("Research artifact unavailable or malformed") from exc


def calibrate(probability: float, calibration: dict | None) -> float:
    if calibration is None:
        return probability
    clip = calibration["clip"]
    clipped = min(max(probability, clip), 1 - clip)
    logit = log(clipped / (1 - clipped))
    return sigmoid(calibration["intercept"] + calibration["slope"] * logit)


def infer(model: dict, row: dict, *, explain: bool = True) -> dict:
    names = model["features"]
    validate_features(row, tuple(names))
    values = [row[name] for name in names]
    vector = [imputed if value is None else value
              for value, imputed in zip(values, model["imputation"], strict=True)]
    indicators = model["missingIndicators"]
    vector.extend(float(values[index] is None) for index in indicators)
    logical_names = names + [f"{names[index]}:missing" for index in indicators]
    raw, explanation = score(model["parameters"], vector, logical_names, explain)
    return {
        "modelVersion": model["modelVersion"], "probability": calibrate(raw, model["calibration"]),
        "rawProbability": raw, "explanation": explanation, "label": model["label"],
        "additionalLabel": model.get("additionalLabel"),
    }


def batch(model: dict, rows: list[dict], *, explain: bool = True) -> list[dict]:
    if not 1 <= len(rows) <= 100:
        raise ValueError("Batch size must be between 1 and 100")
    return [infer(model, row, explain=explain) for row in rows]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--artifact", type=Path, required=True)
    parser.add_argument("--sha256", required=True, help="digest from the trusted local training manifest")
    parser.add_argument("--input", type=Path, required=True, help="JSON array of feature objects")
    parser.add_argument("--research-only", action="store_true")
    args = parser.parse_args()
    model = load_model(args.artifact, args.sha256, research_only=args.research_only)
    print(json.dumps(batch(model, read_json(args.input)), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
