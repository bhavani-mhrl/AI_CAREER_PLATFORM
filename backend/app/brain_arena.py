import os
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/brain-arena", tags=["brain-arena"])

DATABASE_PATH = Path(
    os.getenv(
        "DATABASE_PATH",
        str(Path(__file__).resolve().parent.parent / "career_academy.db"),
    )
)

GAMES = [
    {"id": "memory-master", "name": "Memory Master", "category": "Memory", "skill": "Memory", "difficulty": "medium", "duration": 3},
    {"id": "number-recall", "name": "Number Recall", "category": "Memory", "skill": "Memory", "difficulty": "medium", "duration": 3},
    {"id": "card-match", "name": "Card Match", "category": "Memory", "skill": "Memory", "difficulty": "easy", "duration": 5},
    {"id": "sequence-memory", "name": "Sequence Memory", "category": "Memory", "skill": "Pattern recognition", "difficulty": "medium", "duration": 4},
    {"id": "pattern-hunter", "name": "Pattern Hunter", "category": "Logic", "skill": "Logical reasoning", "difficulty": "medium", "duration": 4},
    {"id": "logic-detective", "name": "Logic Detective", "category": "Logic", "skill": "Logical reasoning", "difficulty": "hard", "duration": 6},
    {"id": "sudoku-challenge", "name": "Sudoku Challenge", "category": "Logic", "skill": "Logical reasoning", "difficulty": "hard", "duration": 10},
    {"id": "chess-puzzle", "name": "Chess Puzzle", "category": "Logic", "skill": "Decision-making", "difficulty": "hard", "duration": 8},
    {"id": "focus-finder", "name": "Focus Finder", "category": "Attention", "skill": "Concentration", "difficulty": "medium", "duration": 3},
    {"id": "spot-the-difference", "name": "Spot the Difference", "category": "Attention", "skill": "Attention", "difficulty": "medium", "duration": 5},
    {"id": "color-challenge", "name": "Color Challenge", "category": "Attention", "skill": "Attention", "difficulty": "medium", "duration": 3},
    {"id": "object-hunt", "name": "Object Hunt", "category": "Attention", "skill": "Attention", "difficulty": "easy", "duration": 4},
    {"id": "number-ninja", "name": "Number Ninja", "category": "Numerical", "skill": "Numerical ability", "difficulty": "medium", "duration": 3},
    {"id": "2048-challenge", "name": "2048 Challenge", "category": "Numerical", "skill": "Numerical ability", "difficulty": "hard", "duration": 10},
    {"id": "math-sprint", "name": "Math Sprint", "category": "Numerical", "skill": "Numerical ability", "difficulty": "medium", "duration": 3},
    {"id": "number-sequence", "name": "Number Sequence", "category": "Numerical", "skill": "Pattern recognition", "difficulty": "medium", "duration": 4},
    {"id": "maze-runner", "name": "Maze Runner", "category": "Problem solving", "skill": "Spatial reasoning", "difficulty": "medium", "duration": 5},
    {"id": "tower-challenge", "name": "Tower Challenge", "category": "Problem solving", "skill": "Problem-solving", "difficulty": "hard", "duration": 8},
    {"id": "block-puzzle", "name": "Block Puzzle", "category": "Problem solving", "skill": "Spatial reasoning", "difficulty": "medium", "duration": 6},
    {"id": "strategy-quest", "name": "Strategy Quest", "category": "Problem solving", "skill": "Decision-making", "difficulty": "medium", "duration": 5},
    {"id": "reaction-rush", "name": "Reaction Rush", "category": "Reaction", "skill": "Reaction speed", "difficulty": "medium", "duration": 3},
    {"id": "quick-tap", "name": "Quick Tap", "category": "Reaction", "skill": "Reaction speed", "difficulty": "easy", "duration": 3},
    {"id": "speed-sort", "name": "Speed Sort", "category": "Reaction", "skill": "Decision-making", "difficulty": "hard", "duration": 4},
    {"id": "quick-decision", "name": "Quick Decision", "category": "Reaction", "skill": "Decision-making", "difficulty": "medium", "duration": 4},
]

MISSIONS = [
    {"id": "memory-explorer", "name": "Memory Explorer", "games": ["memory-master", "number-recall", "card-match", "sequence-memory"], "xp": 500},
    {"id": "logic-master", "name": "Logic Master", "games": ["pattern-hunter", "logic-detective", "sudoku-challenge", "chess-puzzle"], "xp": 650},
    {"id": "focus-champion", "name": "Focus Champion", "games": ["focus-finder", "spot-the-difference", "color-challenge", "object-hunt"], "xp": 550},
    {"id": "number-wizard", "name": "Number Wizard", "games": ["number-ninja", "2048-challenge", "math-sprint", "number-sequence"], "xp": 600},
    {"id": "problem-solver", "name": "Problem Solver", "games": ["maze-runner", "tower-challenge", "block-puzzle", "strategy-quest"], "xp": 700},
    {"id": "speed-thinker", "name": "Speed Thinker", "games": ["reaction-rush", "quick-tap", "speed-sort", "quick-decision"], "xp": 550},
]


def utcnow():
    return datetime.now(timezone.utc).isoformat()


def connection():
    con = sqlite3.connect(DATABASE_PATH)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def init_brain_arena_database():
    with connection() as con:
        con.executescript(
            """
            CREATE TABLE IF NOT EXISTS brain_game_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                game_id TEXT NOT NULL,
                difficulty TEXT NOT NULL DEFAULT 'medium',
                status TEXT NOT NULL DEFAULT 'active',
                started_at TEXT NOT NULL,
                completed_at TEXT,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS brain_game_results (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                game_id TEXT NOT NULL,
                score INTEGER NOT NULL,
                accuracy REAL NOT NULL,
                completion_seconds INTEGER NOT NULL,
                correct_answers INTEGER NOT NULL,
                incorrect_answers INTEGER NOT NULL,
                attempts INTEGER NOT NULL,
                difficulty TEXT NOT NULL,
                xp_earned INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(session_id),
                FOREIGN KEY(session_id) REFERENCES brain_game_sessions(id) ON DELETE CASCADE,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS brain_mission_progress (
                user_id TEXT NOT NULL,
                mission_id TEXT NOT NULL,
                games_completed TEXT NOT NULL DEFAULT '[]',
                xp_awarded INTEGER NOT NULL DEFAULT 0,
                completed INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                PRIMARY KEY(user_id, mission_id),
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS brain_achievements (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                achievement_id TEXT NOT NULL,
                unlocked_at TEXT NOT NULL,
                UNIQUE(user_id, achievement_id),
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS brain_rewards (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                reward_key TEXT NOT NULL,
                xp INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(user_id, reward_key),
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_brain_results_user ON brain_game_results(user_id, created_at);
            CREATE INDEX IF NOT EXISTS idx_brain_sessions_user ON brain_game_sessions(user_id, started_at);
            """
        )


def authenticate(authorization: str | None) -> dict:
    if not authorization:
        raise HTTPException(status_code=401, detail="Authentication required")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Invalid authentication header")
    with connection() as con:
        row = con.execute(
            """
            SELECT u.id, u.name, u.email
            FROM auth_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ?
            """,
            (token, utcnow()),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="Session expired or invalid")
    return dict(row)


class SessionCreate(BaseModel):
    game_id: str
    difficulty: str = Field(default="medium", pattern="^(easy|medium|hard)$")


class ResultComplete(BaseModel):
    score: int = Field(ge=0, le=100000)
    accuracy: float = Field(ge=0, le=100)
    completion_seconds: int = Field(ge=0, le=86400)
    correct_answers: int = Field(ge=0, le=100000)
    incorrect_answers: int = Field(ge=0, le=100000)
    attempts: int = Field(ge=1, le=100000)


@router.get("/games")
def games():
    return GAMES


@router.get("/games/{game_id}")
def game_detail(game_id: str):
    game = next((item for item in GAMES if item["id"] == game_id), None)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    return game


@router.get("/categories")
def categories():
    grouped = {}
    for game in GAMES:
        grouped.setdefault(game["category"], []).append(game)
    return [{"name": name, "games": items} for name, items in grouped.items()]


@router.post("/sessions")
def create_session(payload: SessionCreate, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    if not any(game["id"] == payload.game_id for game in GAMES):
        raise HTTPException(status_code=404, detail="Game not found")
    session_id = str(uuid.uuid4())
    with connection() as con:
        con.execute(
            "INSERT INTO brain_game_sessions (id,user_id,game_id,difficulty,status,started_at) VALUES (?,?,?,?,?,?)",
            (session_id, user["id"], payload.game_id, payload.difficulty, "active", utcnow()),
        )
    return {"session_id": session_id, "game_id": payload.game_id, "difficulty": payload.difficulty}


@router.post("/sessions/{session_id}/complete")
def complete_session(session_id: str, payload: ResultComplete, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        session = con.execute(
            "SELECT * FROM brain_game_sessions WHERE id=? AND user_id=?",
            (session_id, user["id"]),
        ).fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        if session["status"] == "completed":
            existing = con.execute("SELECT * FROM brain_game_results WHERE session_id=?", (session_id,)).fetchone()
            return dict(existing)

        accuracy = round(payload.accuracy, 2)
        difficulty_bonus = {"easy": 1.0, "medium": 1.25, "hard": 1.5}[session["difficulty"]]
        xp = max(10, round((payload.score * 0.1 + payload.correct_answers * 12) * difficulty_bonus))
        result_id = str(uuid.uuid4())
        con.execute(
            """INSERT INTO brain_game_results
            (id,session_id,user_id,game_id,score,accuracy,completion_seconds,correct_answers,incorrect_answers,attempts,difficulty,xp_earned,created_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (result_id, session_id, user["id"], session["game_id"], payload.score, accuracy,
             payload.completion_seconds, payload.correct_answers, payload.incorrect_answers,
             payload.attempts, session["difficulty"], xp, utcnow()),
        )
        con.execute(
            "UPDATE brain_game_sessions SET status='completed', completed_at=? WHERE id=?",
            (utcnow(), session_id),
        )

        for mission in MISSIONS:
            if session["game_id"] not in mission["games"]:
                continue
            progress = con.execute(
                "SELECT * FROM brain_mission_progress WHERE user_id=? AND mission_id=?",
                (user["id"], mission["id"]),
            ).fetchone()
            completed_games = []
            if progress:
                import json
                completed_games = json.loads(progress["games_completed"])
            if session["game_id"] not in completed_games:
                completed_games.append(session["game_id"])
            complete = len(set(completed_games) & set(mission["games"])) == len(mission["games"])
            xp_awarded = mission["xp"] if complete and (not progress or not progress["completed"]) else 0
            import json
            if progress:
                con.execute(
                    "UPDATE brain_mission_progress SET games_completed=?, completed=?, xp_awarded=xp_awarded+?, updated_at=? WHERE user_id=? AND mission_id=?",
                    (json.dumps(completed_games), int(complete), xp_awarded, utcnow(), user["id"], mission["id"]),
                )
            else:
                con.execute(
                    "INSERT INTO brain_mission_progress (user_id,mission_id,games_completed,xp_awarded,completed,updated_at) VALUES (?,?,?,?,?,?)",
                    (user["id"], mission["id"], json.dumps(completed_games), xp_awarded, int(complete), utcnow()),
                )

        unlocked = []
        games_count = con.execute(
            "SELECT COUNT(*) AS count FROM brain_game_results WHERE user_id=?",
            (user["id"],),
        ).fetchone()["count"]
        memory_count = con.execute(
            "SELECT COUNT(*) AS count FROM brain_game_results r "
            "JOIN brain_game_sessions s ON s.id=r.session_id "
            "WHERE r.user_id=? AND s.game_id IN ('memory-master','number-recall','card-match','sequence-memory')",
            (user["id"],),
        ).fetchone()["count"]
        total_xp = con.execute(
            "SELECT COALESCE(SUM(xp_earned),0) AS xp FROM brain_game_results WHERE user_id=?",
            (user["id"],),
        ).fetchone()["xp"]
        candidates = []
        if games_count >= 1:
            candidates.append("first-brain")
        if memory_count >= 3:
            candidates.append("memory-star")
        if accuracy >= 90:
            candidates.append("perfect-five")
        if total_xp >= 500:
            candidates.append("xp-500")
        for achievement_id in candidates:
            cursor = con.execute(
                "INSERT OR IGNORE INTO brain_achievements (id,user_id,achievement_id,unlocked_at) VALUES (?,?,?,?)",
                (str(uuid.uuid4()), user["id"], achievement_id, utcnow()),
            )
            if cursor.rowcount:
                unlocked.append(achievement_id)

    row = dict(con.execute("SELECT * FROM brain_game_results WHERE id=?", (result_id,)).fetchone()) if False else None
    return {
        "id": result_id,
        "session_id": session_id,
        "game_id": session["game_id"],
        "score": payload.score,
        "accuracy": accuracy,
        "completion_seconds": payload.completion_seconds,
        "correct_answers": payload.correct_answers,
        "incorrect_answers": payload.incorrect_answers,
        "attempts": payload.attempts,
        "difficulty": session["difficulty"],
        "xp_earned": xp,
    }


@router.get("/results")
def results(limit: int = 50, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            "SELECT * FROM brain_game_results WHERE user_id=? ORDER BY created_at DESC LIMIT ?",
            (user["id"], min(limit, 200)),
        ).fetchall()
    return [dict(row) for row in rows]


@router.get("/results/{result_id}")
def result_detail(result_id: str, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        row = con.execute(
            "SELECT * FROM brain_game_results WHERE id=? AND user_id=?",
            (result_id, user["id"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Result not found")
    return dict(row)


@router.get("/missions")
def missions(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        output = []
        for mission in MISSIONS:
            import json
            progress = con.execute(
                "SELECT * FROM brain_mission_progress WHERE user_id=? AND mission_id=?",
                (user["id"], mission["id"]),
            ).fetchone()
            completed = json.loads(progress["games_completed"]) if progress else []
            done_count = len(set(completed) & set(mission["games"]))
            output.append({
                **mission,
                "completed_games": completed,
                "completion_percent": round(done_count / len(mission["games"]) * 100),
                "status": "completed" if progress and progress["completed"] else "in_progress" if done_count else "available",
            })
    return output


@router.post("/missions/{mission_id}/complete")
def complete_mission(mission_id: str, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    mission = next((item for item in MISSIONS if item["id"] == mission_id), None)
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    with connection() as con:
        progress = con.execute(
            "SELECT games_completed, completed FROM brain_mission_progress WHERE user_id=? AND mission_id=?",
            (user["id"], mission_id),
        ).fetchone()
    import json
    completed_games = json.loads(progress["games_completed"]) if progress else []
    done_count = len(set(completed_games) & set(mission["games"]))
    if done_count < len(mission["games"]):
        raise HTTPException(status_code=409, detail="Mission objectives are not complete")
    return {"mission_id": mission_id, "status": "completed", "xp": mission["xp"]}


@router.get("/sessions")
def sessions(limit: int = 50, authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            """
            SELECT s.id, s.game_id, s.difficulty, s.status, s.started_at, s.completed_at,
                   r.score, r.accuracy, r.completion_seconds, r.xp_earned
            FROM brain_game_sessions s
            LEFT JOIN brain_game_results r ON r.session_id=s.id
            WHERE s.user_id=? ORDER BY s.started_at DESC LIMIT ?
            """,
            (user["id"], min(limit, 200)),
        ).fetchall()
    return [dict(row) for row in rows]


@router.get("/analytics/overview")
def analytics_overview(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            "SELECT * FROM brain_game_results WHERE user_id=?",
            (user["id"],),
        ).fetchall()
    xp = sum(row["xp_earned"] for row in rows)
    level = min(6, max(1, xp // 500 + 1))
    level_names = ["Beginner Thinker", "Curious Mind", "Logic Explorer", "Brain Challenger", "Strategic Thinker", "Master Thinker"]
    return {
        "xp": xp,
        "level": level,
        "level_name": level_names[level - 1],
        "games_played": len(rows),
        "average_accuracy": round(sum(row["accuracy"] for row in rows) / len(rows), 1) if rows else 0,
        "streak": 0,
    }


@router.get("/analytics/skills")
def analytics_skills(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            "SELECT r.*, g.category FROM brain_game_results r "
            "LEFT JOIN (SELECT 1) g ON 1=1 "
            "WHERE r.user_id=?",
            (user["id"],),
        ).fetchall()
    skills = {}
    for row in rows:
        game = next((item for item in GAMES if item["id"] == row["game_id"]), None)
        if not game:
            continue
        skill = game["skill"]
        bucket = skills.setdefault(skill, {"samples": 0, "accuracy": 0})
        bucket["samples"] += 1
        bucket["accuracy"] += row["accuracy"]
    output = []
    for skill, bucket in skills.items():
        average = bucket["accuracy"] / bucket["samples"]
        label = "Strong" if bucket["samples"] >= 3 and average >= 80 else "Improving" if bucket["samples"] >= 2 else "Needs practice"
        output.append({"skill": skill, "average_accuracy": round(average, 1), "samples": bucket["samples"], "label": label})
    return output


@router.get("/analytics/trends")
def analytics_trends(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            "SELECT accuracy, xp_earned, created_at FROM brain_game_results WHERE user_id=? ORDER BY created_at DESC LIMIT 30",
            (user["id"],),
        ).fetchall()
    return {
        "weekly": [{"accuracy": row["accuracy"], "xp": row["xp_earned"], "date": row["created_at"][:10]} for row in reversed(rows)],
        "monthly_improvement": 0,
    }


@router.get("/achievements")
def achievements(authorization: str | None = Header(default=None)):
    authenticate(authorization)
    return [
        {"id": "first-brain", "name": "First Spark", "description": "Complete your first Brain Arena game", "icon": "spark"},
        {"id": "memory-star", "name": "Memory Star", "description": "Complete 3 memory games", "icon": "brain"},
        {"id": "perfect-five", "name": "Perfect Five", "description": "Reach 90% accuracy", "icon": "target"},
        {"id": "xp-500", "name": "XP Explorer", "description": "Earn 500 XP", "icon": "zap"},
    ]


@router.get("/achievements/my")
def my_achievements(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    with connection() as con:
        rows = con.execute(
            "SELECT achievement_id, unlocked_at FROM brain_achievements WHERE user_id=?",
            (user["id"],),
        ).fetchall()
    return [dict(row) for row in rows]


@router.get("/daily-challenges")
def daily_challenges(authorization: str | None = Header(default=None)):
    authenticate(authorization)
    today = datetime.now(timezone.utc).date().isoformat()
    return [
        {"id": f"{today}-memory", "title": "Memory Warm-up", "description": "Complete one memory game", "game_ids": ["memory-master", "number-recall"], "xp": 80},
        {"id": f"{today}-accuracy", "title": "Accuracy Focus", "description": "Finish a game with 80% accuracy", "game_ids": ["pattern-hunter", "focus-finder"], "xp": 120},
        {"id": f"{today}-speed", "title": "Speed Sprint", "description": "Complete a reaction or numerical game", "game_ids": ["reaction-rush", "math-sprint"], "xp": 100},
    ]


@router.get("/leaderboard")
def leaderboard(limit: int = 20):
    with connection() as con:
        rows = con.execute(
            """
            SELECT u.name, SUM(r.xp_earned) AS xp, COUNT(r.id) AS games
            FROM brain_game_results r
            JOIN users u ON u.id=r.user_id
            GROUP BY r.user_id, u.name
            ORDER BY xp DESC
            LIMIT ?
            """,
            (min(limit, 100),),
        ).fetchall()
    return [{"rank": index + 1, "name": row["name"], "xp": row["xp"], "games": row["games"]} for index, row in enumerate(rows)]


@router.get("/recommendations")
def recommendations(authorization: str | None = Header(default=None)):
    user = authenticate(authorization)
    weak_skills = set()
    with connection() as con:
        rows = con.execute(
            "SELECT * FROM brain_game_results WHERE user_id=?",
            (user["id"],),
        ).fetchall()
    if not rows:
        return [GAMES[index] for index in (0, 4, 12)]
    for game in GAMES:
        matching = [row for row in rows if row["game_id"] == game["id"]]
        if matching and sum(row["accuracy"] for row in matching) / len(matching) < 75:
            weak_skills.add(game["skill"])
    recommended = [game for game in GAMES if game["skill"] in weak_skills]
    return (recommended or [GAMES[0], GAMES[4], GAMES[12]])[:6]


init_brain_arena_database()
