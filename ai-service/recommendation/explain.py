"""Local explanations for portable learned parameters."""
from __future__ import annotations

from math import exp
from struct import pack, unpack


def sigmoid(value: float) -> float:
    if value >= 0:
        return 1 / (1 + exp(-value))
    scaled = exp(value)
    return scaled / (1 + scaled)


def float32(value: float) -> float:
    return unpack("f", pack("f", value))[0]


def tree_path(nodes: list, vector: list[float]) -> tuple[float, list]:
    index = 0
    path = []
    while nodes[index][0] >= 0:
        feature, threshold, left, right, before = nodes[index]
        go_left = vector[feature] <= threshold
        index = left if go_left else right
        step = nodes[index][4] - before
        path.append((feature, threshold, go_left, step))
    return nodes[index][4], path


def score(parameters: dict, vector: list[float], feature_names: list[str],
          explain: bool) -> tuple[float, dict | None]:
    family = parameters["family"]
    if family == "dummy":
        return parameters["probability"], None
    if family == "logistic":
        standardized = [(value - mean) / scale for value, mean, scale in
                        zip(vector, parameters["mean"], parameters["scale"], strict=True)]
        terms = [value * weight for value, weight in
                 zip(standardized, parameters["coefficients"], strict=True)]
        base = parameters["intercept"]
        logit = base + sum(terms)
        factors = aggregate(feature_names, enumerate(terms)) if explain else None
        return sigmoid(logit), ({"kind": "SIGNED_LOGIT", "basis": "RAW_LOGIT",
                                 "base": base, "value": logit, "factors": factors}
                                if explain else None)
    vector = list(map(float32, vector))
    trees = parameters["trees"]
    paths = [tree_path(nodes, vector) for nodes in trees]
    probability = sum(value for value, _ in paths) / len(trees)
    if not explain:
        return probability, None
    base = sum(tree[0][4] for tree in trees) / len(trees)
    steps = [(index, delta / len(trees))
             for _, path in paths for index, _, _, delta in path]
    explanation = {
        "kind": "TREE_PATH" if family == "tree" else "MEAN_TREE_PATH",
        "basis": "RAW_PROBABILITY", "base": base, "value": probability,
        "factors": aggregate(feature_names, steps),
    }
    if family == "tree":
        explanation["path"] = [
            {"feature": feature_names[index], "threshold": threshold,
             "branch": "left" if go_left else "right", "contribution": delta}
            for index, threshold, go_left, delta in paths[0][1]
        ]
    return probability, explanation


def aggregate(names: list[str], steps) -> dict[str, float]:
    factors = {}
    for index, change in steps:
        feature = names[index]
        factors[feature] = factors.get(feature, 0.0) + change
    return factors
