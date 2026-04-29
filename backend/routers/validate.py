"""
routers/validate.py — Secondary confidence validation pass.
"""
from __future__ import annotations
from fastapi import APIRouter
from ..models import ValidateRequest, TailoredResume, ConfidenceTier

router = APIRouter(prefix="/validate", tags=["validate"])


def _score_to_tier(score: int) -> ConfidenceTier:
    if score >= 90:
        return "direct"
    elif score >= 50:
        return "bent"
    return "invented"


def _cross_reference_bullet(bullet_text: str, master_bullets: list[str], master_skills: list[str]) -> int:
    """
    Simple heuristic cross-reference: check how many words in the bullet
    appear in the master profile content. Returns a raw overlap score.
    """
    bullet_words = set(w.lower().strip(".,;:()") for w in bullet_text.split() if len(w) > 3)
    master_corpus = set(
        w.lower().strip(".,;:()")
        for text in master_bullets + master_skills
        for w in text.split()
        if len(w) > 3
    )

    if not bullet_words:
        return 50

    overlap = len(bullet_words & master_corpus)
    ratio = overlap / len(bullet_words)

    # Map ratio to confidence score
    if ratio >= 0.7:
        return min(100, 90 + int(ratio * 10))
    elif ratio >= 0.4:
        return int(50 + ratio * 80)
    else:
        return max(0, int(ratio * 100))


@router.post("/", response_model=TailoredResume)
async def validate(req: ValidateRequest) -> TailoredResume:
    """
    Secondary validation pass. Re-evaluates each bullet's confidence_score
    by cross-referencing against the Master Profile. Updates tier and
    is_invented accordingly. Does NOT call Gemini — this is deterministic.
    """
    master = req.master
    tailored = req.tailored

    # Build master corpus from all bullets + skills
    master_bullets: list[str] = []
    for role in master.experience:
        master_bullets.extend(role.bullets)
        master_bullets.extend(role.technologies)
    for proj in master.projects:
        master_bullets.extend(proj.bullets)
        master_bullets.extend(proj.technologies)

    master_skills: list[str] = []
    for skill_list in master.skills.values():
        master_skills.extend(skill_list)

    # Re-evaluate all bullets
    for role in tailored.experience:
        for bullet in role.bullets:
            cross_score = _cross_reference_bullet(
                bullet.text, master_bullets, master_skills
            )
            # Blend original LLM score (60%) with cross-reference score (40%)
            blended = int(bullet.metadata.confidence_score * 0.6 + cross_score * 0.4)
            bullet.metadata.confidence_score = blended
            bullet.metadata.tier = _score_to_tier(blended)
            bullet.metadata.is_invented = blended < 50

            # Clear study_guide if score is now high enough
            if blended >= 70:
                bullet.metadata.study_guide = ""

    for proj in tailored.projects:
        for bullet in proj.bullets:
            cross_score = _cross_reference_bullet(
                bullet.text, master_bullets, master_skills
            )
            blended = int(bullet.metadata.confidence_score * 0.6 + cross_score * 0.4)
            bullet.metadata.confidence_score = blended
            bullet.metadata.tier = _score_to_tier(blended)
            bullet.metadata.is_invented = blended < 50
            if blended >= 70:
                bullet.metadata.study_guide = ""

    return tailored
