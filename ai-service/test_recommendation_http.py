"""Loopback HTTP regression of the approved Recommendation profile."""
from __future__ import annotations

from base64 import urlsafe_b64encode
from http.client import HTTPConnection
import json
from pathlib import Path
import socket
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic, sleep
import unittest
from unittest.mock import patch

import uvicorn

from main import app
from recommendation.http import (
    MODEL_PATH, MODEL_SHA256, MODEL_VERSION, ApprovedRecommendation, recommendation_model,
)
from recommendation.predict import load_model, infer
from recommendation.schemas import SCHEMA_VERSION

TOKEN = urlsafe_b64encode(bytes(range(32))).decode().rstrip("=")
RISK_TOKEN = urlsafe_b64encode(bytes(reversed(range(32)))).decode().rstrip("=")
REQUEST_ID = "889fe3a8-e0c7-4afb-b495-27982a749931"
VECTOR = {"estimatedHours": 12, "remainingHours": 26, "daysUntilDeadline": 3,
          "workloadRatio": 0.35, "activeTaskCount": 7}


class RecommendationHttpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        sock = socket.socket()
        cls.addClassCleanup(sock.close)
        sock.bind(("127.0.0.1", 0))
        cls.port = sock.getsockname()[1]
        server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=cls.port,
                                               lifespan="off", log_level="error", access_log=False))
        thread = Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()

        def stop():
            server.should_exit = True
            thread.join(timeout=5)

        cls.addClassCleanup(stop)
        deadline = monotonic() + 5
        while not server.started and thread.is_alive() and monotonic() < deadline:
            sleep(0.01)
        if not server.started:
            raise RuntimeError("Loopback FastAPI server did not start")

    def setUp(self):
        environment = patch.dict("os.environ", {"RECOMMENDATION_SERVICE_TOKEN": TOKEN,
                                               "RISK_SERVICE_TOKEN": RISK_TOKEN})
        environment.start()
        self.addCleanup(environment.stop)
        self.addCleanup(app.dependency_overrides.pop, recommendation_model, None)

    def call(self, path, *, payload=None, token=TOKEN, header="X-Recommendation-Service-Token", duplicate=False):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=4)
        try:
            if payload is None:
                conn.request("GET", path, headers={header: token} if token is not None else {})
            else:
                body = json.dumps(payload).encode() if not isinstance(payload, bytes) else payload
                conn.putrequest("POST", path)
                conn.putheader("Content-Type", "application/json")
                conn.putheader("Content-Length", str(len(body)))
                if token is not None:
                    conn.putheader(header, token)
                    if duplicate:
                        conn.putheader(header, token)
                conn.endheaders(body)
            response = conn.getresponse()
            return response.status, json.loads(response.read())
        finally:
            conn.close()

    def payload(self, rows=None):
        if rows is None:
            rows = [dict(VECTOR, candidateKey=0)]
        return {"requestId": REQUEST_ID, "featureSchemaVersion": SCHEMA_VERSION, "candidates": rows}

    def test_live_http_batch_matches_trained_json_and_explanation(self):
        other = {**VECTOR, "activeTaskCount": 2}
        status, data = self.call("/recommendation/predict", payload=self.payload([
            dict(VECTOR, candidateKey=7), dict(other, candidateKey=2),
        ]))
        self.assertEqual(status, 200)
        self.assertEqual(data["modelVersion"], MODEL_VERSION)
        self.assertEqual(data["featureSchemaVersion"], SCHEMA_VERSION)
        self.assertEqual(data["trainingSource"], "SYNTHETIC")
        self.assertEqual(data["provenanceId"], MODEL_SHA256)
        self.assertEqual([row["candidateKey"] for row in data["predictions"]], [7, 2])
        model = load_model(MODEL_PATH, MODEL_SHA256)
        for vector, row in zip([VECTOR, other], data["predictions"], strict=True):
            expected = infer(model, vector)
            self.assertAlmostEqual(row["probability"], expected["probability"], places=10)
            exp = row["explanation"]
            self.assertEqual(exp["basis"], "RAW_PROBABILITY")
            self.assertAlmostEqual(exp["baseValue"] + sum(x["contribution"] for x in exp["factors"]),
                                   row["probability"], places=10)
        self.assertEqual(self.call("/recommendation/ready")[0], 200)

    def test_live_http_auth_missing_duplicate_and_risk_credential(self):
        for token, duplicate in ((None, False), (TOKEN, True), (RISK_TOKEN, False)):
            with self.subTest(duplicate=duplicate):
                self.assertEqual(self.call("/recommendation/predict", payload=self.payload(),
                                           token=token, duplicate=duplicate)[0], 401)

    def test_live_http_invalid_values_and_batch_limits(self):
        for bad_row in (
            dict(VECTOR, candidateKey=0, workloadRatio=1.01),
            dict(VECTOR, candidateKey=0, remainingHours=11),
            dict(VECTOR, candidateKey=0, activeTaskCount=True),
            dict(VECTOR, candidateKey=0, relevantExperience=12),
        ):
            self.assertEqual(self.call("/recommendation/predict", payload=self.payload([bad_row]))[0], 422)
        repeated = dict(VECTOR, candidateKey=0)
        for rows in ([], [repeated, repeated], [dict(VECTOR, candidateKey=i) for i in range(101)]):
            self.assertEqual(self.call("/recommendation/predict", payload=self.payload(rows))[0], 422)
        full = [dict(VECTOR, candidateKey=i) for i in range(100)]
        status, data = self.call("/recommendation/predict", payload=self.payload(full))
        self.assertEqual(status, 200)
        self.assertEqual(len(data["predictions"]), 100)
        self.assertEqual(self.call("/recommendation/predict", payload=b" " * 65_537)[0], 413)
        self.assertEqual(self.call("/recommendation/predict", payload=b'{"requestId":"a","requestId":"b"}')[0], 422)

    def test_live_http_invalid_or_missing_artifact_leaves_risk_working(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            corrupt = root / "not-the-approved-model.json.gz"
            corrupt.write_bytes(b"invalid")
            for path in (root / "absent.json.gz", corrupt):
                profile = ApprovedRecommendation(path)
                app.dependency_overrides[recommendation_model] = lambda: profile
                status, data = self.call("/recommendation/predict", payload=self.payload())
                self.assertEqual(status, 503)
                self.assertNotIn("predictions", data)
                self.assertEqual(self.call("/recommendation/ready")[0], 503)
                status, risk = self.call("/risk/predict", payload={
                    "projectId": "synthetic", "assessmentDate": "2026-12-10",
                    "tasks": [{"status": "TODO", "dueDate": "2026-12-12"}],
                }, token=RISK_TOKEN, header="X-Risk-Service-Token")
                self.assertEqual(status, 200)
                self.assertEqual(risk["modelVersion"], "synthetic-logreg-v1")

    def test_live_http_busy_profile_has_no_fake_prediction(self):
        profile = ApprovedRecommendation()
        for _ in range(2):
            profile.batch_slots.acquire()
            self.addCleanup(profile.batch_slots.release)
        app.dependency_overrides[recommendation_model] = lambda: profile
        status, data = self.call("/recommendation/predict", payload=self.payload())
        self.assertEqual(status, 429)
        self.assertNotIn("predictions", data)


if __name__ == "__main__":
    unittest.main()
