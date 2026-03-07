"""
main.py — Robot Eyes backend (FastAPI)

Endpoints:
  GET  /health              → { status, provider, tts, model }
  POST /interact            → { emotion, reply }  +  sets audio cookie
  GET  /speak?text=...      → audio stream (WAV or MP3)
  GET  /config              → { provider, model, tts_provider } (no secrets)

The frontend calls /interact with the voice transcript.
The backend calls the LLM and TTS, returns emotion + reply text + audio URL.
The frontend animates the eyes and plays the audio.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv

from llm import ask
from tts import speak

load_dotenv()

EXPRESSION_HOLD = float(os.getenv("EXPRESSION_HOLD_SECONDS", "6"))


# ── App setup ─────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🤖 Robot Eyes backend starting...")
    print(f"   LLM provider : {os.getenv('LLM_PROVIDER', 'ollama')}")
    print(f"   LLM model    : {os.getenv('LLM_MODEL', 'gemma3:1b')}")
    print(f"   TTS provider : {os.getenv('TTS_PROVIDER', 'piper')}")
    print(f"   Listening on : {os.getenv('BACKEND_HOST','0.0.0.0')}:{os.getenv('BACKEND_PORT','8000')}")
    yield
    print("🤖 Robot Eyes backend stopped.")


app = FastAPI(title="Robot Eyes API", lifespan=lifespan)

# Allow the frontend (served on a different port, or the Pi's IP) to call us
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # tighten this to your Pi's IP in production
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve the frontend from /  (optional — you can also use a separate server)
frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend")
if os.path.exists(frontend_path):
    app.mount("/ui", StaticFiles(directory=frontend_path, html=True), name="frontend")


# ── Request / Response models ─────────────────────────────────────────────────

class InteractRequest(BaseModel):
    transcript: str             # what the user said

class InteractResponse(BaseModel):
    emotion:     str            # one of the valid expression keys
    reply:       str            # spoken response text
    audio_url:   str            # URL frontend can GET to play audio
    hold_seconds: float         # how long to hold expression before idle


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {
        "status":       "ok",
        "llm_provider": os.getenv("LLM_PROVIDER", "ollama"),
        "llm_model":    os.getenv("LLM_MODEL", "gemma3:1b"),
        "tts_provider": os.getenv("TTS_PROVIDER", "piper"),
    }


@app.get("/config")
async def config():
    """Frontend calls this on load to know what's running — no secrets returned."""
    return {
        "llm_provider": os.getenv("LLM_PROVIDER", "ollama"),
        "llm_model":    os.getenv("LLM_MODEL", "gemma3:1b"),
        "tts_provider": os.getenv("TTS_PROVIDER", "piper"),
        "hold_seconds": EXPRESSION_HOLD,
    }


@app.post("/interact", response_model=InteractResponse)
async def interact(body: InteractRequest):
    """
    Main endpoint. Frontend sends voice transcript, gets back:
      - emotion  → which eye expression to show
      - reply    → text of the robot's spoken response
      - audio_url → GET this to stream the TTS audio
    """
    if not body.transcript.strip():
        raise HTTPException(status_code=400, detail="transcript is empty")

    # 1. Ask LLM for emotion + reply (single round-trip)
    try:
        result = await ask(body.transcript)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM error: {e}")

    emotion = result["emotion"]
    reply   = result["reply"]

    # 2. Build audio URL — frontend fetches this separately so it can
    #    start animating immediately without waiting for TTS to finish
    import urllib.parse
    audio_url = f"/speak?text={urllib.parse.quote(reply)}"

    return InteractResponse(
        emotion=emotion,
        reply=reply,
        audio_url=audio_url,
        hold_seconds=EXPRESSION_HOLD,
    )


@app.get("/speak")
async def speak_endpoint(text: str):
    """
    Synthesise text → audio.
    Frontend fetches this URL and plays it with the Web Audio API.
    """
    if not text.strip():
        return Response(content=b"", media_type="audio/wav")

    try:
        audio_bytes, mime = await speak(text)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"TTS error: {e}")

    if not audio_bytes:
        return Response(content=b"", media_type="audio/wav")

    return Response(
        content=audio_bytes,
        media_type=mime,
        headers={
            # Tell browser not to cache — each call produces fresh audio
            "Cache-Control": "no-store",
        },
    )