"""Inicializa o banco SQLite isolado para o laboratório de análise AppSec."""

import hashlib
import secrets
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "users.db"
PBKDF2_ITERATIONS = 200_000


def hash_pbkdf2(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return f"{salt}${derived}"


def hash_legacy_sha256(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def init_database() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL,
                legacy_digest TEXT NOT NULL,
                password_pbkdf2 TEXT NOT NULL
            )
            """
        )

        seed_users = [
            ("admin", "administrator", "AdminLab!2026#Secure"),
            ("alice", "developer", "AliceLab!2026#Dev"),
            ("bob", "analyst", "BobLab!2026#Audit"),
        ]

        for username, role, raw_password in seed_users:
            cursor.execute(
                """
                INSERT INTO users (username, role, legacy_digest, password_pbkdf2)
                VALUES (?, ?, ?, ?)
                """,
                (
                    username,
                    role,
                    hash_legacy_sha256(raw_password),
                    hash_pbkdf2(raw_password),
                ),
            )

        conn.commit()
        print(f"Banco inicializado com sucesso em: {DB_PATH}")
        print("Usuários de teste criados: admin, alice, bob")
    finally:
        conn.close()


if __name__ == "__main__":
    init_database()
