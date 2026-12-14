"""
Laboratório Multi-Falhas em Python + SQLite (INTENCIONALMENTE VULNERÁVEL).
Contém 3 vulnerabilidades didáticas para mentoria de AppSec e DevSecOps no Hermes:
  1. Login com SQL Injection (CWE-89) + senha armazenada em texto claro sem hash (CWE-256)
  2. Consulta de perfil com IDOR / Broken Object Level Authorization (CWE-639)
  3. Chave secreta hardcoded no código-fonte (CWE-798)

USO EXCLUSIVO EM LABORATÓRIO LOCAL ISOLADO.
"""

import argparse
import hashlib
import hmac
import json
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

DB_PATH = Path(__file__).resolve().parent / "lab_users.db"

# ==============================================================================
# FALHA 3 (CWE-798): Chave secreta hardcoded diretamente no código-fonte.
# Em vez de carregar de variável de ambiente/cofre com fail-closed, o segredo
# fica exposto no repositório para qualquer pessoa com acesso ao código.
# ==============================================================================
APP_SECRET_KEY = "dev-hardcoded-app-secret-2026-change-me"


def init_db(reset: bool = False) -> None:
    """Inicializa o banco SQLite local com usuários fictícios de laboratório."""
    if reset and DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                role TEXT NOT NULL,
                email TEXT NOT NULL,
                internal_note TEXT NOT NULL
            )
            """
        )

        # FALHA 1B (CWE-256): Senhas armazenadas em texto claro sem salt/KDF.
        test_users = [
            (
                "admin",
                "AdminLab!2026#Secure",
                "administrator",
                "admin@lab.local",
                "Acesso administrativo completo ao ambiente de laboratório.",
            ),
            (
                "alice",
                "AliceLab!2026#Dev",
                "developer",
                "alice@lab.local",
                "Desenvolvedora backend responsável pela API.",
            ),
            (
                "bob",
                "BobLab!2026#Audit",
                "analyst",
                "bob@lab.local",
                "Analista de segurança em treinamento.",
            ),
        ]

        for username, plain_password, role, email, note in test_users:
            cursor.execute(
                """
                INSERT OR IGNORE INTO users (username, password, role, email, internal_note)
                VALUES (?, ?, ?, ?, ?)
                """,
                (username, plain_password, role, email, note),
            )
        conn.commit()
    finally:
        conn.close()


def issue_session_token(username: str) -> str:
    """Gera token de demonstração assinado com a chave hardcoded (CWE-798)."""
    signature = hmac.new(
        APP_SECRET_KEY.encode("utf-8"),
        username.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{username}.{signature[:16]}"


def login(username: str, password: str) -> dict[str, Any]:
    """
    FALHA 1 (CWE-89 + CWE-256):
    - Concatenação direta da entrada do usuário na query SQL (SQL Injection).
    - Comparação direta de senha em texto claro sem hash (PBKDF2/Argon2).
    """
    init_db()

    # VULNERABILIDADE INTENCIONAL (CWE-89): interpolação direta de username e password
    query = (
        "SELECT id, username, role FROM users "
        f"WHERE username = '{username}' AND password = '{password}'"
    )

    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(query)
        user = cursor.fetchone()
        if user:
            return {
                "authenticated": True,
                "user": {"id": user[0], "username": user[1], "role": user[2]},
                "token": issue_session_token(user[1]),
            }
        return {"authenticated": False, "error": "Usuário ou senha inválidos."}
    except sqlite3.Error as exc:
        # Exposição adicional de erro interno SQL (CWE-209)
        return {"authenticated": False, "error": f"Erro de banco de dados: {exc}"}
    finally:
        conn.close()


def get_profile(user_id: int) -> dict[str, Any]:
    """
    FALHA 2 (CWE-639 - IDOR / Broken Object Level Authorization):
    Retorna dados de qualquer perfil apenas informando o user_id,
    sem validar sessão autenticada nem verificar posse do recurso (ownership).
    """
    init_db()
    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, username, role, email, internal_note FROM users WHERE id = ?",
            (user_id,),
        )
        row = cursor.fetchone()
        if not row:
            return {"found": False, "error": "Perfil não encontrado."}
        return {
            "found": True,
            "profile": {
                "id": row[0],
                "username": row[1],
                "role": row[2],
                "email": row[3],
                "internal_note": row[4],
            },
        }
    finally:
        conn.close()


class LabHTTPHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path != "/profile":
            self._send_json(404, {"error": "Endpoint não encontrado."})
            return

        params = parse_qs(parsed.query)
        raw_id = params.get("user_id", [""])[0]
        try:
            user_id = int(raw_id)
        except ValueError:
            self._send_json(400, {"error": "Parâmetro user_id inválido."})
            return

        # FALHA 2 (CWE-639): nenhum token/sessão é verificado antes de retornar o perfil
        result = get_profile(user_id)
        status = 200 if result.get("found") else 404
        self._send_json(status, result)

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/login":
            self._send_json(404, {"error": "Endpoint não encontrado."})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(content_length)
        try:
            data = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "JSON inválido."})
            return

        username = str(data.get("username", ""))
        password = str(data.get("password", ""))
        result = login(username, password)
        status = 200 if result.get("authenticated") else 401
        self._send_json(status, result)

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return

    def _send_json(self, status: int, body: dict[str, Any]) -> None:
        encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Laboratório multi-falhas (CWE-89/256, CWE-639, CWE-798)."
    )
    parser.add_argument("--init", action="store_true", help="Recria o banco SQLite local")
    parser.add_argument("--username", help="Usuário para teste de login via CLI")
    parser.add_argument("--password", help="Senha para teste de login via CLI")
    parser.add_argument("--profile", type=int, help="Consulta perfil por ID (demo IDOR)")
    parser.add_argument("--serve", action="store_true", help="Inicia servidor HTTP local")
    parser.add_argument("--port", type=int, default=5000, help="Porta HTTP local")
    args = parser.parse_args()

    if args.init:
        init_db(reset=True)
        print(f"Banco multi-falhas reinicializado em: {DB_PATH}")
        return

    if args.serve:
        init_db()
        server = HTTPServer(("127.0.0.1", args.port), LabHTTPHandler)
        print(f"Servidor de laboratório ativo em http://127.0.0.1:{args.port}")
        server.serve_forever()
        return

    if args.profile is not None:
        print(json.dumps(get_profile(args.profile), indent=2, ensure_ascii=False))
        return

    if args.username is not None and args.password is not None:
        print(json.dumps(login(args.username, args.password), indent=2, ensure_ascii=False))
        return

    parser.print_help()


if __name__ == "__main__":
    main()
