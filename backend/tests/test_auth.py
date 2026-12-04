import unittest
from types import SimpleNamespace
from unittest.mock import patch

from bson import ObjectId
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from app import main


class RegistrationTests(unittest.IsolatedAsyncioTestCase):
    async def test_existing_email_is_rejected_without_inserting_user(self):
        existing_user = {"_id": ObjectId()}

        class FakeUsers:
            async def find_one(self, query):
                self.query = query
                return existing_user

            async def insert_one(self, _user):
                raise AssertionError("An existing account must not be inserted")

        fake_users = FakeUsers()
        original_db = main.db
        main.db = SimpleNamespace(users=fake_users)
        try:
            with self.assertRaises(HTTPException) as raised:
                await main.register(
                    main.RegisterIn(
                        name="Student",
                        email="Student@example.com",
                        password="password123",
                    )
                )
        finally:
            main.db = original_db

        self.assertEqual(raised.exception.status_code, 409)
        self.assertEqual(
            fake_users.query,
            {"email": "student@example.com"},
        )

    async def test_unique_index_race_returns_duplicate_email_conflict(self):
        class FakeUsers:
            async def find_one(self, _query):
                return None

            async def insert_one(self, _user):
                raise DuplicateKeyError("duplicate email")

        original_db = main.db
        main.db = SimpleNamespace(users=FakeUsers())
        try:
            with patch.object(main.pwd, "hash", return_value="password-hash"):
                with self.assertRaises(HTTPException) as raised:
                    await main.register(
                        main.RegisterIn(
                            name="Student",
                            email="student@example.com",
                            password="password123",
                        )
                    )
        finally:
            main.db = original_db

        self.assertEqual(raised.exception.status_code, 409)
        self.assertIn("already exists", raised.exception.detail)
