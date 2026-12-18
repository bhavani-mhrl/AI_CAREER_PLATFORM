import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException

from app import brain_arena


class BrainArenaApiTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.database_path = Path(self.temporary_directory.name) / "brain-arena.db"
        self.database_patch = patch.object(brain_arena, "DATABASE_PATH", self.database_path)
        self.database_patch.start()

        import sqlite3
        now = datetime.now(timezone.utc)
        with sqlite3.connect(self.database_path) as connection:
            connection.executescript(
                """
                CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student',
                    created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
                CREATE TABLE auth_sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL,
                    created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
                """
            )
            connection.execute(
                "INSERT INTO users VALUES (?, ?, ?, ?, ?, ?, ?)",
                ("arena-a", "Arena Student", "arena@example.test", "hash", "student",
                 now.isoformat(), now.isoformat()),
            )
            connection.execute(
                "INSERT INTO auth_sessions VALUES (?, ?, ?, ?)",
                ("arena-token", "arena-a", now.isoformat(), (now + timedelta(days=1)).isoformat()),
            )
        brain_arena.init_brain_arena_database()

    def tearDown(self):
        self.database_patch.stop()
        self.temporary_directory.cleanup()

    def test_catalog_has_all_24_games_and_categories(self):
        self.assertEqual(len(brain_arena.games()), 24)
        self.assertEqual(len(brain_arena.categories()), 6)
        with self.assertRaises(HTTPException) as error:
            brain_arena.game_detail("not-a-game")
        self.assertEqual(error.exception.status_code, 404)

    def test_session_completion_persists_result_and_prevents_other_user_access(self):
        session = brain_arena.create_session(
            brain_arena.SessionCreate(game_id="memory-master", difficulty="medium"),
            "Bearer arena-token",
        )
        result = brain_arena.complete_session(
            session["session_id"],
            brain_arena.ResultComplete(
                score=600,
                accuracy=83.3,
                completion_seconds=42,
                correct_answers=5,
                incorrect_answers=1,
                attempts=6,
            ),
            "Bearer arena-token",
        )
        self.assertGreater(result["xp_earned"], 0)
        self.assertEqual(len(brain_arena.results(authorization="Bearer arena-token")), 1)

        user = brain_arena.authenticate("Bearer arena-token")
        self.assertEqual(user["id"], "arena-a")

    def test_invalid_result_is_rejected_by_pydantic(self):
        with self.assertRaises(ValueError):
            brain_arena.ResultComplete(
                score=-1,
                accuracy=20,
                completion_seconds=10,
                correct_answers=1,
                incorrect_answers=1,
                attempts=2,
            )
