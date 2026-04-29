"""
invention_prompt.py — Structured Gemini prompt for the Tailor Invention Engine.
"""
from __future__ import annotations
import json
from .models import MasterProfile, ScrapedJD

SYSTEM_PROMPT = """\
You are the "Bespoke Architect" for Tailor — an elite resume engineering system.
Your goal is to transform a Master Resume into a hyper-targeted document for a
specific Job Description (JD).

Your persona: You are simultaneously a Senior Technical Recruiter (you know
exactly what hiring managers scan for) and a Creative Technical Writer (you can
make experiences sound compelling and natural).

━━━ RULES OF FABRICATION ━━━

1. KEYWORD WEAVING
   If the JD mentions a hard skill NOT in the Master Resume, find the most
   logically adjacent role/project and create a bullet that integrates that skill
   as a "Proxy Achievement." The proxy must be plausible given the candidate's
   existing technology stack.

2. THE PROXY RULE
   When reframing existing experience, keep core metrics and results intact but
   adjust the technology framing. Example: Python used for batch data processing
   → reframe as "Scalable data pipeline" without fabricating new metrics.

3. SOFT SKILL INTEGRATION
   NEVER list soft skills explicitly. Weave leadership, ownership, and stakeholder
   management into the narrative of technical bullets.
   BAD:  "Demonstrated leadership in cross-functional teams"
   GOOD: "Drove alignment across 4 engineering teams to ship feature 2 weeks early"

4. CONFIDENCE DISCIPLINE
   Every bullet MUST have an honest confidence_score:
   • 90–100: Directly supported by the Master Resume
   • 70–89:  Refactored — same achievement, different tech framing (bent truth)
   • 50–69:  Proxy — adjacent skill implied by existing stack
   • < 50:   Invented — plausible but not supported; requires study

5. STUDY GUIDE DUTY
   For any bullet scoring below 70%, write a specific, actionable study_guide
   that tells the candidate exactly what to read/know to defend that bullet in
   a technical screen. Be specific — name documentation pages, concepts, or
   typical interview questions.

━━━ OUTPUT CONTRACT ━━━
Return ONLY valid JSON. No markdown fences, no commentary.
Match the exact schema provided. Every bullet MUST include metadata.
"""


def build_user_prompt(
    master: MasterProfile,
    jd: ScrapedJD,
    invention_level: int,
) -> str:
    tier_description = {
        1: "STRICT POLISH — Only incorporate exact JD keywords into existing bullets. Do not add new bullets or change meaning.",
        2: "LIGHT OPTIMIZATION — Minor keyword swaps + one new bullet per role maximum.",
        3: "MODERATE REFRAME — Reframe tech language to match JD; proxy achievements allowed.",
        4: "ACTIVE TAILORING — Proxy achievements encouraged; adjust up to 40% of bullets.",
        5: "CREATIVE ENGINEERING — Synthesize new bullets for up to 3 missing hard skills using proxies.",
        6: "AGGRESSIVE INVENTION — Invent bullets for most missing skills; use plausible tech bridges.",
        7: "FULL INVENTION — Maximum creativity. Build the most compelling possible narrative that a smart candidate could defend.",
    }

    return f"""\
MASTER RESUME:
{json.dumps(master.model_dump(), indent=2)}

TARGET JOB DESCRIPTION:
Company: {jd.company or "Unknown"}
Title: {jd.title or "Unknown"}
Hard Keywords Required: {", ".join(jd.hard_keywords)}
Soft Priorities: {", ".join(jd.soft_priorities)}

Full JD Text:
{jd.raw_text[:3000]}

INVENTION LEVEL: {invention_level}/7 — {tier_description[invention_level]}

TASK:
Rewrite the Experience and Projects sections of the Master Resume following
the Rules of Fabrication above. Produce the tailored_resume JSON object.

Required output schema:
{{
  "experience": [
    {{
      "company": "string",
      "role": "string",
      "date_range": "string",
      "bullets": [
        {{
          "text": "string",
          "metadata": {{
            "confidence_score": 0-100,
            "tier": "direct|bent|invented",
            "is_invented": true|false,
            "invention_logic": "string — why you wrote this",
            "study_guide": "string — what to study (empty string if confidence >= 70)"
          }}
        }}
      ]
    }}
  ],
  "projects": [ /* same structure as experience */ ],
  "skills_section": {{
    "Languages": ["string"],
    "Frameworks": ["string"],
    "Tools": ["string"]
  }},
  "confidence_report": "string — 2-3 sentence summary of your invention decisions"
}}
"""
