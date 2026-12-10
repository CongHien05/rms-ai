"""Unit tests for the isolated synthetic ML-P0 module."""
from __future__ import annotations

from dataclasses import replace
from datetime import date, timedelta
from decimal import Decimal
import gzip
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import unittest

import numpy as np

from recommendation.evaluate import calibration
from recommendation.features import eligible, extract, validate_features
from recommendation.predict import batch, infer, load_model
from recommendation.schemas import CandidateContext, TaskContext, canonical, digest, load_protocol
from recommendation.synthetic import (audit_splits, build_dataset, employees, execution,
                                      outcome_label, read_split)
from recommendation.train import export_model, feature_sets, fit_model


class RecommendationTest(unittest.TestCase):
    def setUp(self):
        self.today = date(2025, 1, 6)
        self.task = TaskContext(self.today, self.today + timedelta(days=2), Decimal("12.50"), 0)
        self.candidate = CandidateContext("generated", frozenset({0}), Decimal("20"),
                                          Decimal("7.50"), 2, history_count=0)
        self.names = feature_sets(load_protocol())["A"]

    def feature_row(self, candidate=None):
        return {name: value for name, value in extract(self.task, candidate or self.candidate).items()
                if name in self.names}

    def test_capacity_exact_boundary_and_partial(self):
        self.assertTrue(eligible(self.task, self.candidate))
        self.assertFalse(eligible(self.task, replace(self.candidate, allocated=Decimal("7.5001"))))
        self.assertFalse(eligible(self.task, replace(self.candidate, same_project_allocation=True)))

    def test_skill_account_owner_and_task_state(self):
        for candidate in (replace(self.candidate, skills=frozenset({1})),
                          replace(self.candidate, active_dev=False)):
            self.assertFalse(eligible(self.task, candidate))
        for task in (replace(self.task, owner_scope=False), replace(self.task, unassigned=False),
                     replace(self.task, status="IN_PROGRESS"), replace(self.task, skill=None)):
            self.assertFalse(eligible(task, self.candidate))

    def test_week_and_invalid_hours(self):
        for task in (replace(self.task, deadline=self.today + timedelta(days=7)),
                     replace(self.task, deadline=self.today - timedelta(days=1)),
                     replace(self.task, estimate=Decimal("NaN")),
                     replace(self.task, estimate=Decimal("0"))):
            self.assertFalse(eligible(task, self.candidate))

    def test_schema_rejects_extra_invalid_and_missing_values(self):
        valid = self.feature_row()
        validate_features(valid, tuple(self.names))
        for row in ({**valid, "employeeId": "synthetic-1"},
                    {**valid, "remainingHours": float("inf")},
                    {**valid, "activeTaskCount": True},
                    {**valid, "daysUntilDeadline": 0.5},
                    {**valid, "workloadRatio": None},
                    {**valid, "remainingHours": 12.499}):
            with self.subTest(row=row), self.assertRaises(ValueError):
                validate_features(row, tuple(self.names))

    def test_cold_start_does_not_invent_zero_rate(self):
        row = extract(self.task, self.candidate)
        self.assertEqual(row["historicalTaskCount"], 0)
        self.assertIsNone(row["historicalOnTimeRate"])
        validate_features(row, tuple(row))
        with self.assertRaises(ValueError):
            validate_features({**row, "historicalOnTimeRate": 0}, tuple(row))

    def test_label_uses_deadline_and_reopened_status(self):
        deadline = self.task.deadline
        rows = [(self.today, "TODO"), (self.today + timedelta(days=1), "DONE")]
        self.assertEqual(outcome_label(deadline, rows, observed_through=deadline), ("MATURE", 1))
        self.assertEqual(outcome_label(deadline, rows + [(deadline, "IN_PROGRESS")],
                                       observed_through=deadline), ("MATURE", 0))
        self.assertEqual(outcome_label(deadline, rows + [(deadline + timedelta(days=1), "IN_PROGRESS")],
                                       observed_through=deadline + timedelta(days=1)), ("MATURE", 1))

    def test_unknown_pending_and_censored_have_no_binary_label(self):
        deadline = self.task.deadline
        items = [(self.today, "TODO")]
        self.assertEqual(outcome_label(deadline, items, observed_through=None), ("UNKNOWN", None))
        self.assertEqual(outcome_label(deadline, items, observed_through=self.today), ("PENDING", None))
        self.assertEqual(outcome_label(deadline, items + [(deadline, "UNASSIGNED")],
                                       observed_through=deadline), ("CENSORED", None))
        self.assertEqual(outcome_label(deadline, items, observed_through=deadline, assigned=False),
                         ("UNKNOWN", None))

    def test_execution_timeline_is_stochastic_but_seeded(self):
        person = employees(Random(12), "fake", 1, 6)[0]
        first = execution(Random(7), self.task, self.candidate, person, 1.0, 0.05)
        self.assertEqual(first, execution(Random(7), self.task, self.candidate, person, 1.0, 0.05))
        self.assertEqual(first[0], (self.today, "TODO"))
        self.assertTrue(all(self.today <= day <= self.task.deadline for day, _ in first))

    def test_split_manifest_reproduces_and_has_no_overlap(self):
        protocol = load_protocol()
        for spec in protocol["splitSpecs"].values():
            spec.update(projects=3, tasksPerProject=20)
        rows, manifest = build_dataset(protocol)
        replay, replay_manifest = build_dataset(protocol)
        self.assertEqual(manifest, replay_manifest)
        self.assertEqual(rows, replay)
        self.assertEqual(manifest["leakageAudit"]["previousEmployeeGroupOverlap"]["cold"], 0)
        self.assertEqual(manifest["leakageAudit"]["previousEmployeeGroupOverlap"]["stress"], 0)
        self.assertTrue(all(row["latestHistoryCutoff"] is None for row in rows["cold"]))
        self.assertEqual(manifest["leakageAudit"]["episodeIds"], sum(map(len, rows.values())))

    def test_leakage_audit_rejects_repeated_task_and_future_history(self):
        row = {"employeeGroup": "fake", "predictionDate": "2025-02-10", "originalDeadline": "2025-02-14",
               "episodeId": "e1", "taskId": "t1", "projectId": "p1", "latestHistoryCutoff": None}
        with self.assertRaises(ValueError):
            audit_splits({"train": [row, {**row, "episodeId": "e2"}]})
        with self.assertRaises(ValueError):
            audit_splits({"train": [{**row, "latestHistoryCutoff": "2025-02-10"}]})
        with self.assertRaises(ValueError):
            audit_splits({"train": [row], "cold": [{**row, "episodeId": "e2", "taskId": "t2",
                                                  "projectId": "p2", "predictionDate": "2025-02-17"}]})

    def test_checksum_precedes_dataset_read(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "test.jsonl").write_bytes(b"corrupt")
            with self.assertRaisesRegex(ValueError, "digest mismatch"):
                read_split(root, "test", {"splits": {"test": {"sha256": "0" * 64}}})

    def learned_model(self, family, names=None):
        names = names or self.names
        rng = np.random.default_rng(50)
        hours = rng.uniform(6, 25, 100)
        days = rng.integers(0, 7, len(hours))
        x = [hours, days, hours + 3, rng.uniform(0, 1, len(hours)), rng.integers(0, 9, len(hours))]
        if len(names) > 5:
            extra = rng.uniform(0, 1, len(hours))
            extra[:12] = np.nan
            x += [extra]
        x = np.column_stack(x)
        y = (days * 3 > hours - 8).astype(int)
        config = {"n_estimators": 5, "max_depth": 4} if family == "forest" else {}
        model = fit_model(family, config, 13, (x, y))
        return model, export_model(model, family, names, "test-learned", None)

    def test_portable_predictions_and_local_explanation_reconstruct(self):
        row = self.feature_row()
        for family in ("logistic", "tree", "forest"):
            with self.subTest(family=family):
                estimator, model = self.learned_model(family)
                result = infer(model, row)
                expected = estimator.predict_proba([list(row.values())])[0, 1]
                self.assertAlmostEqual(result["rawProbability"], expected, places=10)
                explanation = result["explanation"]
                self.assertAlmostEqual(explanation["base"] + sum(explanation["factors"].values()),
                                       explanation["value"], places=10)

    def test_identical_input_and_batch_limits(self):
        _, model = self.learned_model("forest")
        row = self.feature_row()
        scores = batch(model, [row, dict(reversed(tuple(row.items())))])
        self.assertEqual(scores[0], scores[1])
        for invalid in ([], [row] * 101):
            with self.assertRaises(ValueError):
                batch(model, invalid)

    def test_bundle_checksum_schema_missing_and_research_guard(self):
        _, model = self.learned_model("logistic", self.names + ["skillProficiency"])
        with TemporaryDirectory() as temp:
            path = Path(temp) / "research.json.gz"
            payload = gzip.compress(canonical(model), mtime=0)
            path.write_bytes(payload)
            with self.assertRaisesRegex(ValueError, "checksum"):
                load_model(path, "0" * 64, research_only=True)
            with self.assertRaisesRegex(ValueError, "research-only"):
                load_model(path, digest(payload))
            read = load_model(path, digest(payload), research_only=True)
            self.assertIsNotNone(infer(read, {**self.feature_row(), "skillProficiency": None})["probability"])
            malformed = gzip.compress(canonical({**model, "schemaVersion": "unknown"}), mtime=0)
            path.write_bytes(malformed)
            with self.assertRaisesRegex(ValueError, "schema"):
                load_model(path, digest(malformed), research_only=True)
            with self.assertRaises(ValueError):
                load_model(Path(temp) / "absent.bin", digest(payload), research_only=True)

    def test_fixed_probability_bins(self):
        ece, bins = calibration(np.array([0, 0, 1, 1]), np.array([0.1, 0.2, 0.7, 0.8]), 2)
        self.assertAlmostEqual(ece, 0.20)
        self.assertEqual([bucket["count"] for bucket in bins], [2, 2])


if __name__ == "__main__":
    unittest.main()
