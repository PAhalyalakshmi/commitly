import unittest
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError

from app import main


class StudyTutorTests(unittest.IsolatedAsyncioTestCase):
    async def test_unconfigured_provider_returns_clear_service_error(self):
        request = main.StudyTutorIn(
            subject="Mathematics",
            learner_level="Beginner",
            question="Why does dividing by a fraction flip it?",
        )
        with patch.object(main, "LANGUAGE_AI_API_KEY", ""):
            with patch.object(main, "request_language_ai") as provider:
                with self.assertRaises(HTTPException) as raised:
                    await main.study_tutor(request, user={"id": "test-student"})

        self.assertEqual(raised.exception.status_code, 503)
        self.assertIn("LANGUAGE_AI_API_KEY", raised.exception.detail)
        provider.assert_not_called()

    async def test_valid_question_uses_configured_provider(self):
        request = main.StudyTutorIn(
            subject="Science",
            learner_level="Intermediate",
            question="How do plants make food?",
        )
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(
                main,
                "request_language_ai",
                return_value="Plants use sunlight to make food. Try explaining chlorophyll.",
            ) as provider:
                result = await main.study_tutor(
                    request,
                    user={"id": "test-student"},
                )

        self.assertEqual(
            result,
            {"reply": "Plants use sunlight to make food. Try explaining chlorophyll."},
        )
        payload = provider.call_args.args[0]
        self.assertEqual(payload["model"], main.LANGUAGE_AI_MODEL)
        self.assertEqual(payload["max_tokens"], 420)
        self.assertEqual(len(payload["messages"]), 2)
        self.assertIn("Intermediate", payload["messages"][0]["content"])
        self.assertIn("Science", payload["messages"][0]["content"])
        self.assertEqual(
            payload["messages"][1],
            {"role": "user", "content": "How do plants make food?"},
        )

    def test_blank_question_and_subject_are_rejected(self):
        with self.assertRaises(ValidationError):
            main.StudyTutorIn(
                subject="  ",
                learner_level="Beginner",
                question="   ",
            )

    def test_unknown_learner_level_is_rejected(self):
        with self.assertRaises(ValidationError):
            main.StudyTutorIn(
                subject="Science",
                learner_level="School",
                question="Explain photosynthesis",
            )
