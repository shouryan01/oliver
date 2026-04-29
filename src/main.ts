// src/main.ts — Oliver UI controller

import { KeywordExtractor, type ExtractedKeywords } from "./extractor";
import { ATSScorer, type ScoreResult } from "./scorer";
import { getAIRewrites } from "./ai";

class OliverApp {
  private extractor = new KeywordExtractor();
  private scorer = new ATSScorer();
  private extractedKeywords: ExtractedKeywords | null = null;
  private apiKey = localStorage.getItem("oliver_api_key") ?? "";
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private targetKeyword = "";

  init() {
    this.bindEvents();
    this.updateAPIHint();
  }

  // ── Event Binding ──────────────────────────────────────────────────────────

  private bindEvents() {
    const $ = (id: string) => document.getElementById(id)!;

    $("analyzeBtn").addEventListener("click", () => this.analyzeJD());
    $("clearJdBtn").addEventListener("click", () => this.clearJD());
    $("clearResumeBtn").addEventListener("click", () => this.clearResume());

    $("resumeEditor").addEventListener("input", () => this.debouncedScore());
    $("resumeEditor").addEventListener("paste", (e) => this.handlePaste(e as ClipboardEvent));

    $("loadResumeBtn").addEventListener("click", () => $("fileInput").click());
    $("fileInput").addEventListener("change", (e) => this.loadFile(e as Event));

    $("exportBtn").addEventListener("click", () => this.exportPDF());

    $("settingsBtn").addEventListener("click", () => this.openSettings());
    $("closeSettingsBtn").addEventListener("click", () => this.closeSettings());
    $("saveSettingsBtn").addEventListener("click", () => this.saveSettings());
    $("settingsModal").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.closeSettings();
    });

    document.querySelectorAll("[data-cmd]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.execCommand((btn as HTMLElement).dataset.cmd!);
        $("resumeEditor").focus();
      });
    });

    document.querySelectorAll(".tab-btn").forEach((tab) => {
      tab.addEventListener("click", () =>
        this.switchTab((tab as HTMLElement).dataset.tab!)
      );
    });

    $("suggestBtn").addEventListener("click", () => this.getAISuggestions());
  }

  // ── JD Analysis ───────────────────────────────────────────────────────────

  private async analyzeJD() {
    const jdInput = document.getElementById("jdInput") as HTMLTextAreaElement;
    const jdText = jdInput.value.trim();
    if (!jdText) {
      jdInput.focus();
      return;
    }

    const btn = document.getElementById("analyzeBtn")!;
    btn.textContent = "Analyzing…";
    btn.setAttribute("disabled", "");

    await new Promise((r) => setTimeout(r, 200));

    this.extractedKeywords = this.extractor.extractFromJD(jdText);
    this.renderKeywordPills(this.extractedKeywords);
    this.updateScore();

    btn.textContent = "✓ Re-Analyze";
    btn.removeAttribute("disabled");
  }

  // ── Keyword Pills ─────────────────────────────────────────────────────────

  private renderKeywordPills(kw: ExtractedKeywords) {
    document.getElementById("keywordResults")!.style.display = "block";

    const render = (
      containerId: string,
      countId: string,
      keywords: string[],
      cls: string
    ) => {
      const container = document.getElementById(containerId)!;
      const counter = document.getElementById(countId)!;
      container.innerHTML = "";
      counter.textContent = String(keywords.length);
      keywords.forEach((k) => {
        const pill = document.createElement("span");
        pill.className = `pill ${cls}`;
        pill.textContent = k;
        pill.title = "Click to copy";
        pill.addEventListener("click", () => this.copyText(k, pill));
        container.appendChild(pill);
      });
    };

    render("pillsHard", "countHard", kw.hardSkills, "pill-tech");
    render("pillsSoft", "countSoft", kw.softSkills, "pill-soft");
    render("pillsVerb", "countVerb", kw.actionVerbs, "pill-verb");
    render("pillsIndustry", "countIndustry", kw.industryTerms, "pill-industry");
  }

  // ── ATS Scoring ───────────────────────────────────────────────────────────

  private debouncedScore() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.updateScore(), 400);
  }

  private updateScore() {
    if (!this.extractedKeywords) return;
    const resumeText = (document.getElementById("resumeEditor") as HTMLElement)
      .innerText;
    const result = this.scorer.score(this.extractedKeywords, resumeText);
    this.renderScore(result);
    this.renderBreakdown(result);
  }

  private renderScore(result: ScoreResult) {
    // Reveal panels
    document.getElementById("scorePlaceholder")!.style.display = "none";
    document.getElementById("scoreContent")!.style.display = "flex";
    document.getElementById("atsBreakdown")!.style.display = "block";

    const scoreEl = document.getElementById("scoreNumber")!;
    const ringFill = document.getElementById("ringFill") as unknown as SVGCircleElement;
    const gradeEl = document.getElementById("scoreGrade")!;
    const statsEl = document.getElementById("matchStats")!;

    // Animate counter
    const from = parseInt(scoreEl.textContent || "0");
    const to = result.score;
    const diff = to - from;
    const steps = 24;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      scoreEl.textContent = String(Math.round(from + (diff * step) / steps));
      if (step >= steps) clearInterval(interval);
    }, 16);

    // Animate ring (circumference of r=50 circle ≈ 314.16)
    const circumference = 314.16;
    ringFill.style.strokeDashoffset = String(
      circumference - (result.score / 100) * circumference
    );

    // Color theme by score
    const color =
      result.score >= 85 ? "#10b981"
      : result.score >= 65 ? "#6366f1"
      : result.score >= 40 ? "#f59e0b"
      : "#ef4444";

    ringFill.style.stroke = color;
    scoreEl.style.color = color;
    gradeEl.style.color = color;

    gradeEl.textContent =
      result.score >= 85 ? "Excellent Match"
      : result.score >= 65 ? "Good Match"
      : result.score >= 40 ? "Needs Work"
      : "Poor Match";

    statsEl.textContent = `${result.matched.length} / ${result.matched.length + result.missing.length} keywords`;
  }

  private renderBreakdown(result: ScoreResult) {
    // Missing tab
    const missingEl = document.getElementById("missingList")!;
    missingEl.innerHTML = "";
    if (result.missing.length === 0) {
      missingEl.innerHTML = '<p class="empty-state">🎉 All keywords matched!</p>';
    } else {
      result.missing.forEach((kw) => {
        const pill = document.createElement("span");
        pill.className = "pill pill-missing";
        pill.textContent = kw;
        pill.title = "Click to generate AI suggestion for this keyword";
        pill.addEventListener("click", () => this.selectKeywordForSuggestion(kw));
        missingEl.appendChild(pill);
      });
    }

    // Matched tab
    const matchedEl = document.getElementById("matchedList")!;
    matchedEl.innerHTML = "";
    if (result.matched.length === 0) {
      matchedEl.innerHTML = '<p class="empty-state">No keywords matched yet.</p>';
    } else {
      result.matched.forEach((kw) => {
        const pill = document.createElement("span");
        pill.className = "pill pill-matched";
        pill.textContent = "✓ " + kw;
        matchedEl.appendChild(pill);
      });
    }
  }

  // ── AI Suggestions ────────────────────────────────────────────────────────

  private selectKeywordForSuggestion(keyword: string) {
    this.targetKeyword = keyword;
    this.switchTab("suggestions");

    document.getElementById("targetKeywordDisplay")!.textContent = keyword;
    document.getElementById("suggestControls")!.style.display = "flex";
    document.getElementById("suggestionItems")!.innerHTML = "";
    document.getElementById("suggestionHint")!.style.display = "none";

    this.updateAPIHint();
  }

  private async getAISuggestions() {
    if (!this.apiKey) {
      this.openSettings();
      return;
    }
    if (!this.extractedKeywords) return;

    const jdText = (document.getElementById("jdInput") as HTMLTextAreaElement).value;
    const resumeText = (document.getElementById("resumeEditor") as HTMLElement).innerText;
    const selected = window.getSelection()?.toString().trim();

    const btn = document.getElementById("suggestBtn")!;
    btn.textContent = "Generating…";
    btn.setAttribute("disabled", "");

    const container = document.getElementById("suggestionItems")!;
    container.innerHTML = '<div class="suggestion-loading"><span class="loader"></span> Thinking…</div>';

    try {
      const result = await getAIRewrites(this.apiKey, {
        resumeText,
        jobDescription: jdText,
        missingKeywords: this.extractedKeywords.hardSkills
          .concat(this.extractedKeywords.softSkills)
          .filter((k) => !resumeText.toLowerCase().includes(k)),
        selectedBullet: selected || undefined,
        targetKeyword: this.targetKeyword,
      });

      container.innerHTML = "";

      if (result.suggestions.length === 0) {
        container.innerHTML = '<p class="empty-state">No suggestions returned. Try again.</p>';
      } else {
        result.suggestions.forEach((s, i) => {
          const item = document.createElement("div");
          item.className = "suggestion-item";
          item.innerHTML = `
            <div class="suggestion-num">${i + 1}</div>
            <div class="suggestion-text">${this.escapeHtml(s)}</div>
            <button class="btn-icon copy-suggestion" title="Copy to clipboard">⎘</button>
          `;
          item
            .querySelector(".copy-suggestion")!
            .addEventListener("click", (e) => {
              this.copyText(s, e.currentTarget as Element);
            });
          container.appendChild(item);
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      container.innerHTML = `<div class="error-msg">⚠ ${this.escapeHtml(msg)}</div>`;
    }

    btn.textContent = "✨ Regenerate";
    btn.removeAttribute("disabled");
  }

  // ── File Loading ──────────────────────────────────────────────────────────

  private async loadFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    const editor = document.getElementById("resumeEditor")!;
    // Preserve line breaks as <br> when loading plain text
    editor.innerHTML = text
      .split("\n")
      .map((l) => `<div>${this.escapeHtml(l) || "<br>"}</div>`)
      .join("");
    this.updateScore();
    (e.target as HTMLInputElement).value = "";
  }

  private handlePaste(e: ClipboardEvent) {
    // Strip external formatting on paste — keep plain text
    e.preventDefault();
    const text = e.clipboardData?.getData("text/plain") ?? "";
    document.execCommand("insertText", false, text);
  }

  // ── PDF Export ────────────────────────────────────────────────────────────

  private async exportPDF() {
    const editor = document.getElementById("resumeEditor")!;
    const btn = document.getElementById("exportBtn")!;
    btn.textContent = "Generating…";
    btn.setAttribute("disabled", "");

    try {
      // html2pdf.js is loaded via CDN in index.html
      const html2pdf = (window as any).html2pdf;
      if (html2pdf) {
        await html2pdf()
          .set({
            margin: [0.6, 0.75, 0.6, 0.75],
            filename: "resume.pdf",
            image: { type: "jpeg", quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
            pagebreak: { mode: ["avoid-all", "css"] },
          })
          .from(editor)
          .save();
      } else {
        window.print();
      }
    } finally {
      btn.textContent = "↓ Export PDF";
      btn.removeAttribute("disabled");
    }
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  private openSettings() {
    document.getElementById("settingsModal")!.classList.add("active");
    (document.getElementById("apiKeyInput") as HTMLInputElement).value = this.apiKey;
  }

  private closeSettings() {
    document.getElementById("settingsModal")!.classList.remove("active");
  }

  private saveSettings() {
    this.apiKey = (
      document.getElementById("apiKeyInput") as HTMLInputElement
    ).value.trim();
    localStorage.setItem("oliver_api_key", this.apiKey);
    this.updateAPIHint();
    this.closeSettings();
  }

  private updateAPIHint() {
    const keyHint = document.getElementById("noApiHint");
    if (keyHint) keyHint.style.display = this.apiKey ? "none" : "block";
  }

  // ── Tab Switching ─────────────────────────────────────────────────────────

  private switchTab(tab: string) {
    document.querySelectorAll(".tab-btn").forEach((t) =>
      t.classList.toggle("active", (t as HTMLElement).dataset.tab === tab)
    );
    document.querySelectorAll(".tab-pane").forEach((p) =>
      p.classList.toggle("active", p.id === `tab-${tab}`)
    );
  }

  // ── Utilities ─────────────────────────────────────────────────────────────

  private clearJD() {
    (document.getElementById("jdInput") as HTMLTextAreaElement).value = "";
    document.getElementById("keywordResults")!.style.display = "none";
    this.extractedKeywords = null;
  }

  private clearResume() {
    if (confirm("Clear the resume editor?")) {
      document.getElementById("resumeEditor")!.innerHTML = "";
    }
  }

  private copyText(text: string, el: Element) {
    navigator.clipboard.writeText(text).catch(() => {});
    const orig = el.textContent;
    el.textContent = "✓ Copied";
    setTimeout(() => (el.textContent = orig), 1600);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
}

const app = new OliverApp();
app.init();
