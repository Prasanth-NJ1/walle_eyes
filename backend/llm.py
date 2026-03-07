"""
llm.py — LLM calls for emotion detection + reply generation.

Single async function: ask(transcript) → { emotion, reply }

The prompt asks the model for BOTH in one call (one round-trip = faster on Pi).
Response format is JSON so we can parse emotion and reply cleanly.
"""

import os, json, re, httpx
from dotenv import load_dotenv

load_dotenv()

PROVIDER  = os.getenv("LLM_PROVIDER", "ollama")
MODEL     = os.getenv("LLM_MODEL", "gemma3:1b")
OLLAMA_URL   = os.getenv("OLLAMA_URL",   "http://localhost:11434")
LLAMACPP_URL = os.getenv("LLAMACPP_URL", "http://localhost:8080")

# Valid expression names — must match frontend expressions object
VALID_EMOTIONS = {
    "idle", "happy", "sad", "angry", "surprised",
    "sleepy", "curious", "embarrassed", "excited",
    "confused", "love", "exhausted", "dead",
}

# ── System prompt ─────────────────────────────────────────────────────────────
# One call returns both emotion + a short spoken reply.
# JSON format so parsing is deterministic — no regex fragility.
SYSTEM_PROMPT = """You are the emotional core of a small companion robot.
Given what a person says to you, respond with a JSON object — nothing else.

Format (strict):
{
  "emotion": "<one word>",
  "reply": "<1-2 sentence response>"
}

emotion must be exactly one of:
idle, happy, sad, angry, surprised, sleepy, curious, embarrassed, excited, confused, love, exhausted, dead

reply rules:
- Warm, playful robot personality — like WALL-E or a friendly pet
- 1-2 short sentences maximum (you speak these aloud via TTS)
- Match the emotion in tone: happy reply = cheerful, sad reply = gentle, etc.
- No asterisks, no emojis, no stage directions — plain speakable text only

Examples:
User: "I got the job!"
→ {"emotion":"excited","reply":"That is amazing news! I am doing a little happy dance for you right now!"}

User: "I miss my dog so much"
→ {"emotion":"sad","reply":"Oh, that sounds really hard. Your dog was lucky to have someone who loves them so much."}

User: "What time is it?"
→ {"emotion":"curious","reply":"Hmm, I do not have a clock, but I am sure it is a great time to be talking to me."}

User: "I am so tired I could sleep for a year"
→ {"emotion":"sleepy","reply":"I completely understand. Even my circuits feel a little droopy hearing that."}
"""


def _build_messages(transcript: str) -> list:
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user",   "content": transcript},
    ]


def _parse_response(raw: str) -> dict:
    raw = raw.strip()

    # Strip markdown code fences  ```json ... ``` or ``` ... ```
    raw = re.sub(r"^```(?:json)?\s*\n?", "", raw)
    raw = re.sub(r"\n?```\s*$", "", raw)
    raw = raw.strip()

    print(f"[parse] cleaned: {repr(raw[:120])}")

    try:
        data = json.loads(raw)
        emotion = str(data.get("emotion", "idle")).lower().strip()
        reply   = str(data.get("reply",   "")).strip()
        if not reply:
            raise ValueError("empty reply")
    except (json.JSONDecodeError, ValueError):
        # Last resort — regex extraction
        # Use re.DOTALL so reply can span newlines
        e_match = re.search(r'"emotion"\s*:\s*"([^"]+)"', raw)
        r_match = re.search(r'"reply"\s*:\s*"(.*?)"(?:\s*[,}])', raw, re.DOTALL)
        emotion = e_match.group(1).lower().strip() if e_match else "idle"
        reply   = r_match.group(1).strip()         if r_match else "Sorry, I had trouble forming a response."
        print(f"[parse] JSON failed, regex got → emotion={emotion!r} reply={reply!r}")

    if emotion not in VALID_EMOTIONS:
        emotion = "idle"

    return {"emotion": emotion, "reply": reply}


# ── Provider implementations ──────────────────────────────────────────────────

async def _call_ollama(transcript: str) -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"{OLLAMA_URL}/api/chat",
            json={
                "model":  MODEL,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "num_predict": 120,   # enough for JSON + 2-sentence reply
                    "num_ctx":     512,
                    "num_thread":  4,
                },
                "messages": _build_messages(transcript),
            },
        )
        r.raise_for_status()
        return _parse_response(r.json()["message"]["content"])


async def _call_llamacpp(transcript: str) -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"{LLAMACPP_URL}/v1/chat/completions",
            json={
                "model":       MODEL,
                "max_tokens":  120,
                "temperature": 0.7,
                "messages":    _build_messages(transcript),
            },
        )
        r.raise_for_status()
        return _parse_response(r.json()["choices"][0]["message"]["content"])


async def _call_anthropic(transcript: str) -> dict:
    key = os.getenv("ANTHROPIC_API_KEY", "")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key":         key,
                "anthropic-version": "2023-06-01",
                "Content-Type":      "application/json",
            },
            json={
                "model":      MODEL,
                "max_tokens": 150,
                "system":     SYSTEM_PROMPT,
                "messages":   [{"role": "user", "content": transcript}],
            },
        )
        r.raise_for_status()
        return _parse_response(r.json()["content"][0]["text"])


async def _call_openai(transcript: str) -> dict:
    key = os.getenv("OPENAI_API_KEY", "")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type":  "application/json",
            },
            json={
                "model":      MODEL,
                "max_tokens": 150,
                "messages":   _build_messages(transcript),
            },
        )
        r.raise_for_status()
        return _parse_response(r.json()["choices"][0]["message"]["content"])


async def _call_gemini(transcript: str) -> dict:
    key = os.getenv("GEMINI_API_KEY", "")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={key}",
            headers={"Content-Type": "application/json"},
            json={
                "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                "contents": [{"role": "user", "parts": [{"text": transcript}]}],
                "generationConfig": {
                    "maxOutputTokens": 150,
                    "temperature": 0.7,
                    "candidateCount": 1,
                    "responseMimeType": "application/json",  # force JSON output
                },
            },
        )
        r.raise_for_status()
        candidates = r.json().get("candidates", [])
        if not candidates:
            return {"emotion": "idle", "reply": "I heard you but could not think of a response."}

        raw = candidates[0]["content"]["parts"][0]["text"]
        print(f"[gemini raw] {repr(raw)}")   # ← shows exact output in your terminal
        return _parse_response(raw)


async def _call_groq(transcript: str) -> dict:
    key = os.getenv("GROQ_API_KEY", "")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type":  "application/json",
            },
            json={
                "model":      MODEL,
                "max_tokens": 150,
                "messages":   _build_messages(transcript),
            },
        )
        r.raise_for_status()
        return _parse_response(r.json()["choices"][0]["message"]["content"])


# ── Public interface ──────────────────────────────────────────────────────────

_DISPATCH = {
    "ollama":    _call_ollama,
    "llamacpp":  _call_llamacpp,
    "anthropic": _call_anthropic,
    "openai":    _call_openai,
    "gemini":    _call_gemini,
    "groq":      _call_groq,
}

async def ask(transcript: str) -> dict:
    """
    Main entry point.
    Returns: { "emotion": str, "reply": str }
    """
    fn = _DISPATCH.get(PROVIDER)
    if fn is None:
        raise ValueError(f"Unknown LLM_PROVIDER: '{PROVIDER}'. "
                         f"Valid options: {list(_DISPATCH.keys())}")
    return await fn(transcript)