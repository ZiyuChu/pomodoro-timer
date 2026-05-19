# 🍅 Desktop Pomodoro Timer

A polished desktop Pomodoro clock with **SVG icons**, **analog + digital clock**, animations, and settings.

## Features

- **Large SVG tomato / coffee / leaf icons** — always visible above the clock hands
- **Animated progress ring** + analog clock with ticking second hand
- **Live system time** display
- **Custom durations** (focus / short / long break)
- **Auto-start** toggle, **sound** chime, **pin on desktop**
- Session dots, keyboard shortcuts (Space / R / S)
- macOS notifications when a session ends

## Run

```bash
cd pomodoro-timer
chmod +x run.sh
./run.sh
```

First run installs `pywebview` automatically (native desktop window).

## Manual install

```bash
pip3 install pywebview
python3 pomodoro.py
```

## Tech

- UI: HTML + CSS + JavaScript (`web/`)
- Window: [pywebview](https://pywebview.flowrl.com/) (native, not a browser tab)
