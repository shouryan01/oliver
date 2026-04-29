"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { ingestResume } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);

  const onDrop = useCallback(async (accepted: File[]) => {
    if (!accepted[0]) return;
    setUploading(true);
    setError(null);
    try {
      const result = await ingestResume(accepted[0]);
      setProfileName(result.profile.name);
      setTimeout(() => router.push("/tailor"), 1200);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }, [router]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"], "text/markdown": [".md"], "text/plain": [".txt"] },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4" style={{ background: "var(--bg)" }}>
      {/* Grid background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute inset-0" style={{
          backgroundImage: "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99,102,241,0.18) 0%, transparent 70%)",
        }} />
        <div className="absolute inset-0" style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }} />
      </div>

      <div className="relative z-10 max-w-2xl w-full text-center space-y-8">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium"
          style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)", color: "#a5b4fc" }}>
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
          Powered by Gemini 2.5 Pro · Thinking Mode
        </div>

        {/* Headline */}
        <h1 className="text-5xl font-extrabold tracking-tight leading-tight" style={{ fontFamily: "Outfit, sans-serif" }}>
          <span style={{ color: "var(--text-primary)" }}>The</span>{" "}
          <span style={{ background: "linear-gradient(135deg, #818cf8, #6366f1, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Tailor
          </span>
        </h1>
        <p className="text-lg" style={{ color: "var(--text-secondary)" }}>
          Not just a keyword optimizer — an AI that <em>reasons</em> through your career gaps
          and engineers targeted bullet points with full confidence scoring.
        </p>

        {/* Upload zone */}
        <div
          {...getRootProps()}
          id="resume-dropzone"
          className="relative mt-6 rounded-2xl p-10 cursor-pointer transition-all duration-200"
          style={{
            border: `2px dashed ${isDragActive ? "rgba(99,102,241,0.7)" : "rgba(255,255,255,0.1)"}`,
            background: isDragActive ? "rgba(99,102,241,0.07)" : "rgba(255,255,255,0.02)",
            boxShadow: isDragActive ? "0 0 40px rgba(99,102,241,0.15)" : "none",
          }}
        >
          <input {...getInputProps()} id="resume-file-input" />
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <svg className="w-10 h-10 animate-spin" style={{ color: "var(--accent)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>Parsing your resume with Gemini…</p>
            </div>
          ) : profileName ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "var(--green-dim)" }}>
                <svg className="w-5 h-5" style={{ color: "var(--green)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-semibold" style={{ color: "var(--green)" }}>Parsed: {profileName}</p>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>Redirecting to tailor…</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "rgba(99,102,241,0.1)" }}>
                <svg className="w-6 h-6" style={{ color: "#818cf8" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <div>
                <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                  Drop your resume here
                </p>
                <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                  PDF, Markdown, or plain text · max 10 MB
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full text-sm font-medium mt-1" style={{
                background: "rgba(99,102,241,0.15)",
                border: "1px solid rgba(99,102,241,0.3)",
                color: "#a5b4fc",
              }}>
                or click to browse
              </span>
            </div>
          )}
        </div>

        {error && (
          <p className="text-sm px-4 py-3 rounded-xl" style={{ background: "var(--red-dim)", color: "var(--red)", border: "1px solid rgba(239,68,68,0.2)" }}>
            ⚠ {error}
          </p>
        )}

        {/* Feature grid */}
        <div className="grid grid-cols-3 gap-3 text-left text-sm mt-4">
          {[
            { icon: "🧠", title: "Invention Engine", desc: "7-level spectrum from polish to full synthesis" },
            { icon: "📊", title: "Confidence Scores", desc: "Know exactly what the AI invented vs. what's real" },
            { icon: "📄", title: "Deedy PDF Export", desc: "Pixel-perfect single-column layout, every time" },
          ].map((f) => (
            <div key={f.title} className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
              <div className="text-xl mb-2">{f.icon}</div>
              <div className="font-semibold text-xs mb-1" style={{ color: "var(--text-primary)" }}>{f.title}</div>
              <div style={{ color: "var(--text-muted)" }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
