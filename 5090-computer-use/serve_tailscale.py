"""Launch Windows-MCP for Tailscale Serve without changing installed packages.

Keeps the bind address and Bearer auth from config.toml. Extends both Host
checks (FastMCP and Starlette TrustedHostMiddleware) with the Tailscale DNS
name only. Does not disable authentication or tool filters.
"""
from __future__ import annotations

import json
import os
import sys

TS_HOST = "home-server-windows5090.tail47a647.ts.net"
ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    "[::1]",
    "::1",
    "localhost:8932",
    "127.0.0.1:8932",
    "[::1]:8932",
    TS_HOST,
    TS_HOST + ":8932",
]

# FastMCP reads this when its settings module is imported.
os.environ["FASTMCP_HTTP_ALLOWED_HOSTS"] = json.dumps(ALLOWED_HOSTS)

import windows_mcp.__main__ as wm  # noqa: E402

_original_http_middleware = wm._http_middleware


def _http_middleware(*args, **kwargs):
    current = list(kwargs.get("allowed_hosts") or [])
    merged: list[str] = []
    for host in [*current, *ALLOWED_HOSTS]:
        if host not in merged:
            merged.append(host)
    kwargs["allowed_hosts"] = merged
    return _original_http_middleware(*args, **kwargs)


wm._http_middleware = _http_middleware


def main() -> None:
    if len(sys.argv) == 1:
        sys.argv.extend(
            [
                "serve",
                "--config",
                r"C:\Users\dayou\.windows-mcp\config.toml",
            ]
        )
    wm.main()


if __name__ == "__main__":
    main()
