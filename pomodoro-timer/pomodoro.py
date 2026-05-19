#!/usr/bin/env python3
"""Pomodoro desktop timer — modern web UI in a native window."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent / "web"
INDEX = WEB_DIR / "index.html"


class Api:
    """Bridge for JavaScript → Python (notifications, window pin)."""

    def notify(self, title: str, body: str) -> None:
        safe_title = title.replace('"', '\\"')
        safe_body = body.replace('"', '\\"')
        script = (
            f'display notification "{safe_body}" '
            f'with title "{safe_title}" sound name "Glass"'
        )
        try:
            subprocess.run(["osascript", "-e", script], check=False)
        except OSError:
            pass

    def set_on_top(self, on_top: bool) -> None:
        import webview

        if webview.windows:
            webview.windows[0].on_top = on_top


def run_webview() -> None:
    import webview

    api = Api()
    window = webview.create_window(
        "🍅 Pomodoro",
        str(INDEX),
        width=400,
        height=640,
        resizable=False,
        on_top=True,
        js_api=api,
    )
    webview.start(debug=False)


def run_tkinter_fallback() -> None:
    print("Installing pywebview for the best UI: pip install pywebview", file=sys.stderr)
    print("Opening in your default browser instead…", file=sys.stderr)
    import webbrowser

    webbrowser.open(INDEX.as_uri())


def main() -> None:
    if not INDEX.exists():
        print(f"Missing UI files at {WEB_DIR}", file=sys.stderr)
        sys.exit(1)
    try:
        run_webview()
    except ImportError:
        run_tkinter_fallback()


if __name__ == "__main__":
    main()
