"""
routers/synthesize.py — The Invention Engine core endpoint.
"""
from __future__ import annotations
import json
import re
from fastapi import APIRouter, HTTPException
from google import genai
from google.genai import types as genai_types

from ..models import SynthesizeRequest, SynthesizeResponse, TailoredResume
from ..invention_prompt import SYSTEM_PROMPT, build_user_prompt
from .. import db

router = APIRouter(prefix="/synthesize", tags=["synthesize"])

# Invention level → thinking budget (tokens)
# Gemini 2.5 Pro max thinking budget is 32768 tokens
THINKING_BUDGET_MAP: dict[int, int] = {
    1: 0,       # No thinking — strict polish only
    2: 512,
    3: 1024,
    4: 2048,
    5: 4096,
    6: 8192,
    7: 16384,   # Deep reasoning for full invention
}


def _get_gemini_client() -> genai.Client:
    import os
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set in environment")
    return genai.Client(api_key=key)


def _parse_json_response(text: str) -> dict:
    text = re.sub(r"^```(?:json)?\s*", "", text.strip(), flags=re.MULTILINE)
    text = re.sub(r"\s*```$", "", text.strip(), flags=re.MULTILINE)
    return json.loads(text)


@router.post("/", response_model=SynthesizeResponse)
async def synthesize(req: SynthesizeRequest) -> SynthesizeResponse:
    """
    Core Invention Engine endpoint. Takes a ScrapedJD and invention_level (1-7),
    loads the latest Master Profile from SQLite, calls Gemini 2.5 Pro with
    the appropriate thinking budget, and returns a TailoredResume.
    """
    # Load master profile
    result = await db.get_latest_profile()
    if not result:
        raise HTTPException(
            status_code=404,
            detail="No master profile found. Please upload your resume first via /ingest.",
        )
    profile_id, profile_data = result

    from ..models import MasterProfile
    master = MasterProfile(**profile_data)

    thinking_budget = THINKING_BUDGET_MAP.get(req.invention_level, 2048)
    user_prompt = build_user_prompt(master, req.jd, req.invention_level)

    client = _get_gemini_client()

    try:
        response = client.models.generate_content(
            model="gemini-2.5-pro",
            contents=[
                genai_types.Content(
                    role="user",
                    parts=[genai_types.Part(text=user_prompt)],
                )
            ],
            config=genai_types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.8 if req.invention_level >= 5 else 0.4,
                thinking_config=genai_types.ThinkingConfig(
                    thinking_budget=thinking_budget,
                ),
            ),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {e}")

    try:
        raw_json = _parse_json_response(response.text)
    except (json.JSONDecodeError, ValueError) as e:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini returned invalid JSON: {e}\n\nRaw response (first 500 chars):\n{response.text[:500]}",
        )

    # Validate & coerce confidence tiers
    _coerce_tiers(raw_json)

    try:
        tailored = TailoredResume(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Schema validation failed: {e}")

    session_id = await db.save_session(
        profile_id=profile_id,
        jd_url=req.jd.url,
        jd_title=req.jd.title,
        invention_level=req.invention_level,
        tailored_json=tailored.model_dump(),
    )

    return SynthesizeResponse(session_id=session_id, tailored=tailored)


def _coerce_tiers(data: dict) -> None:
    """
    Ensure every bullet's 'tier' matches its confidence_score if the LLM
    didn't set it correctly.
    """
    def fix_bullets(bullets: list) -> None:
        for b in bullets:
            meta = b.get("metadata", {})
            score = meta.get("confidence_score", 100)
            if score >= 90:
                meta["tier"] = "direct"
                meta["is_invented"] = False
            elif score >= 50:
                meta["tier"] = "bent"
                meta["is_invented"] = False
            else:
                meta["tier"] = "invented"
                meta["is_invented"] = True

    for role in data.get("experience", []):
        fix_bullets(role.get("bullets", []))
    for proj in data.get("projects", []):
        fix_bullets(proj.get("bullets", []))
