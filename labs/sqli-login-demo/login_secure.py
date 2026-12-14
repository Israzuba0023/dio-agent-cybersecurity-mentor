"""
Aplicação de login remediada contra SQL Injection (CWE-89).
Implementa consultas parametrizadas (Prepared Statements), validação de entrada,
verificação PBKDF2-HMAC-SHA256 em tempo constante e tratamento seguro de erros.
"""

import argparse
import hashlib
import hmac
import json
import re
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "users.db"
PBKDF2_ITERATIONS = 200_000
USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9_.-]{3,32}$")


def verify_pbkdf2(password: str, stored_hash: str) -> bool:
    """Verifica senha contra hash PBKDF2 armazenado usando comparação em tempo constante."""
    try:
        salt, expected_hex = stored_hash.split("$", 1)
    except ValueError:
        return False

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ITERATIONS,
    ).hex()
    return hmac.compare_digest(derived, expected_hex)


def validate_credentials(username: str, password: str) -> tuple[bool, str]:
    """Valida formato e limites básicos antes de consultar o banco."""
    if not isinstance(username, str) or not isinstance(password, str):
        return False, "Credenciais inválidas."
    if not USERNAME_PATTERN.fullmatch(username):
        return False, "Credenciais inválidas."
    if len(password) < 8 or len(password) > 128:
        return False, "Credenciais inválidas."
    return True, ""


def authenticate_secure(username: str, password: str) -> dict[str, Any]:
    """Autentica usuário com Prepared Statement e verificação criptográfica segura."""
    valid, error_msg = validate_credentials(username, password)
    if not valid:
        return {"authenticated": False, "error": error_msg}

    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        # CORREÇÃO (Secure by Design): placeholder '?' separa estritamente código SQL de dados.
        cursor.execute(
            "SELECT id, username, role, password_pbkdf2 FROM users WHERE username = ?",
            (username,),
        )
        row = cursor.fetchone()
        if not row:
            return {"authenticated": False, "error": "Credenciais inválidas."}

        user_id, db_username, role, stored_hash = row
        if not verify_pbkdf2(password, stored_hash):
            return {"authenticated": False, "error": "Credenciais inválidas."}

        return {
            "authenticated": True,
            "user": {"id": user_id, "username": db_username, "role": role},
        }
    except sqlite3.Error:
        # Nunca expor detalhes internos de exceções SQL ao cliente
        return {"authenticated": False, "error": "Erro interno ao processar autenticação."}
    finally:
        conn.close()


class SecureLoginHandler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/login":
            self._send_json(404, {"error": "Rota não encontrada."})
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length)
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "JSON inválido."})
            return

        username = payload.get("username", "")
        password = payload.get("password", "")
        result = authenticate_secure(username, password)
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
        description="Versão segura de login com consultas parametrizadas."
    )
    parser.add_argument("--username", help="Nome de usuário para teste via CLI")
    parser.add_argument("--password", help="Senha para teste via CLI")
    parser.add_argument("--serve", action="store_true", help="Inicia servidor HTTP local")
    parser.add_argument("--port", type=int, default=5051, help="Porta HTTP local")
    args = parser.parse_args()

    if not DB_PATH.exists():
        raise SystemExit("Banco users.db não encontrado. Execute init_db.py primeiro.")

    if args.serve:
        server = HTTPServer(("127.0.0.1", args.port), SecureLoginHandler)
        print(f"Servidor seguro escutando em http://127.0.0.1:{args.port}/login")
        server.serve_forever()
    elif args.username is not None and args.password is not None:
        result = authenticate_secure(args.username, args.password)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
