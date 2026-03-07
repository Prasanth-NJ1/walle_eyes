"""
tts.py — Text-to-Speech for the robot.

Supports:
  piper  → fully local, fast on Pi, no internet needed
  google → Google Cloud TTS, higher quality, needs API key
  none   → returns empty bytes (silent — eyes still animate)

Returns raw WAV bytes that FastAPI streams directly to the browser.
The browser plays it with the Web Audio API.
"""

import os, asyncio, subprocess, tempfile, io
from dotenv import load_dotenv

load_dotenv()

TTS_PROVIDER     = os.getenv("TTS_PROVIDER", "piper")
PIPER_MODEL_PATH = os.getenv("PIPER_MODEL_PATH", "/home/pi/piper/en_US-lessac-medium.onnx")
GOOGLE_TTS_KEY   = os.getenv("GOOGLE_TTS_KEY", "")


# ── Piper (local) ─────────────────────────────────────────────────────────────
# Piper reads text from stdin and writes a WAV file.
# We run it as a subprocess — works perfectly on Pi ARM.
#
# Install piper on Pi:
#   mkdir ~/piper && cd ~/piper
#   wget https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_aarch64.tar.gz
#   tar -xzf piper_linux_aarch64.tar.gz
#   # Download voice model:
#   wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx
#   wget https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json
#   # Update PIPER_MODEL_PATH in .env to point to the .onnx file

async def _piper_tts(text: str) -> bytes:
    model_path = PIPER_MODEL_PATH
    model_json = model_path + ".json"

    if not os.path.exists(model_path):
        raise FileNotFoundError(
            f"Piper model not found at {model_path}. "
            f"See comments in tts.py for download instructions."
        )

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav_path = tmp.name

    try:
        # Run piper in a thread pool so we don't block FastAPI's event loop
        proc = await asyncio.create_subprocess_exec(
            "piper",
            "--model",  model_path,
            "--config", model_json,
            "--output_file", wav_path,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        _, stderr = await proc.communicate(input=text.encode())

        if proc.returncode != 0:
            raise RuntimeError(f"Piper failed: {stderr.decode()}")

        with open(wav_path, "rb") as f:
            return f.read()
    finally:
        if os.path.exists(wav_path):
            os.unlink(wav_path)


# ── Google Cloud TTS ──────────────────────────────────────────────────────────
# Returns MP3 bytes (Google doesn't do WAV by default — browser plays both fine)

async def _google_tts(text: str) -> bytes:
    import httpx
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"https://texttospeech.googleapis.com/v1/text:synthesize?key={GOOGLE_TTS_KEY}",
            json={
                "input":       {"text": text},
                "voice":       {"languageCode": "en-US", "name": "en-US-Neural2-D"},
                "audioConfig": {"audioEncoding": "MP3", "speakingRate": 1.05},
            },
        )
        r.raise_for_status()
        import base64
        return base64.b64decode(r.json()["audioContent"])


# ── None ──────────────────────────────────────────────────────────────────────

async def _no_tts(_text: str) -> bytes:
    return b""


# ── Public interface ──────────────────────────────────────────────────────────

_DISPATCH = {
    "piper":  _piper_tts,
    "google": _google_tts,
    "none":   _no_tts,
}

async def speak(text: str) -> tuple[bytes, str]:
    """
    Synthesise speech for text.
    Returns (audio_bytes, mime_type)
    mime_type is 'audio/wav' for piper, 'audio/mpeg' for google, '' for none.
    """
    fn = _DISPATCH.get(TTS_PROVIDER, _no_tts)
    audio = await fn(text)

    mime = ""
    if TTS_PROVIDER == "piper":
        mime = "audio/wav"
    elif TTS_PROVIDER == "google":
        mime = "audio/mpeg"

    return audio, mime