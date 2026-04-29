"""
db.py — SQLite persistence layer using aiosqlite.
"""
from __future__ import annotations
import json
from pathlib import Path
import aiosqlite

DB_PATH = Path(__file__).parent / "tailor.db"


async def init_db() -> None:
    async with aiosqlite.connect(DB_PATH) as db:
        await db.executescript("""
            CREATE TABLE IF NOT EXISTS master_profile (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at  TEXT    DEFAULT (datetime('now')),
                name        TEXT    NOT NULL,
                profile_json TEXT   NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at      TEXT    DEFAULT (datetime('now')),
                profile_id      INTEGER NOT NULL REFERENCES master_profile(id),
                jd_url          TEXT,
                jd_title        TEXT,
                invention_level INTEGER NOT NULL DEFAULT 3,
                tailored_json   TEXT    NOT NULL,
                FOREIGN KEY (profile_id) REFERENCES master_profile(id)
            );

            CREATE TABLE IF NOT EXISTS approved_bullets (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id  INTEGER NOT NULL REFERENCES sessions(id),
                company     TEXT,
                role        TEXT,
                bullet_text TEXT    NOT NULL,
                confidence  INTEGER,
                tier        TEXT,
                study_guide TEXT,
                approved_at TEXT    DEFAULT (datetime('now'))
            );
        """)
        await db.commit()


async def save_profile(name: str, profile_json: dict) -> int:
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "INSERT INTO master_profile (name, profile_json) VALUES (?, ?)",
            (name, json.dumps(profile_json)),
        )
        await db.commit()
        return cursor.lastrowid  # type: ignore[return-value]


async def get_profile(profile_id: int) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            "SELECT profile_json FROM master_profile WHERE id = ?", (profile_id,)
        ) as cursor:
            row = await cursor.fetchone()
            return json.loads(row[0]) if row else None


async def get_latest_profile() -> tuple[int, dict] | None:
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            "SELECT id, profile_json FROM master_profile ORDER BY id DESC LIMIT 1"
        ) as cursor:
            row = await cursor.fetchone()
            return (row[0], json.loads(row[1])) if row else None


async def save_session(
    profile_id: int,
    jd_url: str,
    jd_title: str | None,
    invention_level: int,
    tailored_json: dict,
) -> int:
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            """INSERT INTO sessions
               (profile_id, jd_url, jd_title, invention_level, tailored_json)
               VALUES (?, ?, ?, ?, ?)""",
            (profile_id, jd_url, jd_title, invention_level, json.dumps(tailored_json)),
        )
        await db.commit()
        return cursor.lastrowid  # type: ignore[return-value]


async def list_sessions() -> list[dict]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            """SELECT s.id, s.created_at, s.jd_url, s.jd_title, s.invention_level,
                      mp.name as candidate_name
               FROM sessions s
               JOIN master_profile mp ON mp.id = s.profile_id
               ORDER BY s.id DESC"""
        ) as cursor:
            return [dict(row) for row in await cursor.fetchall()]


async def get_session(session_id: int) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute(
            "SELECT tailored_json FROM sessions WHERE id = ?", (session_id,)
        ) as cursor:
            row = await cursor.fetchone()
            return json.loads(row[0]) if row else None
