#!/bin/bash
# ─── Robot Eyes — Pi startup script ──────────────────────────────────────────
# Run this once on your Pi to install everything and start the backend.
# Usage:  chmod +x start.sh && ./start.sh

set -e
cd "$(dirname "$0")"

echo ""
echo "🤖 Robot Eyes — Setup & Start"
echo "────────────────────────────────"

# ── 1. Python deps ────────────────────────────────────────────────────────────
if [ ! -d "venv" ]; then
  echo "→ Creating Python virtual environment..."
  python3 -m venv venv
fi

echo "→ Installing Python dependencies..."
./venv/bin/pip install --quiet --upgrade pip
./venv/bin/pip install --quiet -r requirements.txt

# ── 2. .env ───────────────────────────────────────────────────────────────────
if [ ! -f ".env" ]; then
  echo "→ Creating .env from template..."
  cp .env.example .env
  echo ""
  echo "  ⚠️  Edit .env to set your LLM provider and API keys before continuing."
  echo "     nano .env"
  echo ""
  read -p "  Press ENTER when done..."
fi

# ── 3. Piper TTS (optional) ───────────────────────────────────────────────────
TTS_PROVIDER=$(grep TTS_PROVIDER .env | cut -d= -f2 | tr -d ' ')

if [ "$TTS_PROVIDER" = "piper" ]; then
  PIPER_PATH=$(grep PIPER_MODEL_PATH .env | cut -d= -f2 | tr -d ' ')
  PIPER_DIR=$(dirname "$PIPER_PATH")

  if [ ! -f "$PIPER_PATH" ]; then
    echo ""
    echo "→ Piper model not found. Downloading..."
    mkdir -p "$PIPER_DIR"

    # Download piper binary for Pi (aarch64)
    if ! command -v piper &> /dev/null; then
      echo "  Downloading piper binary..."
      wget -q --show-progress -O /tmp/piper.tar.gz \
        https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_aarch64.tar.gz
      tar -xzf /tmp/piper.tar.gz -C "$PIPER_DIR" --strip-components=1
      sudo ln -sf "$PIPER_DIR/piper" /usr/local/bin/piper
      echo "  ✓ Piper binary installed"
    fi

    # Download voice model
    echo "  Downloading en_US-lessac-medium voice model (~60MB)..."
    BASE="https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium"
    wget -q --show-progress -O "${PIPER_PATH}" "${BASE}/en_US-lessac-medium.onnx"
    wget -q --show-progress -O "${PIPER_PATH}.json" "${BASE}/en_US-lessac-medium.onnx.json"
    echo "  ✓ Voice model downloaded"
  else
    echo "→ Piper model found ✓"
  fi
fi

# ── 4. Start backend ──────────────────────────────────────────────────────────
source .env
HOST="${BACKEND_HOST:-0.0.0.0}"
PORT="${BACKEND_PORT:-8000}"

echo ""
echo "→ Starting Robot Eyes backend on ${HOST}:${PORT}..."
echo "  Frontend: open http://$(hostname -I | awk '{print $1}'):${PORT}/ui"
echo "  API docs: http://$(hostname -I | awk '{print $1}'):${PORT}/docs"
echo ""

./venv/bin/uvicorn main:app \
  --host "$HOST" \
  --port "$PORT" \
  --reload \
  --log-level info