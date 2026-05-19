#!/bin/bash
set -e
cd "$(dirname "$0")"

# Prefer Anaconda — pywebview installs reliably there on macOS
if /opt/anaconda3/bin/python3 -c "import sys; sys.exit(0)" 2>/dev/null; then
  PY="/opt/anaconda3/bin/python3"
elif /usr/bin/python3 -c "import tkinter" 2>/dev/null; then
  PY="/usr/bin/python3"
else
  PY="python3"
fi

if ! "$PY" -c "import webview" 2>/dev/null; then
  echo "Installing pywebview (one-time)…"
  "$PY" -m pip install pywebview
fi

exec "$PY" pomodoro.py
