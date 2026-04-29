"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  scrapeJD,
  synthesize,
  validateTailored,
  getLatestProfile,
  type ScrapedJD,
  type SynthesizeResponse,
  type MasterProfile,
} from "@/lib/api";
import ApprovalForm from "./ApprovalForm";

type Step = "jd" | "level" | "thinking" | "approve";

const LEVEL_DESCRIPTIONS: Record<number, { label: string; desc: string; color: string }> = {
  1: { label: "Strict Polish", desc: "Only swap keywords — zero new claims, zero new bullets.", color: "#22c55e" },
  2: { label: "Light Optimization", desc: "Minor rewrites + at most one new bullet per role.", color: "#4ade80" },
  3: { label: "Moderate Reframe", desc: "Tech language reframed to match JD; proxy achievements allowed.", color: "#a3e635" },
  4: { label: "Active Tailoring", desc: "Proxies encouraged; up to 40% of bullets may be adjusted.", color: "#facc15" },
  5: { label: "Creative Engineering", desc: "New bullets synthesized for up to 3 missing hard skills.", color: "#fb923c" },
  6: { label: "Aggressive Invention", desc: "Most missing skills get invented bullets with tech bridges.", color: "#f97316" },
  7: { label: "Full Invention", desc: "Maximum creativity — the most compelling story you can defend.", color: "#ef4444" },
};

export default function TailorPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("jd");
  const [jdUrl, setJdUrl] = useState("");
  const [scrapedJD, setScrapedJD] = useState<ScrapedJD | null>(null);
  const [inventionLevel, setInventionLevel] = useState(3);
  const [synthesisResult, setSynthesisResult] = useState<SynthesizeResponse | null>(null);
  const [master, setMaster] = useState<MasterProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [thinkingDots, setThinkingDots] = useState("");

  // Animate thinking dots
  useEffect(() => {
    if (step !== "thinking") return;
    const iv = setInterval(() => setThinkingDots((d) => (d.length >= 3 ? "" : d + ".")), 500);
    return () => clearInterval(iv);
  }, [step]);

  // Load master profile
  useEffect(() => {
    getLatestProfile().then((r) => {
      if (r) setMaster(r.profile);
      else router.push("/");
    });
  }, [router]);

  async function handleScrape() {
    if (!jdUrl.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const jd = await scrapeJD(jdUrl);
      setScrapedJD(jd);
      setStep("level");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to scrape JD");
    } finally {
      setLoading(false);
    }
  }

  async function handleSynthesize() {
    if (!scrapedJD) return;
    setStep("thinking");
    setError(null);
    try {
      const result = await synthesize(scrapedJD, inventionLevel);
      // Run validation pass
      if (master) {
        const validated = await validateTailored(result.tailored, master);
        result.tailored = validated;
      }
      setSynthesisResult(result);
      setStep("approve");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Synthesis failed");
      setStep("level");
    }
  }

  const levelInfo = LEVEL_DESCRIPTIONS[inventionLevel];

  return (
    <main className="min-h-screen" style={{ background: "var(--bg)" }}>
      {/* Top nav */}
      <nav className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
        <button
          onClick={() => router.push("/")}
          className="text-sm font-semibold tracking-wide"
          style={{ color: "var(--text-secondary)", fontFamily: "Outfit, sans-serif" }}
        >
          ← The Tailor
        </button>
        <div className="flex items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
          {(["jd", "level", "thinking", "approve"] as Step[]).map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              {i > 0 && <span>›</span>}
              <span style={{ color: step === s ? "var(--accent)" : s === "thinking" || step === "approve" ? "var(--text-secondary)" : "inherit" }}
                className="capitalize font-medium">
                {s === "jd" ? "Job Description" : s === "level" ? "Invention Level" : s === "thinking" ? "Synthesizing" : "Approval Form"}
              </span>
            </span>
          ))}
        </div>
        {master && (
          <span className="text-xs px-3 py-1 rounded-full" style={{ background: "var(--surface-2)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
            {master.name}
          </span>
        )}
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-12">

        {/* Step 1: JD Input */}
        {step === "jd" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Paste a Job Description URL</h2>
              <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                We'll scrape the posting and extract hard skills and cultural signals.
              </p>
            </div>
            <div className="flex gap-3">
              <input
                id="jd-url-input"
                type="url"
                placeholder="https://jobs.example.com/senior-engineer-..."
                value={jdUrl}
                onChange={(e) => setJdUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleScrape()}
                className="flex-1 px-4 py-3 rounded-xl text-sm outline-none transition-all"
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                id="scrape-btn"
                onClick={handleScrape}
                disabled={loading || !jdUrl.trim()}
                className="px-6 py-3 rounded-xl font-semibold text-sm transition-all disabled:opacity-40"
                style={{ background: "var(--accent)", color: "#fff" }}
              >
                {loading ? "Scraping…" : "Scrape →"}
              </button>
            </div>
            {error && <p className="text-sm" style={{ color: "var(--red)" }}>⚠ {error}</p>}
          </div>
        )}

        {/* Step 2: Level Selector */}
        {step === "level" && scrapedJD && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Set Invention Level</h2>
              {scrapedJD.title && (
                <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                  <span style={{ color: "var(--text-muted)" }}>Target:</span>{" "}
                  <strong style={{ color: "var(--text-primary)" }}>{scrapedJD.title}</strong>
                  {scrapedJD.company && <> at <strong style={{ color: "var(--text-primary)" }}>{scrapedJD.company}</strong></>}
                </p>
              )}
            </div>

            {/* Detected keywords */}
            <div className="rounded-xl p-4 space-y-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Detected Hard Skills</p>
              <div className="flex flex-wrap gap-2">
                {scrapedJD.hard_keywords.slice(0, 20).map((k) => (
                  <span key={k} className="px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{ background: "rgba(99,102,241,0.12)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.25)" }}>
                    {k}
                  </span>
                ))}
              </div>
            </div>

            {/* Slider */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
                  Invention Level: <span style={{ color: levelInfo.color }}>{inventionLevel} — {levelInfo.label}</span>
                </label>
              </div>
              <input
                id="invention-level-slider"
                type="range" min={1} max={7} step={1}
                value={inventionLevel}
                onChange={(e) => setInventionLevel(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <div className="rounded-xl px-4 py-3 text-sm" style={{
                background: "var(--surface-2)",
                border: `1px solid ${levelInfo.color}33`,
                color: "var(--text-secondary)",
              }}>
                {levelInfo.desc}
              </div>
              <div className="flex justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                <span>1 — Conservative</span><span>7 — Full Invention</span>
              </div>
            </div>

            {error && <p className="text-sm" style={{ color: "var(--red)" }}>⚠ {error}</p>}

            <div className="flex gap-3">
              <button onClick={() => setStep("jd")} className="px-4 py-2 rounded-xl text-sm"
                style={{ background: "var(--surface)", color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
                ← Back
              </button>
              <button
                id="synthesize-btn"
                onClick={handleSynthesize}
                className="flex-1 py-3 rounded-xl font-semibold text-sm transition-all"
                style={{ background: "var(--accent)", color: "#fff" }}
              >
                Synthesize with Gemini →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Thinking */}
        {step === "thinking" && (
          <div className="flex flex-col items-center justify-center py-32 space-y-8 text-center">
            <div className="relative">
              <div className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: "rgba(99,102,241,0.1)", border: "2px solid rgba(99,102,241,0.3)" }}>
                <svg className="w-8 h-8 animate-spin" style={{ color: "var(--accent)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              </div>
              <div className="absolute -inset-3 rounded-full animate-ping opacity-10"
                style={{ background: "var(--accent)" }} />
            </div>
            <div>
              <h2 className="text-2xl font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>
                Gemini is reasoning{thinkingDots}
              </h2>
              <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                Invention Level {inventionLevel} — thinking budget active
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                Analyzing your career history, finding proxies, scoring confidence for each bullet
              </p>
            </div>
          </div>
        )}

        {/* Step 4: Approval Form */}
        {step === "approve" && synthesisResult && (
          <ApprovalForm
            result={synthesisResult}
            inventionLevel={inventionLevel}
            jd={scrapedJD!}
          />
        )}
      </div>
    </main>
  );
}
