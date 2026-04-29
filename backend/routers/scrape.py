"""
routers/scrape.py — Scrape a job description URL into a structured ScrapedJD.
"""
from __future__ import annotations
import json
import re
from fastapi import APIRouter, HTTPException
import httpx
from bs4 import BeautifulSoup
from google import genai
from google.genai import types as genai_types

from ..models import ScrapeRequest, ScrapedJD

router = APIRouter(prefix="/scrape", tags=["scrape"])

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/122.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-US,en;q=0.9",
}

JD_EXTRACTION_SYSTEM = """\
You are a job description parser. Extract structured information from raw job
posting text and return ONLY valid JSON. No markdown, no commentary.

Schema:
{
  "company": "string|null",
  "title": "string|null",
  "hard_keywords": ["exact tech skills, tools, languages, frameworks, certifications"],
  "soft_priorities": ["culture/tone signals like 'fast-paced', 'ownership', 'collaborative'"]
}

For hard_keywords: extract only concrete technical skills (Python, Kubernetes, etc.)
For soft_priorities: extract only culture/tone signals, NOT hard skills
"""


def _get_gemini_client() -> genai.Client:
    import os
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set in environment")
    return genai.Client(api_key=key)


async def _fetch_with_httpx(url: str) -> str:
    """Fetch URL content using httpx with a browser-like User-Agent."""
    async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as client:
        try:
            response = await client.get(url, headers=HEADERS)
            response.raise_for_status()
            return response.text
        except httpx.HTTPStatusError as e:
            raise HTTPException(
                status_code=502,
                detail=f"Failed to fetch URL ({e.response.status_code}): {url}",
            )
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Network error fetching URL: {e}")


async def _try_firecrawl(url: str) -> str | None:
    """
    Attempt to fetch via Firecrawl API if FIRECRAWL_API_KEY is set.
    Returns None if Firecrawl is not configured.
    """
    import os
    api_key = os.getenv("FIRECRAWL_API_KEY")
    if not api_key:
        return None

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://api.firecrawl.dev/v1/scrape",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={"url": url, "formats": ["markdown"]},
            )
            if response.status_code == 200:
                data = response.json()
                return data.get("data", {}).get("markdown", "")
    except Exception:
        pass
    return None


def _extract_text_from_html(html: str) -> str:
    """Strip HTML and extract readable text, focusing on job-description-like content."""
    soup = BeautifulSoup(html, "html.parser")

    # Remove boilerplate elements
    for tag in soup(["script", "style", "nav", "header", "footer", "aside", "iframe"]):
        tag.decompose()

    # Try to find the main content area
    main = (
        soup.find("main")
        or soup.find(attrs={"role": "main"})
        or soup.find(id=re.compile(r"job|description|content", re.I))
        or soup.find(class_=re.compile(r"job|description|content|posting", re.I))
        or soup.body
    )

    text = (main or soup).get_text(separator="\n", strip=True)
    # Collapse excessive whitespace
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text[:6000]


def _parse_json_response(text: str) -> dict:
    text = re.sub(r"^```(?:json)?\s*", "", text.strip(), flags=re.MULTILINE)
    text = re.sub(r"\s*```$", "", text.strip(), flags=re.MULTILINE)
    return json.loads(text)


@router.post("/", response_model=ScrapedJD)
async def scrape_jd(req: ScrapeRequest) -> ScrapedJD:
    """
    Scrape a job description URL. Uses Firecrawl if configured, otherwise
    falls back to httpx + BeautifulSoup for text extraction. Gemini then
    extracts hard keywords and soft priorities.
    """
    url = req.url

    # 1. Try Firecrawl first (handles bot-detection)
    raw_text = await _try_firecrawl(url)

    # 2. Fallback: httpx + BS4
    if not raw_text:
        html = await _fetch_with_httpx(url)
        raw_text = _extract_text_from_html(html)

    if len(raw_text.strip()) < 100:
        raise HTTPException(status_code=422, detail="Could not extract meaningful text from the URL.")

    # 3. Gemini extraction pass
    client = _get_gemini_client()
    response = client.models.generate_content(
        model="gemini-2.5-pro",
        contents=[
            genai_types.Content(
                role="user",
                parts=[genai_types.Part(text=f"Extract job description data from:\n\n{raw_text}")],
            )
        ],
        config=genai_types.GenerateContentConfig(
            system_instruction=JD_EXTRACTION_SYSTEM,
            temperature=0.1,
            thinking_config=genai_types.ThinkingConfig(thinking_budget=0),
        ),
    )

    extracted = _parse_json_response(response.text)

    return ScrapedJD(
        url=url,
        company=extracted.get("company"),
        title=extracted.get("title"),
        hard_keywords=extracted.get("hard_keywords", []),
        soft_priorities=extracted.get("soft_priorities", []),
        raw_text=raw_text,
    )
