import json
import unittest
from datetime import date, timedelta
from math import exp
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError

from main import predict_risk, verify_risk_service
from risk import (
    ARTIFACT_DIR, FEATURE_NAMES, MODEL_VERSION, Assessment, TaskSnapshot,
    features_for, load_model, model_probability, predict, score_model,
)
from synthetic import TaskHistory, generate_samples, make_sample
from train import describe, metrics, split_samples

D = date(2026, 11, 18)


def assessment(*tasks: TaskSnapshot) -> Assessment:
    return Assessment(projectId="demo", assessmentDate=D, tasks=list(tasks))


class RiskTest(unittest.TestCase):
    def test_only_open_tasks_due_between_d_plus_1_and_d_plus_7_inclusive(self):
        tasks = [
            TaskSnapshot(status="TODO", dueDate=D + timedelta(days=offset))
            for offset in (-1, 0, 1, 7, 8)
        ]
        tasks.append(TaskSnapshot(status="DONE", dueDate=D + timedelta(days=1)))
        features, eligible, missing = features_for(assessment(*tasks))
        self.assertEqual((features, eligible, missing), ([2, 0, 2, 1, 4], 2, 0))

    def test_missing_deadline_is_distinct_from_empty_window(self):
        missing = predict(assessment(TaskSnapshot(status="BLOCKED")))
        no_window = predict(assessment(
            TaskSnapshot(status="DONE"),
            TaskSnapshot(status="TODO", dueDate=D + timedelta(days=8)),
        ))
        self.assertEqual(missing.status, "missing_deadlines")
        self.assertEqual(missing.openTasksMissingDeadline, 1)
        self.assertEqual(no_window.status, "no_tasks_due_in_window")
        self.assertIsNone(missing.probability)
        self.assertIsNone(no_window.probability)

    def test_missing_open_deadline_prevents_scoring_even_with_eligible_task(self):
        result = predict(assessment(
            TaskSnapshot(status="BLOCKED"),
            TaskSnapshot(status="TODO", dueDate=D + timedelta(days=7)),
        ))
        self.assertEqual(result.status, "missing_deadlines")
        self.assertEqual(result.eligibleTaskCount, 1)

    def test_success_uses_saved_model_and_schema(self):
        result = predict(assessment(TaskSnapshot(status="BLOCKED", dueDate=D + timedelta(days=7))))
        self.assertEqual(result.status, "scored")
        self.assertEqual(result.modelVersion, MODEL_VERSION)
        self.assertTrue(0 < result.probability < 1)
        schema = json.loads((ARTIFACT_DIR / "input-schema.json").read_text(encoding="utf-8"))
        self.assertEqual(schema["featureNames"], list(FEATURE_NAMES))
        self.assertEqual(schema["requestSchema"], Assessment.model_json_schema())

    def test_artifact_unavailable_returns_service_error(self):
        with patch("risk.load_model", side_effect=FileNotFoundError):
            with self.assertRaises(HTTPException) as error:
                predict_risk(assessment(TaskSnapshot(status="TODO", dueDate=D + timedelta(days=1))))
        self.assertEqual(error.exception.status_code, 503)

    def test_model_errors_direct_operators_to_the_fixed_artifact(self):
        request = assessment(TaskSnapshot(status="TODO", dueDate=D + timedelta(days=1)))
        for problem in (FileNotFoundError, ValueError):
            with self.subTest(problem=problem), patch("risk.load_model", side_effect=problem):
                with self.assertRaises(HTTPException) as error:
                    predict_risk(request)
                self.assertEqual(error.exception.status_code, 503)
                self.assertIn("Restore the approved model artifact", error.exception.detail)
                self.assertIn("checksum", error.exception.detail)
        self.assertEqual(predict_risk(request).status, "scored")

    def test_service_key_fails_closed_and_rejects_missing_invalid_or_duplicate_header(self):
        key = 'A' * 43
        with patch.dict('os.environ', {'RISK_SERVICE_TOKEN': ''}):
            with self.assertRaises(HTTPException) as unavailable:
                verify_risk_service([key])
            self.assertEqual(unavailable.exception.status_code, 503)
        with patch.dict('os.environ', {'RISK_SERVICE_TOKEN': key}):
            for supplied in (None, ['B' + key[1:]], [key, key], ['⚠']):
                with self.subTest(supplied=supplied):
                    with self.assertRaises(HTTPException) as denied:
                        verify_risk_service(supplied)
                    self.assertEqual(denied.exception.status_code, 401)
            self.assertIsNone(verify_risk_service([key]))

    def test_snapshot_rejects_future_outcome_fields(self):
        with self.assertRaises(ValidationError):
            Assessment.model_validate({
                "projectId": "demo", "assessmentDate": D,
                "tasks": [{"status": "TODO", "statusAtDeadline": "DONE"}],
            })

    def test_label_reads_end_of_deadline_without_changing_features(self):
        due = D + timedelta(days=7)
        on_time = TaskHistory(due, ((D, "BLOCKED"), (due, "DONE")))
        late = TaskHistory(due, ((D, "BLOCKED"), (due + timedelta(days=1), "DONE")))
        a = make_sample("demo", D, [on_time])
        b = make_sample("demo", D, [late])
        self.assertEqual(a.features, b.features)
        self.assertEqual((a.label, b.label), (0, 1))

    def test_old_deadlines_and_tasks_created_after_d_do_not_affect_label(self):
        cases = [
            TaskHistory(D - timedelta(days=1), ((D - timedelta(days=2), "TODO"),)),
            TaskHistory(D, ((D, "BLOCKED"),)),
            TaskHistory(D + timedelta(days=8), ((D, "TODO"),)),
            TaskHistory(D + timedelta(days=6), ((D + timedelta(days=1), "BLOCKED"),)),
        ]
        self.assertIsNone(make_sample("demo", D, cases))
        due = D + timedelta(days=1)
        on_time = TaskHistory(due, ((D, "IN_PROGRESS"), (due, "DONE")))
        self.assertEqual(make_sample("demo", D, [*cases, on_time]).label, 0)

    def test_generation_and_group_split_are_repeatable_and_disjoint(self):
        samples, skipped = generate_samples()
        self.assertEqual((samples, skipped), generate_samples())
        train, test = split_samples(samples)
        self.assertEqual((train, test), split_samples(samples))
        self.assertEqual(len(train) + len(test), len(samples))
        self.assertTrue({row.project_id for row in train}.isdisjoint(
            row.project_id for row in test
        ))

    def test_saved_model_reproduces_synthetic_holdout_metrics(self):
        report = json.loads((ARTIFACT_DIR / "metrics.json").read_text(encoding="utf-8"))
        samples, skipped = generate_samples()
        training, holdout = split_samples(samples)
        intercept, weights = load_model()
        predicted = [int(model_probability(row.features, intercept, weights) > 0.5)
                     for row in holdout]
        labels = [row.label for row in holdout]
        majority = int(sum(row.label for row in training) * 2 > len(training))
        self.assertTrue(report["syntheticOnly"])
        self.assertEqual(skipped, report["snapshotsWithoutScorableTasks"])
        self.assertEqual(describe(samples), report["scorable"])
        self.assertEqual(describe(training), report["train"])
        self.assertEqual(describe(holdout), report["test"])
        self.assertEqual(metrics(labels, predicted), report["logisticRegression"])
        self.assertEqual({"predictedClass": majority, **metrics(labels, [majority] * len(holdout))},
                         report["mostFrequentBaseline"])

    def test_explanation_uses_all_artifact_terms_from_the_scored_snapshot(self):
        artifact = json.loads((ARTIFACT_DIR / "model.json").read_text(encoding="utf-8"))
        result = predict(assessment(TaskSnapshot(status="BLOCKED", dueDate=D + timedelta(days=7))))
        explanation = result.model_dump()["explanation"]
        self.assertEqual(explanation["intercept"], artifact["intercept"])
        self.assertEqual([row["featureName"] for row in explanation["contributions"]],
                         artifact["featureNames"])
        self.assertEqual([row["featureValue"] for row in explanation["contributions"]],
                         [1, 1, 0, 0, 7])
        terms = [row["contribution"] for row in explanation["contributions"]]
        self.assertEqual(terms, [value * weight for value, weight in
                                 zip([1, 1, 0, 0, 7], artifact["coefficients"], strict=True)])
        self.assertEqual(explanation["logit"], artifact["intercept"] + sum(terms))
        odds = exp(explanation["logit"])
        self.assertEqual(result.probability, odds / (1 + odds))
        self.assertEqual(result.probability, 0.2637220822888594)

    def test_unscored_response_keeps_core_nulls_without_explanation(self):
        for request in (assessment(), assessment(TaskSnapshot(status="TODO"))):
            with self.subTest(request=request):
                response = predict(request).model_dump(exclude_unset=True)
                self.assertNotIn("explanation", response)
                self.assertIsNone(response["probability"])
                self.assertIsNone(response["modelVersion"])

    def test_explanation_scoring_preserves_every_synthetic_prediction(self):
        intercept, weights = load_model()
        samples, _ = generate_samples()
        for sample in samples:
            baseline_logit = intercept + sum(
                value * weight for value, weight in zip(sample.features, weights, strict=True)
            )
            if baseline_logit >= 0:
                baseline_probability = 1 / (1 + exp(-baseline_logit))
            else:
                odds = exp(baseline_logit)
                baseline_probability = odds / (1 + odds)
            terms, logit, probability = score_model(sample.features, intercept, weights)
            self.assertEqual(intercept + sum(terms), baseline_logit)
            self.assertEqual(logit, baseline_logit)
            self.assertEqual(probability, baseline_probability)


if __name__ == "__main__":
    unittest.main()
