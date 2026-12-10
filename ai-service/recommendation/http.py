"""Synthetic-demo HTTP adapter for the single approved Recommendation bundle."""
from __future__ import annotations

import asyncio
import json
from collections.abc import Callable
from hmac import compare_digest
from math import fsum
from os import environ
from pathlib import Path
from threading import BoundedSemaphore, Lock
from time import monotonic
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from starlette.concurrency import run_in_threadpool

from .predict import batch, load_model
from .schemas import SCHEMA_VERSION

MODEL_VERSION = "rms013-mlp0-v1-A-forest"
MODEL_SHA256 = "3676ea1cb7868d11b3a569566cf1ab79c0f4f9fd857760ebd55cb3d9169e6fd0"
MODEL_PATH = (Path(__file__).resolve().parents[1] / "artifacts" / "recommendation"
              / "rms013-mlp0-v1" / "A-forest.model.json.gz")
FEATURE_NAMES = ("estimatedHours", "daysUntilDeadline", "remainingHours", "workloadRatio", "activeTaskCount")
MAX_REQUEST_BYTES = 64 * 1024
TIME_BUDGET = 1.5
TOLERANCE = 1e-8


class Candidate(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    candidateKey: int = Field(ge=0, le=99)
    estimatedHours: float = Field(gt=0, le=168, allow_inf_nan=False)
    daysUntilDeadline: int = Field(ge=0, le=6)
    remainingHours: float = Field(gt=0, le=168, allow_inf_nan=False)
    workloadRatio: float = Field(ge=0, le=1, allow_inf_nan=False)
    activeTaskCount: int = Field(ge=0, le=2**31 - 1)


class BatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    requestId: UUID
    featureSchemaVersion: Literal["recommendation-mlp0-features-v1"]
    candidates: list[Candidate] = Field(min_length=1, max_length=100)


class Factor(BaseModel):
    feature: Literal["estimatedHours", "daysUntilDeadline", "remainingHours", "workloadRatio", "activeTaskCount"]
    contribution: float = Field(ge=-1, le=1, allow_inf_nan=False)


class Explanation(BaseModel):
    kind: Literal["MEAN_TREE_PATH"]
    basis: Literal["RAW_PROBABILITY"]
    baseValue: float = Field(ge=0, le=1, allow_inf_nan=False)
    rawValue: float = Field(ge=0, le=1, allow_inf_nan=False)
    factors: list[Factor] = Field(max_length=5)


class Prediction(BaseModel):
    candidateKey: int
    status: Literal["SCORED"] = "SCORED"
    probability: float = Field(ge=0, le=1, allow_inf_nan=False)
    explanation: Explanation


class BatchResponse(BaseModel):
    requestId: UUID
    featureSchemaVersion: Literal["recommendation-mlp0-features-v1"] = SCHEMA_VERSION
    modelVersion: Literal["rms013-mlp0-v1-A-forest"] = MODEL_VERSION
    trainingSource: Literal["SYNTHETIC"] = "SYNTHETIC"
    provenanceId: str = MODEL_SHA256
    predictions: list[Prediction]


class ApprovedRecommendation:
    def __init__(self, path: Path = MODEL_PATH) -> None:
        self.path = path
        self.model: dict | None = None
        self.checked = False
        self.load_lock = Lock()
        self.batch_slots = BoundedSemaphore(2)

    def require_model(self) -> dict:
        with self.load_lock:
            if not self.checked:
                try:
                    model = load_model(self.path, MODEL_SHA256)
                    if (model["modelVersion"] != MODEL_VERSION or model["calibration"] is not None
                            or tuple(model["features"]) != FEATURE_NAMES
                            or model["parameters"]["family"] != "forest"
                            or len(model["parameters"]["trees"]) != 48):
                        raise ValueError("Unexpected Recommendation profile")
                    self.model = model
                except (KeyError, TypeError, ValueError, OSError):
                    self.model = None
                self.checked = True
            if self.model is None:
                raise HTTPException(status_code=503, detail="Recommendation model unavailable.")
            return self.model

    def predict(self, request: BatchRequest, deadline: float) -> BatchResponse:
        if not self.batch_slots.acquire(blocking=False):
            raise HTTPException(status_code=429, detail="Recommendation service busy.")
        try:
            model = self.require_model()
            rows = [item.model_dump(exclude={"candidateKey"}) for item in request.candidates]
            predictions = []
            for item, score in zip(request.candidates, batch(model, rows), strict=True):
                explanation = score["explanation"]
                factors = explanation["factors"]
                if (score["rawProbability"] != score["probability"]
                        or abs(explanation["value"] - score["probability"]) > TOLERANCE
                        or abs(fsum([explanation["base"], *factors.values()]) - score["probability"]) > TOLERANCE):
                    raise ValueError("Prediction explanation does not close")
                predictions.append(Prediction(
                    candidateKey=item.candidateKey, probability=score["probability"],
                    explanation=Explanation(
                        kind=explanation["kind"], basis=explanation["basis"],
                        baseValue=explanation["base"], rawValue=explanation["value"],
                        factors=[Factor(feature=name, contribution=factors[name])
                                 for name in FEATURE_NAMES if name in factors],
                    ),
                ))
            if monotonic() > deadline:
                raise HTTPException(status_code=503, detail="Recommendation prediction timed out.")
            return BatchResponse(requestId=request.requestId, predictions=predictions)
        except (KeyError, TypeError, ValueError, ArithmeticError) as exc:
            raise HTTPException(status_code=503, detail="Recommendation prediction unavailable.") from exc
        finally:
            self.batch_slots.release()


approved_model = ApprovedRecommendation()


def recommendation_model() -> ApprovedRecommendation:
    return approved_model


def unique_keys(pairs: list[tuple[str, object]]) -> dict:
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON property")
    return result


async def read_batch(request: Request) -> BatchRequest:
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "application/json":
        raise HTTPException(status_code=415, detail="Recommendation requires application/json.")
    body = bytearray()
    try:
        async with asyncio.timeout(TIME_BUDGET):
            async for chunk in request.stream():
                if len(body) + len(chunk) > MAX_REQUEST_BYTES:
                    raise HTTPException(status_code=413, detail="Recommendation payload too large.")
                body.extend(chunk)
        parsed = BatchRequest.model_validate(json.loads(body, object_pairs_hook=unique_keys))
        keys = {item.candidateKey for item in parsed.candidates}
        if len(keys) != len(parsed.candidates) or any(
            item.remainingHours < item.estimatedHours for item in parsed.candidates
        ):
            raise ValueError("Duplicate candidate keys or inconsistent capacity")
        return parsed
    except TimeoutError as exc:
        raise HTTPException(status_code=408, detail="Recommendation request timed out.") from exc
    except (ValueError, ValidationError, RecursionError) as exc:
        raise HTTPException(status_code=422, detail="Invalid Recommendation batch.") from exc


def recommendation_router(valid_token: Callable[[str], bool]) -> APIRouter:
    router = APIRouter(prefix="/recommendation")

    def verify(supplied: Annotated[list[str] | None, Header(alias="X-Recommendation-Service-Token")] = None) -> None:
        expected = environ.get("RECOMMENDATION_SERVICE_TOKEN", "")
        if not valid_token(expected) or expected == environ.get("RISK_SERVICE_TOKEN"):
            raise HTTPException(status_code=503, detail="Recommendation authentication unavailable.")
        if not supplied or len(supplied) != 1 or not valid_token(supplied[0]) or not compare_digest(expected, supplied[0]):
            raise HTTPException(status_code=401, detail="Recommendation authentication required.")

    @router.get("/ready", dependencies=[Depends(verify)])
    def readiness(profile: Annotated[ApprovedRecommendation, Depends(recommendation_model)]):
        profile.require_model()
        return {"status": "ready", "modelVersion": MODEL_VERSION, "featureSchemaVersion": SCHEMA_VERSION}

    @router.post("/predict", response_model=BatchResponse, dependencies=[Depends(verify)])
    async def predict(request: Request, profile: Annotated[ApprovedRecommendation, Depends(recommendation_model)]):
        deadline = monotonic() + TIME_BUDGET
        parsed = await read_batch(request)
        return await run_in_threadpool(profile.predict, parsed, deadline)

    return router
