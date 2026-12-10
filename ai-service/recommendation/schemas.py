"""Research-only Recommendation schemas and reproducible file helpers."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path

PROTOCOL = Path(__file__).with_name("protocol.json")
DEMO_LABEL = "PROPOSED DEMO — SYNTHETIC DATA"
RESEARCH_ONLY = "RESEARCH ONLY — RUNTIME FEATURES NOT AVAILABLE"
SCHEMA_VERSION = "recommendation-mlp0-features-v1"
DEVELOPMENT = ("train", "tune", "calibration", "selection")
FINAL = ("holdout", "cold", "stress")


def canonical(value: object) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"),
                       allow_nan=False) + "\n").encode("utf-8")


def digest(data: bytes) -> str:
    return sha256(data).hexdigest()


def read_json(path: Path):
    return json.loads(path.read_bytes())


def write_json(path: Path, value: object) -> str:
    data = canonical(value)
    path.write_bytes(data)
    return digest(data)


def load_protocol() -> dict:
    return read_json(PROTOCOL)


@dataclass(frozen=True)
class TaskContext:
    prediction_date: date
    deadline: date
    estimate: Decimal
    skill: int | None
    owner_scope: bool = True
    status: str = "TODO"
    unassigned: bool = True


@dataclass(frozen=True)
class CandidateContext:
    key: str
    skills: frozenset[int]
    declared: Decimal
    allocated: Decimal
    active_tasks: int
    active_dev: bool = True
    same_project_allocation: bool = False
    expertise: float | None = None
    experience: float | None = None
    history_count: int | None = None
    history_rate: float | None = None
