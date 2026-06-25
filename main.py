import os
import socket
import sys

import uvicorn


DEFAULT_PORT = 8000
IS_WINDOWS = sys.platform.startswith("win")


def _parse_port(value: str | None, fallback: int) -> int:
    if value is None or str(value).strip() == "":
        return fallback
    try:
        parsed = int(str(value).strip())
    except ValueError:
        print(f"Valor de puerto invalido ({value!r}). Se usara {fallback}.")
        return fallback
    if not 1 <= parsed <= 65535:
        print(f"Puerto fuera de rango ({parsed}). Se usara {fallback}.")
        return fallback
    return parsed


def resolve_server_config() -> tuple[str, int, bool]:
    host = os.getenv("APP_HOST", "0.0.0.0").strip() or "0.0.0.0"
    port = _parse_port(os.getenv("APP_PORT", os.getenv("PORT")), DEFAULT_PORT)
    reload_enabled = os.getenv("APP_RELOAD", "true").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    return host, port, reload_enabled


def get_probe_hosts(host: str) -> list[str]:
    if host in {"localhost", "127.0.0.1"}:
        return ["127.0.0.1"]

    if host == "0.0.0.0":
        return ["127.0.0.1", "0.0.0.0"]

    return [host]


def is_port_available(host: str, port: int) -> bool:
    for probe_host in get_probe_hosts(host):
        if not can_bind(probe_host, port):
            return False

    return True


def can_bind(host: str, port: int) -> bool:
    resolved_host = "127.0.0.1" if host == "localhost" else host

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        # En Linux/macOS habilitamos SO_REUSEADDR para evitar falsos positivos
        # cuando un puerto queda en TIME_WAIT. En Windows ese flag tiene otra
        # semantica (permite secuestrar puertos), por lo que se omite.
        if not IS_WINDOWS:
            try:
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            except OSError:
                pass
        try:
            sock.bind((resolved_host, port))
        except OSError:
            return False

    return True


def resolve_available_port(host: str, preferred_port: int, max_attempts: int = 20) -> tuple[int, int | None]:
    if is_port_available(host, preferred_port):
        return preferred_port, None

    for port in range(preferred_port + 1, preferred_port + max_attempts + 1):
        if is_port_available(host, port):
            return port, preferred_port

    raise RuntimeError(f"No hay puertos disponibles entre {preferred_port} y {preferred_port + max_attempts}.")


def detect_lan_hostname() -> str | None:
    try:
        hostname = socket.gethostname()
        if not hostname:
            return None
        ip = socket.gethostbyname(hostname)
    except OSError:
        return None
    if ip.startswith("127.") or ip in {"0.0.0.0", ""}:
        return None
    return ip


def print_system_urls(host: str, port: int) -> None:
    urls: list[str] = []

    if host not in {"0.0.0.0", "127.0.0.1", "localhost"}:
        urls.append(f"http://{host}:{port}")

    urls.extend(
        [
            f"http://127.0.0.1:{port}",
            f"http://localhost:{port}",
        ]
    )

    if host == "0.0.0.0":
        lan_ip = detect_lan_hostname()
        if lan_ip:
            urls.append(f"http://{lan_ip}:{port}")

    print("Sistema disponible en:")
    for url in urls:
        print(f"- {url}")


def print_port_warning(requested_port: int, resolved_port: int) -> None:
    if requested_port == resolved_port:
        return

    print(f"Puerto {requested_port} ocupado. Se usará el puerto {resolved_port} para este sistema.")


def main() -> int:
    host, requested_port, reload_enabled = resolve_server_config()
    try:
        port, occupied_port = resolve_available_port(host, requested_port)
    except RuntimeError as exc:
        print(str(exc))
        return 1

    if occupied_port is not None:
        print_port_warning(occupied_port, port)
    print_system_urls(host, port)

    try:
        uvicorn.run("app.main:app", host=host, port=port, reload=reload_enabled)
    except KeyboardInterrupt:
        print("\nServidor detenido por el usuario.")
        return 0
    except OSError as exc:
        print(f"No fue posible iniciar el servidor en {host}:{port} ({exc}).")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
