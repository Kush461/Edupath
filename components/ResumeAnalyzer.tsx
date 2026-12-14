"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Code2,
  FileUp,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Spinner from "./Spinner";
import { QuizBox, type QuizPayload } from "./QuizBox";
import type { UserProfile } from "@/lib/types";

export default function ResumeAnalyzer() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [fileName, setFileName] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/profile");
    const u = await res.json();
    if (u?.role !== "student") {
      router.push("/login");
      return;
    }
    setUser(u);
  }, [router]);

  useEffect(() => {
    const id = requestAnimationFrame(() => void load());
    return () => cancelAnimationFrame(id);
  }, [load]);

  async function upload(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setBusy("upload");
    setMessage("");
    try {
      const res = await fetch("/api/resume", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) setMessage(data.error || "Could not analyze resume");
      else await load();
    } catch {
      setMessage("Failed to reach server.");
    }
    setBusy("");
  }

  async function startQuiz(skill: string) {
    setBusy(skill);
    setMessage("");
    const res = await fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skill }),
    });
    const data = await res.json();
    if (res.ok) setQuiz(data);
    else setMessage(data.error);
    setBusy("");
  }

  if (!user) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading resume analyzer" />
      </div>
    );
  }
  if (quiz) {
    return (
      <QuizBox
        quiz={quiz}
        onDone={(m) => {
          setQuiz(null);
          setMessage(m);
          void load();
        }}
      />
    );
  }

  const r = user.resume;
  const categories = r?.skillsByCategory ? Object.entries(r.skillsByCategory) : null;

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Deep Resume Analyzer</h1>
          <p className="text-sm text-text-muted">
            Upload your PDF resume for 4-pillar ATS scoring, 65+ skill detection, quantified impact analysis, and AI feedback.
          </p>
        </div>

        <form onSubmit={upload} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-surface-muted/40 px-4 py-3 text-sm transition hover:border-primary/60">
            <FileUp size={18} className="shrink-0 text-primary" />
            <span className="truncate text-text-muted">
              {fileName || "Choose a PDF resume (max 3 MB)"}
            </span>
            <input
              type="file"
              name="file"
              accept=".pdf"
              required
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
              className="sr-only"
            />
          </label>
          <button disabled={!!busy} className="btn shrink-0 px-7">
            {busy === "upload" ? <Spinner label="Analyzing PDF" /> : "Analyze Resume"}
          </button>
        </form>
      </div>

      {message && (
        <div className="card border-warning/40 bg-warning/10 py-3 text-sm font-medium text-warning">
          {message}
        </div>
      )}

      {r && (
        <div className="space-y-6">
          {/* Score & 4-pillar breakdown */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card flex items-center gap-6 lg:col-span-5">
              <div className="relative flex size-28 shrink-0 items-center justify-center rounded-full border-4 border-primary/20 bg-primary-soft">
                <div className="text-center">
                  <p className="font-mono text-3xl font-extrabold text-primary">{r.score}</p>
                  <p className="text-[11px] font-semibold text-text-muted">OUT OF 100</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <h2 className="font-bold">ATS & Readiness Score</h2>
                <p className="text-xs text-text-muted">
                  Missing sections:{" "}
                  <span className="font-semibold text-text">
                    {r.missing.length > 0 ? r.missing.join(", ") : "All core sections found ✓"}
                  </span>
                </p>
                {r.signals && (
                  <p className="font-mono text-xs text-text-muted">
                    {r.signals.wordCount} words · {r.signals.actionVerbsCount} action verbs ·{" "}
                    {r.signals.metricsCount} metrics
                  </p>
                )}
              </div>
            </div>

            <div className="card space-y-3 lg:col-span-7">
              <h2 className="text-sm font-bold uppercase tracking-wider text-text-muted">
                4-Pillar Breakdown
              </h2>
              {r.breakdown ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "Core Sections", val: r.breakdown.sections, max: 30 },
                    { label: "Skills Depth", val: r.breakdown.skills, max: 25 },
                    { label: "Impact & Action Verbs", val: r.breakdown.impact, max: 25 },
                    { label: "Contact & Links", val: r.breakdown.completeness, max: 20 },
                  ].map((item) => {
                    const pct = Math.round((item.val / item.max) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span>{item.label}</span>
                          <span className="font-mono text-primary">
                            {item.val}/{item.max}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-700"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-text-muted">Re-analyze your PDF to see the 4-pillar score breakdown.</p>
              )}

              {r.signals && (
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  {[
                    { ok: r.signals.hasEmail, label: "Email", Icon: Mail },
                    { ok: r.signals.hasPhone, label: "Phone", Icon: Phone },
                    { ok: r.signals.hasGithub, label: "GitHub", Icon: Code2 },
                    { ok: r.signals.hasLinkedin, label: "LinkedIn", Icon: Briefcase },
                  ].map(({ ok, label, Icon }) => (
                    <span
                      key={label}
                      className={`badge ${
                        ok
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-warning/40 bg-warning/10 text-warning"
                      }`}
                    >
                      <Icon size={12} /> {label} {ok ? "✓" : "missing"}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Skills Matrix (Click to Verify) */}
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-bold">
                  <ShieldCheck size={18} className="text-primary" />
                  <span>Detected Skills ({r.skills.length})</span>
                </h2>
                <p className="text-xs text-text-muted">
                  Click any unverified skill below to take a 5-question verification check and prove it on your profile.
                </p>
              </div>
            </div>

            {categories && categories.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {categories.map(([cat, list]) => (
                  <div key={cat} className="rounded-xl border border-border bg-surface-muted/30 p-3.5">
                    <p className="mb-2 font-mono text-xs font-semibold uppercase text-text-muted">
                      {cat}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {list.map((s) =>
                        user.verifiedSkills?.includes(s) ? (
                          <span key={s} className="badge-primary">
                            <CheckCircle2 size={13} /> {s}
                          </span>
                        ) : (
                          <button
                            key={s}
                            type="button"
                            disabled={!!busy}
                            onClick={() => startQuiz(s)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium transition hover:border-primary hover:text-primary"
                          >
                            {busy === s ? <Spinner label={s} /> : `${s} · Verify`}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {r.skills.map((s) =>
                  user.verifiedSkills?.includes(s) ? (
                    <span key={s} className="badge-primary">
                      <CheckCircle2 size={13} /> {s}
                    </span>
                  ) : (
                    <button
                      key={s}
                      type="button"
                      disabled={!!busy}
                      onClick={() => startQuiz(s)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium transition hover:border-primary"
                    >
                      {busy === s ? <Spinner label={s} /> : `${s} · Verify`}
                    </button>
                  )
                )}
                {r.skills.length === 0 && (
                  <p className="flex items-center gap-2 text-sm text-text-muted">
                    <AlertCircle size={15} /> No tracked technical skills detected in the PDF text.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* AI Improvement Recommendations */}
          <div className="card space-y-2">
            <h2 className="flex items-center gap-2 font-bold">
              <Sparkles size={18} className="text-primary" />
              <span>AI Tailored Improvements</span>
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-muted">
              {r.suggestions}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
