// src/extractor.ts — NLP keyword extraction from job descriptions

import { TECH_SKILLS, SOFT_SKILLS, ACTION_VERBS, INDUSTRY_TERMS, TECH_BIGRAMS } from "./keywords";

export interface ExtractedKeywords {
  hardSkills: string[];
  softSkills: string[];
  actionVerbs: string[];
  industryTerms: string[];
  /** All scorable keywords (hard skills + soft skills + industry terms) */
  all: string[];
}

export class KeywordExtractor {
  extractFromJD(jdText: string): ExtractedKeywords {
    const text = jdText.toLowerCase();

    const hardSkills = new Set<string>();
    const softSkills = new Set<string>();
    const actionVerbs = new Set<string>();
    const industryTerms = new Set<string>();

    // 1. Detect multi-word bigrams first (they take precedence over single words)
    for (const bigram of TECH_BIGRAMS) {
      if (text.includes(bigram)) {
        if (TECH_SKILLS.has(bigram)) hardSkills.add(bigram);
        else if (SOFT_SKILLS.has(bigram)) softSkills.add(bigram);
        else if (INDUSTRY_TERMS.has(bigram)) industryTerms.add(bigram);
        else hardSkills.add(bigram); // unclassified bigrams assumed tech
      }
    }

    // 2. Single tech skills
    for (const skill of TECH_SKILLS) {
      if (!skill.includes(" ") && this.wordExists(text, skill)) {
        hardSkills.add(skill);
      }
    }

    // 3. Soft skills (single and multi-word)
    for (const skill of SOFT_SKILLS) {
      if (skill.includes(" ") ? text.includes(skill) : this.wordExists(text, skill)) {
        softSkills.add(skill);
      }
    }

    // 4. Action verbs — check base form and common conjugations
    for (const verb of ACTION_VERBS) {
      const base = verb.replace(/(ed|ing|s)$/, "");
      const variants = [verb, base, base + "s", base + "ing", base + "ed"];
      if (variants.some((v) => this.wordExists(text, v))) {
        actionVerbs.add(verb);
      }
    }

    // 5. Industry terms (skip anything already found)
    for (const term of INDUSTRY_TERMS) {
      if (hardSkills.has(term) || softSkills.has(term)) continue;
      if (term.includes(" ") ? text.includes(term) : this.wordExists(text, term)) {
        industryTerms.add(term);
      }
    }

    const hs = [...hardSkills];
    const ss = [...softSkills];
    const av = [...actionVerbs];
    const it = [...industryTerms];

    return {
      hardSkills: hs,
      softSkills: ss,
      actionVerbs: av,
      industryTerms: it,
      // Action verbs are shown in UI but excluded from ATS percentage (too generic)
      all: [...hs, ...ss, ...it],
    };
  }

  private wordExists(text: string, word: string): boolean {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(text);
  }
}
