import asyncio
import unittest

from fastapi.middleware.cors import CORSMiddleware

from app import main


class CorsConfigurationTests(unittest.TestCase):
    def test_allows_both_local_frontend_hostnames(self):
        cors = next(
            middleware
            for middleware in main.app.user_middleware
            if middleware.cls is CORSMiddleware
        )

        self.assertIn("http://localhost:5173", cors.kwargs["allow_origins"])
        self.assertIn("http://127.0.0.1:5173", cors.kwargs["allow_origins"])
        self.assertIn("http://localhost", cors.kwargs["allow_origins"])
        self.assertIn("capacitor://localhost", cors.kwargs["allow_origins"])

    def test_supported_frontend_origins_receive_cors_preflight_headers(self):
        async def send_preflight(origin):
            messages = []

            async def receive():
                return {"type": "http.request", "body": b"", "more_body": False}

            async def send(message):
                messages.append(message)

            scope = {
                "type": "http",
                "asgi": {"version": "3.0"},
                "http_version": "1.1",
                "method": "OPTIONS",
                "scheme": "http",
                "path": "/api/me",
                "raw_path": b"/api/me",
                "query_string": b"",
                "headers": [
                    (b"origin", origin.encode()),
                    (b"access-control-request-method", b"GET"),
                ],
                "server": ("testserver", 80),
                "client": ("testclient", 1234),
                "root_path": "",
            }
            await main.app.build_middleware_stack()(scope, receive, send)
            return messages

        for origin in (
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost",
            "capacitor://localhost",
        ):
            with self.subTest(origin=origin):
                messages = asyncio.run(send_preflight(origin))
                response = next(
                    message
                    for message in messages
                    if message["type"] == "http.response.start"
                )
                response_headers = dict(response["headers"])

                self.assertEqual(response["status"], 200)
                self.assertEqual(
                    response_headers.get(b"access-control-allow-origin"),
                    origin.encode(),
                )
