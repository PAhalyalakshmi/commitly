import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from fastapi import HTTPException

from app import main


class LanguageConversationTests(unittest.IsolatedAsyncioTestCase):
    def make_request(
        self,
        messages=None,
        explanation_language="English",
        target_language="Tamil",
    ):
        return main.LanguageConversationIn(
            target_language=target_language,
            explanation_language=explanation_language,
            learner_level="Beginner",
            scenario="Everyday conversation",
            messages=messages or [
                main.LanguageChatMessageIn(
                    role="user",
                    content="How do I say I like science?",
                )
            ],
        )

    async def test_unconfigured_provider_returns_clear_service_error(self):
        with patch.object(main, "LANGUAGE_AI_API_KEY", ""):
            with patch.object(main, "request_language_ai") as provider:
                with self.assertRaises(HTTPException) as raised:
                    await main.learn_conversation(
                        self.make_request(),
                        user={"id": "test-student"},
                    )

        self.assertEqual(raised.exception.status_code, 503)
        self.assertIn("LANGUAGE_AI_API_KEY", raised.exception.detail)
        provider.assert_not_called()

    async def test_valid_conversation_uses_provider_and_returns_reply(self):
        history = [
            main.LanguageChatMessageIn(role="user", content="Vanakkam!"),
            main.LanguageChatMessageIn(
                role="assistant",
                content="Vanakkam! How are you today?",
            ),
            main.LanguageChatMessageIn(role="user", content="Naan nalla irukken."),
        ]
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(
                main,
                "request_language_ai",
                return_value="Great! You can also say ...",
            ) as provider:
                result = await main.learn_conversation(
                    self.make_request(history, explanation_language="Hindi"),
                    user={"id": "test-student"},
                )

        self.assertEqual(result, {"reply": "Great! You can also say ..."})
        payload = provider.call_args.args[0]
        self.assertEqual(payload["model"], main.LANGUAGE_AI_MODEL)
        self.assertEqual(
            [message["role"] for message in payload["messages"]],
            ["system", "user", "assistant", "user"],
        )
        self.assertIn("Tamil", payload["messages"][0]["content"])
        self.assertIn("Hindi", payload["messages"][0]["content"])
        self.assertEqual(payload["messages"][-1]["content"], "Naan nalla irukken.")

    async def test_telugu_support_language_can_lead_into_hindi(self):
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(
                main,
                "request_language_ai",
                return_value="नमस्ते कहें — తెలుగు అర్థం: నమస్కారం.",
            ) as provider:
                await main.learn_conversation(
                    self.make_request(
                        explanation_language="Telugu",
                        target_language="Hindi",
                    ),
                    user={"id": "test-student"},
                )

        system_prompt = provider.call_args.args[0]["messages"][0]["content"]
        self.assertIn('"target_language": "Hindi"', system_prompt)
        self.assertIn('"help_language": "Telugu"', system_prompt)
        self.assertIn("translate their meaning", system_prompt)

    def test_explanation_language_defaults_to_english_for_older_clients(self):
        request = main.LanguageConversationIn(
            target_language="Spanish",
            learner_level="Beginner",
            scenario="At a cafe",
            messages=[main.LanguageChatMessageIn(role="user", content="Hola")],
        )

        self.assertEqual(request.explanation_language, "English")

    async def test_invalid_turn_order_is_rejected_before_provider_call(self):
        invalid_history = [
            main.LanguageChatMessageIn(role="user", content="First message"),
            main.LanguageChatMessageIn(role="user", content="Another student message"),
        ]
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(main, "request_language_ai") as provider:
                with self.assertRaises(HTTPException) as raised:
                    await main.learn_conversation(
                        self.make_request(invalid_history),
                        user={"id": "test-student"},
                    )

        self.assertEqual(raised.exception.status_code, 422)
        provider.assert_not_called()

    async def test_blank_explanation_language_is_rejected_before_provider_call(self):
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(main, "request_language_ai") as provider:
                with self.assertRaises(HTTPException) as raised:
                    await main.learn_conversation(
                        self.make_request(explanation_language="  "),
                        user={"id": "test-student"},
                    )

        self.assertEqual(raised.exception.status_code, 422)
        provider.assert_not_called()


class LanguageProviderRequestTests(unittest.TestCase):
    def test_sends_configured_chat_request_and_extracts_reply(self):
        class FakeResponse:
            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def read(self, _limit):
                return json.dumps(
                    {"choices": [{"message": {"content": "Try this phrase."}}]}
                ).encode("utf-8")

        payload = {"model": "test-model", "messages": []}
        with patch.object(main, "LANGUAGE_AI_API_KEY", "test-key"):
            with patch.object(main, "LANGUAGE_AI_BASE_URL", "https://provider.test/v1"):
                with patch.object(main, "urlopen", return_value=FakeResponse()) as open_url:
                    reply = main.request_language_ai(payload)

        self.assertEqual(reply, "Try this phrase.")
        request = open_url.call_args.args[0]
        self.assertEqual(
            request.full_url,
            "https://provider.test/v1/chat/completions",
        )
        self.assertEqual(request.get_header("Authorization"), "Bearer test-key")
        self.assertEqual(json.loads(request.data), payload)
        self.assertEqual(
            open_url.call_args.kwargs["timeout"],
            main.LANGUAGE_AI_TIMEOUT_SECONDS,
        )

    def test_provider_rate_limit_returns_sanitized_error(self):
        provider_error = HTTPError(
            "https://provider.test/v1/chat/completions",
            429,
            "Too many requests",
            None,
            None,
        )
        with patch.object(main, "urlopen", side_effect=provider_error):
            with self.assertRaises(HTTPException) as raised:
                main.request_language_ai({"model": "test-model", "messages": []})

        self.assertEqual(raised.exception.status_code, 503)
        self.assertEqual(
            raised.exception.detail,
            "The AI learning provider is busy. Please try again shortly.",
        )
