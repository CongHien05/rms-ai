"""Point-in-time feature validation and D013-05 eligibility for synthetic contexts."""
from __future__ import annotations

from math import isfinite

from .schemas import CandidateContext, TaskContext

RANGES = {
    "estimatedHours": (0, 168), "daysUntilDeadline": (0, 6),
    "remainingHours": (0, 168), "workloadRatio": (0, 1),
    "activeTaskCount": (0, 2**31 - 1), "skillProficiency": (0, 1),
    "relevantExperience": (0, 35), "historicalOnTimeRate": (0, 1),
    "historicalTaskCount": (0, 2**31 - 1),
}
OPTIONAL = frozenset(("skillProficiency", "relevantExperience", "historicalOnTimeRate",
                      "historicalTaskCount"))
INTEGER = frozenset(("daysUntilDeadline", "activeTaskCount", "historicalTaskCount"))
POSITIVE = frozenset(("estimatedHours", "remainingHours"))


def eligible(task: TaskContext, candidate: CandidateContext) -> bool:
    days = (task.deadline - task.prediction_date).days
    if not task.estimate.is_finite() or not candidate.declared.is_finite() or not candidate.allocated.is_finite():
        return False
    return (
        task.owner_scope and task.status == "TODO" and task.unassigned
        and task.skill is not None and task.skill in candidate.skills
        and 0 <= days <= 6 - task.prediction_date.weekday()
        and candidate.active_dev and not candidate.same_project_allocation
        and 0 < candidate.declared <= 168 and candidate.allocated >= 0
        and 0 < task.estimate <= candidate.declared - candidate.allocated
    )


def extract(task: TaskContext, candidate: CandidateContext) -> dict:
    if not eligible(task, candidate):
        raise ValueError("Candidate is outside D013-05")
    return {
        "estimatedHours": float(task.estimate),
        "daysUntilDeadline": (task.deadline - task.prediction_date).days,
        "remainingHours": float(candidate.declared - candidate.allocated),
        "workloadRatio": float(round(candidate.allocated / candidate.declared, 6)),
        "activeTaskCount": candidate.active_tasks,
        "skillProficiency": candidate.expertise,
        "relevantExperience": candidate.experience,
        "historicalOnTimeRate": candidate.history_rate,
        "historicalTaskCount": candidate.history_count,
    }


def validate_features(values: dict, names: tuple[str, ...]) -> None:
    if set(values) != set(names):
        raise ValueError("Unexpected or missing feature keys")
    for name in names:
        value = values[name]
        if value is None and name in OPTIONAL:
            continue
        lower, upper = RANGES[name]
        if (type(value) not in (int, float) or not isfinite(value)
                or not lower <= value <= upper
                or (name in INTEGER and value != int(value))
                or (name in POSITIVE and value <= 0)):
            raise ValueError(f"Invalid feature: {name}")
    if values["remainingHours"] < values["estimatedHours"]:
        raise ValueError("Task requires more than remaining capacity")
    if "historicalTaskCount" in values and (
        (values["historicalTaskCount"] == 0 and values.get("historicalOnTimeRate") is not None)
        or (values["historicalTaskCount"] is None and values.get("historicalOnTimeRate") is not None)
    ):
        raise ValueError("History rate requires an observed denominator")
