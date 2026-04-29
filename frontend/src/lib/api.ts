// lib/api.ts — typed client for The Tailor FastAPI backend

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export interface MasterProfile {
  name: string;
  email?: string;
  linkedin?: string;
  github?: string;
  location?: string;
  education: { institution: string; degree: string; graduation_year: string; gpa?: string }[];
  experience: { company: string; role: string; date_range: string; bullets: string[]; technologies: string[] }[];
  projects: { name: string; description: string; technologies: string[]; bullets: string[] }[];
  skills: Record<string, string[]>;
}

export interface IngestResponse {
  profile_id: number;
  profile: MasterProfile;
}

export interface ScrapedJD {
  url: string;
  company?: string;
  title?: string;
  hard_keywords: string[];
  soft_priorities: string[];
  raw_text: string;
}

export type ConfidenceTier = "direct" | "bent" | "invented";

export interface BulletMetadata {
  confidence_score: number;
  tier: ConfidenceTier;
  is_invented: boolean;
  invention_logic: string;
  study_guide: string;
}

export interface TailoredBullet {
  text: string;
  metadata: BulletMetadata;
}

export interface TailoredRole {
  company: string;
  role: string;
  date_range: string;
  bullets: TailoredBullet[];
}

export interface TailoredResume {
  experience: TailoredRole[];
  projects: TailoredRole[];
  skills_section: Record<string, string[]>;
  confidence_report: string;
}

export interface SynthesizeResponse {
  session_id: number;
  tailored: TailoredResume;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function ingestResume(file: File): Promise<IngestResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}/ingest/`, { method: "POST", body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export async function getLatestProfile(): Promise<IngestResponse | null> {
  const res = await fetch(`${BASE}/ingest/latest`);
  if (res.status === 404 || res.status === 200) {
    return res.json().then((d) => d ?? null);
  }
  return null;
}

export async function scrapeJD(url: string): Promise<ScrapedJD> {
  return apiFetch<ScrapedJD>("/scrape/", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export async function synthesize(
  jd: ScrapedJD,
  invention_level: number
): Promise<SynthesizeResponse> {
  return apiFetch<SynthesizeResponse>("/synthesize/", {
    method: "POST",
    body: JSON.stringify({ jd, invention_level }),
  });
}

export async function validateTailored(
  tailored: TailoredResume,
  master: MasterProfile
): Promise<TailoredResume> {
  return apiFetch<TailoredResume>("/validate/", {
    method: "POST",
    body: JSON.stringify({ tailored, master }),
  });
}

export async function listSessions(): Promise<object[]> {
  return apiFetch<object[]>("/sessions");
}
