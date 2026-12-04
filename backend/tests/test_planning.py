import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch
from zoneinfo import ZoneInfo

from bson import ObjectId
from fastapi import HTTPException

from app import main


class PlanningTests(unittest.IsolatedAsyncioTestCase):
    def test_commitment_title_cannot_be_blank(self):
        with self.assertRaises(ValueError):
            main.CommitmentIn(
                title="   ",
                start_at=datetime(2025, 1, 2, 12, 1, tzinfo=timezone.utc),
                end_at=datetime(2025, 1, 2, 12, 30, tzinfo=timezone.utc),
                day="2025-01-02",
            )

    async def test_disabled_morning_alarm_does_not_block_commitment_creation(self):
        now = datetime(2025, 1, 2, 12, 0, tzinfo=timezone.utc)
        task_id = ObjectId()

        class FakeCommitments:
            async def insert_one(self, commitment):
                self.commitment = commitment
                return SimpleNamespace(inserted_id=task_id)

        fake_commitments = FakeCommitments()
        original_db = main.db
        main.db = SimpleNamespace(commitments=fake_commitments)
        try:
            with patch.object(main, "utcnow", return_value=now):
                result = await main.create_commitment(
                    main.CommitmentIn(
                        title="Study",
                        start_at=datetime(2025, 1, 2, 12, 1, tzinfo=timezone.utc),
                        end_at=datetime(2025, 1, 2, 12, 30, tzinfo=timezone.utc),
                        day="2025-01-02",
                    ),
                    {
                        "_id": ObjectId(),
                        "timezone": "UTC",
                        "settings": {
                            "morning_alarm": False,
                            "morning_alarm_time": "00:00",
                        },
                    },
                )
        finally:
            main.db = original_db

        self.assertEqual(result["id"], str(task_id))
        self.assertEqual(fake_commitments.commitment["timezone"], "UTC")
        self.assertNotIn("day_end_at", fake_commitments.commitment)

    def test_commitment_cutoff_uses_saved_timezone_not_client_cutoff(self):
        cutoff = main.commitment_day_end(
            {
                "day": "2025-01-02",
                "timezone": "UTC",
                "day_end_at": datetime(2099, 1, 1, tzinfo=timezone.utc),
            },
            "America/New_York",
        )

        expected = datetime(2025, 1, 2, 23, 59, 59, 999000, tzinfo=ZoneInfo("UTC"))
        self.assertEqual(cutoff, expected)

    async def test_morning_alarm_cannot_be_acknowledged_before_planning_time(self):
        now = datetime(2025, 1, 2, 5, 59, tzinfo=timezone.utc)

        class FakeUsers:
            async def update_one(self, *_args, **_kwargs):
                self.updated = True

        fake_users = FakeUsers()
        original_db = main.db
        main.db = SimpleNamespace(users=fake_users)
        try:
            with patch.object(main, "utcnow", return_value=now):
                with self.assertRaises(HTTPException) as raised:
                    await main.acknowledge_morning_alarm(
                        {
                            "_id": ObjectId(),
                            "timezone": "UTC",
                            "settings": {"morning_alarm_time": "06:00"},
                        }
                    )
        finally:
            main.db = original_db

        self.assertEqual(raised.exception.status_code, 403)
        self.assertFalse(getattr(fake_users, "updated", False))
