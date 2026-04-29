// src/scorer.ts — ATS scoring: checks how many JD keywords appear in the resume

import type { ExtractedKeywords } from "./extractor";

export interface CategoryBreakdown {
  matched: string[];
  missing: string[];
}

export interface ScoreResult {
  score: number;
  matched: string[];
  missing: string[];
  breakdown: {
    hardSkills: CategoryBreakdown;
    softSkills: CategoryBreakdown;
    industryTerms: CategoryBreakdown;
  };
}

export class ATSScorer {
  score(keywords: ExtractedKeywords, resumeText: string): ScoreResult {
    const matched: string[] = [];
    const missing: string[] = [];
    const breakdown = {
      hardSkills: { matched: [] as string[], missing: [] as string[] },
      softSkills: { matched: [] as string[], missing: [] as string[] },
      industryTerms: { matched: [] as string[], missing: [] as string[] },
    };

    const check = (keyword: string): boolean => {
      if (keyword.includes(" ")) return resumeText.toLowerCase().includes(keyword);
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`\\b${escaped}\\b`, "i").test(resumeText);
    };

    const process = (list: string[], category: CategoryBreakdown) => {
      for (const kw of list) {
        if (check(kw)) {
          matched.push(kw);
          category.matched.push(kw);
        } else {
          missing.push(kw);
          category.missing.push(kw);
        }
      }
    };

    process(keywords.hardSkills, breakdown.hardSkills);
    process(keywords.softSkills, breakdown.softSkills);
    process(keywords.industryTerms, breakdown.industryTerms);

    const total = matched.length + missing.length;
    const score = total === 0 ? 0 : Math.round((matched.length / total) * 100);

    return { score, matched, missing, breakdown };
  }
}
