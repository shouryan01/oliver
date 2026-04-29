"use client";

import { useState, type ComponentType } from "react";
import { type SynthesizeResponse, type ScrapedJD, type TailoredBullet, type ConfidenceTier, type TailoredResume } from "@/lib/api";
import dynamic from "next/dynamic";

interface PDFButtonProps { tailored: TailoredResume; candidateName?: string; }

const PDFDownloadButton = dynamic(
  () => import("./PDFPreview") as Promise<{ default: ComponentType<PDFButtonProps> }>,
  { ssr: false }
);

interface Props {
  result: SynthesizeResponse;
  inventionLevel: number;
  jd: ScrapedJD;
}

const TIER_STYLES: Record<ConfidenceTier, { border: string; bg: string; badge: string; label: string; dot: string }> = {
  direct:   { border: "rgba(34,197,94,0.35)",   bg: "rgba(34,197,94,0.04)",   badge: "rgba(34,197,94,0.15)",   label: "Direct",   dot: "#22c55e" },
  bent:     { border: "rgba(245,158,11,0.35)",   bg: "rgba(245,158,11,0.04)",  badge: "rgba(245,158,11,0.15)",  label: "Bent",     dot: "#f59e0b" },
  invented: { border: "rgba(239,68,68,0.40)",    bg: "rgba(239,68,68,0.05)",   badge: "rgba(239,68,68,0.15)",   label: "Invented", dot: "#ef4444" },
};

function BulletCard({ bullet, index, onChange }: {
  bullet: TailoredBullet;
  index: number;
  onChange: (text: string) => void;
}) {
  const [showStudy, setShowStudy] = useState(false);
  const styles = TIER_STYLES[bullet.metadata.tier];

  return (
    <div className="rounded-xl p-4 space-y-2 transition-all"
      style={{ border: `1px solid ${styles.border}`, background: styles.bg }}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: styles.dot }} />
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: styles.badge, color: styles.dot }}>
            {styles.label}
          </span>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            {bullet.metadata.confidence_score}% confidence
          </span>
        </div>
        {bullet.metadata.study_guide && (
          <button
            onClick={() => setShowStudy(!showStudy)}
            className="text-xs px-2 py-1 rounded-lg flex-shrink-0 transition-all"
            style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.25)" }}
          >
            📚 Study Guide
          </button>
        )}
      </div>

      {/* Editable bullet */}
      <textarea
        id={`bullet-${index}`}
        value={bullet.text}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="w-full bg-transparent text-sm resize-none outline-none leading-relaxed"
        style={{ color: "var(--text-primary)", fontFamily: "inherit" }}
      />

      {/* Invention logic */}
      {bullet.metadata.invention_logic && (
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          <span style={{ color: "var(--text-secondary)" }}>Logic:</span> {bullet.metadata.invention_logic}
        </p>
      )}

      {/* Study guide drawer */}
      {showStudy && bullet.metadata.study_guide && (
        <div className="mt-2 p-3 rounded-lg text-xs leading-relaxed"
          style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", color: "#fcd34d" }}>
          <strong className="block mb-1">📚 What to study:</strong>
          {bullet.metadata.study_guide}
        </div>
      )}
    </div>
  );
}

export default function ApprovalForm({ result, inventionLevel, jd }: Props) {
  const [tailored, setTailored] = useState(result.tailored);

  const updateBullet = (roleIdx: number, bulletIdx: number, text: string, section: "experience" | "projects") => {
    setTailored((prev) => {
      const copy = JSON.parse(JSON.stringify(prev));
      copy[section][roleIdx].bullets[bulletIdx].text = text;
      return copy;
    });
  };

  // Count by tier
  const allBullets = [
    ...tailored.experience.flatMap((r) => r.bullets),
    ...tailored.projects.flatMap((r) => r.bullets),
  ];
  const counts = allBullets.reduce(
    (acc, b) => { acc[b.metadata.tier] = (acc[b.metadata.tier] ?? 0) + 1; return acc; },
    {} as Record<ConfidenceTier, number>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-3xl font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Approval Form</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Session #{result.session_id} · Level {inventionLevel} ·{" "}
            {jd.title && <span>{jd.title} {jd.company && `at ${jd.company}`}</span>}
          </p>
        </div>
        <PDFDownloadButton tailored={tailored} />
      </div>

      {/* Confidence summary */}
      <div className="grid grid-cols-3 gap-3">
        {(["direct", "bent", "invented"] as ConfidenceTier[]).map((tier) => {
          const s = TIER_STYLES[tier];
          return (
            <div key={tier} className="rounded-xl p-4 text-center" style={{ background: "var(--surface)", border: `1px solid ${s.border}` }}>
              <div className="text-2xl font-bold" style={{ color: s.dot }}>{counts[tier] ?? 0}</div>
              <div className="text-xs mt-1 font-semibold" style={{ color: s.dot }}>{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Confidence report */}
      {tailored.confidence_report && (
        <div className="rounded-xl p-4 text-sm" style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}>
          <span className="font-semibold" style={{ color: "var(--text-primary)" }}>AI Report: </span>
          {tailored.confidence_report}
        </div>
      )}

      {/* Experience */}
      {tailored.experience.length > 0 && (
        <section className="space-y-6">
          <h3 className="text-lg font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Experience</h3>
          {tailored.experience.map((role, ri) => (
            <div key={ri} className="space-y-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{role.role}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{role.company} · {role.date_range}</p>
                </div>
              </div>
              <div className="space-y-2 pl-0">
                {role.bullets.map((bullet, bi) => (
                  <BulletCard
                    key={bi}
                    bullet={bullet}
                    index={ri * 100 + bi}
                    onChange={(text) => updateBullet(ri, bi, text, "experience")}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Projects */}
      {tailored.projects.length > 0 && (
        <section className="space-y-6">
          <h3 className="text-lg font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Projects</h3>
          {tailored.projects.map((proj, ri) => (
            <div key={ri} className="space-y-3">
              <div>
                <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{proj.role || proj.company}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{proj.date_range}</p>
              </div>
              <div className="space-y-2">
                {proj.bullets.map((bullet, bi) => (
                  <BulletCard
                    key={bi}
                    bullet={bullet}
                    index={ri * 100 + bi + 1000}
                    onChange={(text) => updateBullet(ri, bi, text, "projects")}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      {Object.keys(tailored.skills_section).length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>Skills</h3>
          <div className="rounded-xl p-4 space-y-2" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
            {Object.entries(tailored.skills_section).map(([cat, skills]) => (
              <div key={cat} className="flex gap-3 text-sm">
                <span className="font-semibold w-24 flex-shrink-0" style={{ color: "var(--text-secondary)" }}>{cat}:</span>
                <span style={{ color: "var(--text-primary)" }}>{skills.join(" · ")}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
