"""
routers/ingest.py — Parse uploaded resume PDF/Markdown into MasterProfile.
"""
from __future__ import annotations
import json
import re
from fastapi import APIRouter, File, UploadFile, HTTPException
from google import genai
from google.genai import types as genai_types

from ..models import MasterProfile, IngestResponse
from .. import db

router = APIRouter(prefix="/ingest", tags=["ingest"])


def _get_gemini_client() -> genai.Client:
    import os
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set in environment")
    return genai.Client(api_key=key)


PARSE_SYSTEM = """\
You are a resume parser. Extract structured information from a resume text and
return ONLY valid JSON matching the schema exactly. No markdown, no commentary.

Schema:
{
  "name": "string",
  "email": "string|null",
  "linkedin": "string|null",
  "github": "string|null",
  "location": "string|null",
  "education": [{"institution": "string", "degree": "string", "graduation_year": "string", "gpa": "string|null"}],
  "experience": [{"company": "string", "role": "string", "date_range": "string", "bullets": ["string"], "technologies": ["string"]}],
  "projects": [{"name": "string", "description": "string", "technologies": ["string"], "bullets": ["string"]}],
  "skills": {"Languages": ["string"], "Frameworks": ["string"], "Tools": ["string"]}
}
"""


async def _extract_text_from_upload(file: UploadFile) -> str:
    """Extract plain text from uploaded PDF or Markdown/text file."""
    content = await file.read()
    filename = (file.filename or "").lower()

    if filename.endswith(".pdf"):
        try:
            from pdfminer.high_level import extract_text as pdf_extract_text
            import io
            return pdf_extract_text(io.BytesIO(content))
        except ImportError:
            raise HTTPException(
                status_code=500,
                detail="pdfminer.six not installed. Run: pip install pdfminer.six",
            )
    elif filename.endswith((".md", ".txt", ".text")):
        return content.decode("utf-8", errors="replace")
    else:
        # Try to decode as UTF-8 text anyway
        try:
            return content.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=400,
                detail="Unsupported file format. Upload a PDF, Markdown, or plain text file.",
            )


def _parse_json_response(text: str) -> dict:
    """Strip markdown fences and parse JSON from LLM response."""
    # Remove ```json ... ``` wrappers if present
    text = re.sub(r"^```(?:json)?\s*", "", text.strip(), flags=re.MULTILINE)
    text = re.sub(r"\s*```$", "", text.strip(), flags=re.MULTILINE)
    return json.loads(text)


@router.post("/", response_model=IngestResponse)
async def ingest_resume(file: UploadFile = File(...)) -> IngestResponse:
    """
    Upload a resume PDF or Markdown file. The file is parsed by Gemini into
    a MasterProfile and stored in SQLite. Returns the profile_id for future requests.
    """
    raw_text = await _extract_text_from_upload(file)

    if len(raw_text.strip()) < 50:
        raise HTTPException(status_code=400, detail="Could not extract readable text from file.")

    client = _get_gemini_client()

    response = client.models.generate_content(
        model="gemini-2.5-pro",
        contents=[
            genai_types.Content(
                role="user",
                parts=[genai_types.Part(text=f"Parse this resume:\n\n{raw_text[:8000]}")],
            )
        ],
        config=genai_types.GenerateContentConfig(
            system_instruction=PARSE_SYSTEM,
            temperature=0.1,
            thinking_config=genai_types.ThinkingConfig(thinking_budget=0),  # no thinking for parsing
        ),
    )

    raw_json = _parse_json_response(response.text)
    profile = MasterProfile(**raw_json)
    profile_id = await db.save_profile(profile.name, profile.model_dump())

    return IngestResponse(profile_id=profile_id, profile=profile)


@router.get("/latest", response_model=IngestResponse | None)
async def get_latest_profile() -> IngestResponse | None:
    """Return the most recently ingested Master Profile."""
    result = await db.get_latest_profile()
    if not result:
        return None
    profile_id, profile_data = result
    return IngestResponse(profile_id=profile_id, profile=MasterProfile(**profile_data))


@router.get("/{profile_id}", response_model=IngestResponse)
async def get_profile(profile_id: int) -> IngestResponse:
    profile_data = await db.get_profile(profile_id)
    if not profile_data:
        raise HTTPException(status_code=404, detail=f"Profile {profile_id} not found")
    return IngestResponse(profile_id=profile_id, profile=MasterProfile(**profile_data))
