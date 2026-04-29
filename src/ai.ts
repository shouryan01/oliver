// src/ai.ts — OpenAI integration for contextual bullet-point rewriting

export interface RewriteRequest {
  resumeText: string;
  jobDescription: string;
  missingKeywords: string[];
  selectedBullet?: string;
  targetKeyword?: string;
}

export interface RewriteResult {
  suggestions: string[];
}

export async function getAIRewrites(
  apiKey: string,
  req: RewriteRequest
): Promise<RewriteResult> {
  const { resumeText, jobDescription, missingKeywords, selectedBullet, targetKeyword } = req;

  const systemPrompt = `You are an expert ATS resume optimizer. Your job is to rewrite resume bullet points so they naturally incorporate keywords from a job description — without sounding forced or keyword-stuffed.

Rules:
- Preserve the original meaning and quantified achievements
- Start each bullet with a strong past-tense action verb
- Keep bullets to 1–2 lines
- Sound authentic, like a real person wrote it
- Do NOT add fake metrics — if you invent numbers, use [X]% as a placeholder
- Return ONLY the numbered list, no extra commentary`;

  const userPrompt = selectedBullet
    ? `Job Description:
${jobDescription.slice(0, 2000)}

Missing keywords to incorporate: ${(targetKeyword ? [targetKeyword, ...missingKeywords] : missingKeywords).slice(0, 8).join(", ")}

Original bullet to rewrite:
"${selectedBullet}"

Provide 3 alternative rewrites of this bullet that naturally incorporate the most important missing keywords. Return ONLY:
1. [rewrite]
2. [rewrite]
3. [rewrite]`
    : `Job Description:
${jobDescription.slice(0, 2000)}

Current Resume (excerpt):
${resumeText.slice(0, 2000)}

Top missing keywords: ${(targetKeyword ? [targetKeyword, ...missingKeywords] : missingKeywords).slice(0, 10).join(", ")}

Write 3 new achievement-oriented bullet points that could be added to this resume to cover the most critical missing keywords. Return ONLY:
1. [bullet]
2. [bullet]
3. [bullet]`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 600,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as any).error?.message ?? `HTTP ${response.status}`);
  }

  const data = await response.json();
  const content: string = data.choices[0].message.content ?? "";

  // Parse numbered list items
  const suggestions = content
    .split("\n")
    .filter((line) => /^\d+[\.\)]/.test(line.trim()))
    .map((line) => line.replace(/^\d+[\.\)]\s*/, "").trim())
    .filter(Boolean);

  return { suggestions };
}
