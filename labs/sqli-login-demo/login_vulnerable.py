"""
Aplicação de login intencionalmente vulnerável a SQL Injection (CWE-89).
USO EXCLUSIVO EM LABORATÓRIO ISOLADO PARA MENTORIA DE APPSEC.
"""

import argparse
import hashlib
import json
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent / "users.db"


def authenticate_vulnerable(username: str, password: str) -> dict[str, Any]:
    """Autentica usuário concatenando entrada diretamente na query SQL (INSEGURO)."""
    digest = hashlib.sha256(password.encode("utf-8")).hexdigest()

    # VULNERABILIDADE INTENCIONAL (CWE-89): concatenação direta de string na consulta SQL.
    query = (
        "SELECT id, username, role "
        f"FROM users WHERE username = '{username}' "
        f"AND legacy_digest = '{digest}'"
    )

    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(query)
        row = cursor.fetchone()
        if row:
            return {
                "authenticated": True,
                "user": {"id": row[0], "username": row[1], "role": row[2]},
                "executed_query": query,
            }
        return {
            "authenticated": False,
            "error": "Usuário ou senha inválidos.",
            "executed_query": query,
        }
    except sqlite3.Error as exc:
        # Exposição adicional de erro interno do banco de dados
        return {
            "authenticated": False,
            "error": f"Erro SQL: {exc}",
            "executed_query": query,
        }
    finally:
        conn.close()


class VulnerableLoginHandler(BaseHTTPRequestHandler):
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

        username = str(payload.get("username", ""))
        password = str(payload.get("password", ""))
        result = authenticate_vulnerable(username, password)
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
        description="Demo de login vulnerável a SQL Injection (apenas laboratório)."
    )
    parser.add_argument("--username", help="Nome de usuário para teste via CLI")
    parser.add_argument("--password", help="Senha para teste via CLI")
    parser.add_argument("--serve", action="store_true", help="Inicia servidor HTTP local")
    parser.add_argument("--port", type=int, default=5050, help="Porta HTTP local")
    args = parser.parse_args()

    if not DB_PATH.exists():
        raise SystemExit("Banco users.db não encontrado. Execute init_db.py primeiro.")

    if args.serve:
        server = HTTPServer(("127.0.0.1", args.port), VulnerableLoginHandler)
        print(f"Servidor vulnerável escutando em http://127.0.0.1:{args.port}/login")
        server.serve_forever()
    elif args.username is not None and args.password is not None:
        result = authenticate_vulnerable(args.username, args.password)
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
