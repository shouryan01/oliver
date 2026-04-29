"""
models.py — Pydantic v2 schemas for The Tailor.
"""
from __future__ import annotations
from typing import Literal
from pydantic import BaseModel, Field


# ── Master Profile (parsed from uploaded resume) ─────────────────────────────

class MasterRole(BaseModel):
    company: str
    role: str
    date_range: str
    bullets: list[str]
    technologies: list[str] = Field(default_factory=list)


class MasterProject(BaseModel):
    name: str
    description: str
    technologies: list[str] = Field(default_factory=list)
    bullets: list[str] = Field(default_factory=list)


class MasterEducation(BaseModel):
    institution: str
    degree: str
    graduation_year: str
    gpa: str | None = None


class MasterProfile(BaseModel):
    name: str
    email: str | None = None
    linkedin: str | None = None
    github: str | None = None
    location: str | None = None
    education: list[MasterEducation] = Field(default_factory=list)
    experience: list[MasterRole] = Field(default_factory=list)
    projects: list[MasterProject] = Field(default_factory=list)
    skills: dict[str, list[str]] = Field(
        default_factory=dict,
        description="e.g. {'Languages': ['Python', 'Go'], 'Frameworks': ['FastAPI']}",
    )


# ── Scraped Job Description ───────────────────────────────────────────────────

class ScrapedJD(BaseModel):
    url: str
    company: str | None = None
    title: str | None = None
    hard_keywords: list[str] = Field(default_factory=list, description="Explicit tech skills mentioned")
    soft_priorities: list[str] = Field(default_factory=list, description="Tone/culture signals")
    raw_text: str = ""


# ── Tailored Resume (Invention Engine output) ─────────────────────────────────

ConfidenceTier = Literal["direct", "bent", "invented"]


class BulletMetadata(BaseModel):
    confidence_score: int = Field(ge=0, le=100)
    tier: ConfidenceTier
    is_invented: bool
    invention_logic: str
    study_guide: str


class TailoredBullet(BaseModel):
    text: str
    metadata: BulletMetadata


class TailoredRole(BaseModel):
    company: str
    role: str
    date_range: str
    bullets: list[TailoredBullet]


class TailoredResume(BaseModel):
    experience: list[TailoredRole]
    projects: list[TailoredRole] = Field(default_factory=list)
    skills_section: dict[str, list[str]] = Field(
        default_factory=dict,
        description="Hard keywords only, organized by category",
    )
    confidence_report: str = Field(description="Human-readable summary of invention decisions")


# ── API request/response wrappers ─────────────────────────────────────────────

class IngestResponse(BaseModel):
    profile_id: int
    profile: MasterProfile


class ScrapeRequest(BaseModel):
    url: str


class SynthesizeRequest(BaseModel):
    jd: ScrapedJD
    invention_level: int = Field(ge=1, le=7, default=3)


class SynthesizeResponse(BaseModel):
    session_id: int
    tailored: TailoredResume


class ValidateRequest(BaseModel):
    tailored: TailoredResume
    master: MasterProfile
