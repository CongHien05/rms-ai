"""Generate synthetic assignment timelines and certified chronological splits."""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal
import json
from pathlib import Path
from random import Random
from time import perf_counter

from .features import eligible, extract, validate_features
from .schemas import (DEMO_LABEL, PROTOCOL, SCHEMA_VERSION, CandidateContext, TaskContext,
                      canonical, digest, load_protocol, read_json, write_json)


@dataclass(frozen=True)
class Employee:
    key: str
    skills: frozenset[int]
    proficiency: tuple[float, ...]
    experience: tuple[float, ...]
    pace: float


def employees(rng: Random, prefix: str, count: int, skills: int) -> list[Employee]:
    people = []
    for i in range(count):
        matched = frozenset(rng.sample(range(skills), rng.randint(2, 4)))
        proficiency = tuple(rng.betavariate(2.4, 2.2) for _ in range(skills))
        experience = tuple(round(rng.triangular(0, 15, 3 + 5 * value), 1)
                           for value in proficiency)
        people.append(Employee(f"{prefix}-{i:04}", matched, proficiency, experience,
                               rng.lognormvariate(0, 0.16)))
    return people


def outcome_label(deadline: date, events: list[tuple[date, str]],
                  *, observed_through: date | None, assigned: bool = True) -> tuple[str, int | None]:
    if not assigned or observed_through is None:
        return "UNKNOWN", None
    if any(day <= deadline and status in ("REASSIGNED", "UNASSIGNED") for day, status in events):
        return "CENSORED", None
    if observed_through < deadline:
        return "PENDING", None
    statuses = [status for day, status in events if day <= deadline]
    if not statuses:
        return "UNKNOWN", None
    return "MATURE", int(statuses[-1] == "DONE")


def execution(rng: Random, task: TaskContext, candidate: CandidateContext,
              person: Employee, complexity: float, interrupt: float) -> list[tuple[date, str]]:
    features = extract(task, candidate)
    days = features["daysUntilDeadline"] + 1
    skill = task.skill
    effort = float(task.estimate) * complexity
    expertise = 0.68 + 0.65 * person.proficiency[skill] + 0.025 * min(person.experience[skill], 10)
    focus = (1.03 - 0.40 * features["workloadRatio"]) / (1 + 0.073 * candidate.active_tasks)
    daily_budget = min(7.6, 1.35 * features["remainingHours"] / days)
    progress = 0.0
    status = "TODO"
    events = [(task.prediction_date, status)]
    reopened = False
    for offset in range(days):
        day = task.prediction_date + timedelta(days=offset)
        if status == "DONE":
            if not reopened and rng.random() < 0.12:
                reopened = True
                effort += float(task.estimate) * rng.uniform(0.16, 0.43)
                status = "IN_PROGRESS"
                events.append((day, status))
            else:
                continue
        if rng.random() < interrupt:
            if status != "BLOCKED":
                status = "BLOCKED"
                events.append((day, status))
            continue
        progress += daily_budget * expertise * focus * person.pace * rng.lognormvariate(0, 0.32)
        next_status = "DONE" if progress >= effort else "IN_PROGRESS"
        if next_status != status:
            status = next_status
            events.append((day, status))
    return events


def historical_episodes(rng: Random, people: list[Employee], start: date, interrupt: float) -> dict:
    history = {}
    for person in people:
        records = []
        for _ in range(rng.randrange(6, 24)):
            begin = start - timedelta(days=7 * rng.randrange(4, 79))
            skill = rng.choice(sorted(person.skills))
            task = TaskContext(begin, begin + timedelta(days=rng.randrange(1, 7)),
                               Decimal(rng.randrange(5, 26)), skill)
            candidate = CandidateContext(person.key, person.skills, Decimal(40),
                                         Decimal(rng.randrange(0, 14)), rng.randrange(0, 7))
            events = execution(rng, task, candidate, person, rng.lognormvariate(0, 0.27), interrupt)
            _, label = outcome_label(task.deadline, events, observed_through=task.deadline)
            records.append((task.deadline, label))
        history[person.key] = records
    return history


def sample_capacity(rng: Random, employee: Employee, stress: bool) -> CandidateContext:
    declared = Decimal(rng.choice((16, 24, 32, 40, 40, 48)))
    allocated = Decimal(rng.randrange(101)) / 100 * declared
    workload = float(allocated / declared)
    active = min(16, max(0, round(6.2 * workload + rng.gauss(1.0 if stress else 0.0, 2.3))))
    return CandidateContext(employee.key, employee.skills, declared, allocated, active,
                            rng.random() >= 0.035, rng.random() < 0.07)


def split_rows(protocol: dict, split: str, people: list[Employee], history: dict,
               start: date) -> tuple[list[dict], dict]:
    config = protocol["generator"]
    spec = protocol["splitSpecs"][split]
    rng = Random(protocol["seed"] + spec["seedOffset"])
    skills = config["skills"]
    stressed = split == "stress"
    cold = split == "cold"
    interrupt = config["stressInterrupt"] if stressed else config["baseInterrupt"]
    expertise_missing = config["stressProficiencyMissing"] if stressed else config["baseProficiencyMissing"]
    history_missing = config["stressHistoryMissing"] if stressed else config["baseHistoryMissing"]
    noise = config["stressSelectionNoise"] if stressed else config["selectionNoise"]
    first_week = start + timedelta(weeks=spec["weekOffset"])
    rows = []
    counts = Counter()
    for project in range(spec["projects"]):
        week = first_week + timedelta(weeks=0 if cold else project * config["weeksPerSplit"] // spec["projects"])
        friction = rng.lognormvariate(0.02 if stressed else 0, 0.18 if stressed else 0.13)
        for index in range(spec["tasksPerProject"]):
            today = week + timedelta(days=0 if cold else rng.randrange(0, 4))
            deadline = today + timedelta(days=rng.randrange(0, 7 - today.weekday()))
            skill = rng.randrange(skills)
            estimate = Decimal(rng.randrange(12, 61)) / 2
            task = TaskContext(today, deadline, estimate, skill)
            pool = [(person, sample_capacity(rng, person, stressed))
                    for person in rng.sample(people, config["poolSize"])]
            feasible = [(person, context) for person, context in pool if eligible(task, context)]
            counts["candidateContexts"] += len(pool)
            counts["excludedCandidateContexts"] += len(pool) - len(feasible)
            if not feasible:
                counts["unassignedTasks"] += 1
                continue
            person, context = max(feasible, key=lambda pair: (
                0.48 * pair[0].proficiency[skill]
                - 0.026 * pair[1].active_tasks
                + rng.gauss(0, noise)
            ))
            prior = [(day, label) for day, label in history[person.key] if day < today]
            context = CandidateContext(
                context.key, context.skills, context.declared, context.allocated,
                context.active_tasks, context.active_dev, context.same_project_allocation,
                round(person.proficiency[skill], 5) if rng.random() >= expertise_missing else None,
                person.experience[skill] if rng.random() >= expertise_missing else None,
                len(prior) if rng.random() >= history_missing else None,
            )
            recorded_history = context.history_count
            features = extract(task, context)
            features["historicalOnTimeRate"] = (
                sum(label for _, label in prior) / len(prior) if recorded_history else None
            )
            validate_features(features, tuple(features))
            complexity = friction * rng.lognormvariate(0, 0.25 if stressed else 0.23)
            events = execution(rng, task, context, person, complexity, interrupt)
            observed_through = deadline
            loss = rng.random()
            if loss < config["censorRate"]:
                exit_day = today + timedelta(days=rng.randrange(0, (deadline - today).days + 1))
                events = [(day, state) for day, state in events if day <= exit_day]
                events.append((exit_day, "REASSIGNED"))
            elif loss < config["censorRate"] + config["unknownRate"]:
                observed_through = None
            state, label = outcome_label(deadline, events, observed_through=observed_through)
            counts[state] += 1
            if label is not None:
                history[person.key].append((deadline, label))
            key = f"{split}-p{project:03}-t{index:02}"
            rows.append({
                "episodeId": key + "-e1", "taskId": key, "projectId": f"{split}-p{project:03}",
                "employeeGroup": person.key, "predictionDate": today.isoformat(),
                "originalDeadline": deadline.isoformat(),
                "observedThrough": observed_through.isoformat() if observed_through else None,
                "latestHistoryCutoff": max((day.isoformat() for day, _ in prior), default=None),
                "historyState": "UNKNOWN" if recorded_history is None else
                    "OBSERVED" if recorded_history else "NO_OBSERVED_HISTORY",
                "eligibleCount": len(feasible), "features": features, "labelState": state,
                "label": label, "events": [[day.isoformat(), status] for day, status in events],
            })
    return rows, dict(counts)


def audit_splits(splits: dict[str, list[dict]]) -> dict:
    ids = {key: set() for key in ("episodeId", "taskId", "projectId")}
    prior_end = None
    employees_seen = set()
    overlaps = {}
    for split, rows in splits.items():
        employee_ids = {row["employeeGroup"] for row in rows}
        overlaps[split] = len(employee_ids & employees_seen)
        if split in ("cold", "stress") and overlaps[split]:
            raise ValueError(f"{split} includes a previously observed employee")
        employees_seen.update(employee_ids)
        start = min(row["predictionDate"] for row in rows)
        if prior_end and start <= prior_end:
            raise ValueError("Split snapshot overlaps a previous outcome cutoff")
        prior_end = max(row["originalDeadline"] for row in rows)
        for key, previous in ids.items():
            current = {row[key] for row in rows}
            if previous & current or (key != "projectId" and len(current) != len(rows)):
                raise ValueError(f"Repeated synthetic group: {key}")
            previous.update(current)
        for row in rows:
            if row["latestHistoryCutoff"] and row["latestHistoryCutoff"] >= row["predictionDate"]:
                raise ValueError("History includes an outcome not mature before snapshot")
            if split == "cold" and row["latestHistoryCutoff"] is not None:
                raise ValueError("Cold-start includes historical observations")
    return {"status": "PASS", "previousEmployeeGroupOverlap": overlaps,
            "episodeIds": len(ids["episodeId"]), "taskIds": len(ids["taskId"]),
            "projectIds": len(ids["projectId"]), "checkedHistoryRows": sum(map(len, splits.values()))}


def build_dataset(protocol: dict) -> tuple[dict, dict]:
    config = protocol["generator"]
    rng = Random(protocol["seed"])
    start = date.fromisoformat(config["startDate"])
    populations = {
        prefix: employees(rng, prefix, config[size], config["skills"])
        for prefix, size in (("known", "knownEmployees"), ("cold", "coldEmployees"),
                             ("stress", "stressEmployees"))
    }
    history = historical_episodes(rng, populations["known"] + populations["stress"],
                                  start, config["baseInterrupt"])
    history.update({person.key: [] for person in populations["cold"]})
    splits, details = {}, {}
    for split in ("train", "tune", "calibration", "selection", "holdout", "cold", "stress"):
        people = populations[split if split in ("cold", "stress") else "known"]
        rows, counts = split_rows(protocol, split, people, history, start)
        splits[split] = rows
        data = b"".join(map(canonical, rows))
        mature = [row for row in rows if row["label"] is not None]
        details[split] = {
            "sha256": digest(data), "bytes": len(data), "rows": len(rows),
            "binaryRows": len(mature), "positive": sum(row["label"] for row in mature),
            "negative": sum(1 - row["label"] for row in mature), "counts": counts,
            "projects": len({row["projectId"] for row in rows}),
            "employeeGroups": len({row["employeeGroup"] for row in rows}),
            "start": min(row["predictionDate"] for row in rows),
            "lastCutoff": max(row["originalDeadline"] for row in rows),
            "missingFeatureCounts": {
                key: sum(row["features"][key] is None for row in rows) for key in rows[0]["features"]
            },
        }
    manifest = {
        "label": DEMO_LABEL, "datasetVersion": protocol["datasetVersion"],
        "featureSchemaVersion": SCHEMA_VERSION, "protocolId": protocol["id"],
        "seed": protocol["seed"], "protocolSha256": digest(PROTOCOL.read_bytes()),
        "generatorSha256": digest(Path(__file__).read_bytes()),
        "splits": details, "leakageAudit": audit_splits(splits),
    }
    return splits, manifest


def read_split(root: Path, name: str, manifest: dict) -> list[dict]:
    data = (root / f"{name}.jsonl").read_bytes()
    if digest(data) != manifest["splits"][name]["sha256"]:
        raise ValueError(f"Dataset digest mismatch: {name}")
    return [json.loads(line) for line in data.splitlines()]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    started = perf_counter()
    splits, manifest = build_dataset(load_protocol())
    args.out.mkdir(parents=True, exist_ok=False)
    for name, rows in splits.items():
        (args.out / f"{name}.jsonl").write_bytes(b"".join(map(canonical, rows)))
    write_json(args.out / "manifest.json", manifest)
    write_json(args.out / "generation-timing.json", {"seconds": perf_counter() - started})
    print(f"{manifest['datasetVersion']}: {sum(map(len, splits.values()))} episodes; "
          f"leakage audit {manifest['leakageAudit']['status']}")


if __name__ == "__main__":
    main()
