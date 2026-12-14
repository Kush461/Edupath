"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Compass,
  Lightbulb,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  CheckSquare,
  XCircle,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import { QuizBox, type QuizPayload } from "@/components/QuizBox";
import { SpringTabs } from "@/components/SpringTabs";
import { ALL_TAXONOMY_SKILLS, ROLES } from "@/lib/roles";
import type { UserProfile } from "@/lib/types";

type QuizAttempt = {
  _id: string;
  skill: string;
  score?: number;
  passed?: boolean;
  timeTakenSec?: number;
  finishedAt?: string;
};

export default function CareerPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [quickSkill, setQuickSkill] = useState(ALL_TAXONOMY_SKILLS[0]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const roadmapRef = useRef<HTMLElement | null>(null);
  const [roadmapHighlight, setRoadmapHighlight] = useState(false);

  const load = useCallback(async () => {
    const [profRes, quizRes] = await Promise.all([
      fetch("/api/profile", { cache: "no-store" }),
      fetch("/api/quiz", { cache: "no-store" }),
    ]);
    const u = await profRes.json();
    if (u?.role !== "student") {
      router.push("/login");
      return;
    }
    setUser(u);
    if (quizRes.ok) {
      const qData = await quizRes.json();
      setAttempts(qData.attempts ?? []);
    }
  }, [router]);

  useEffect(() => {
    const id = requestAnimationFrame(() => void load());
    return () => cancelAnimationFrame(id);
  }, [load]);

  async function send(url: string, body: object, key: string) {
    setBusy(key);
    setMessage("");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) setMessage(data.error || "Request failed");
    else if (data.quizId) setQuiz(data);
    else {
      await load();
      if (url === "/api/path") {
        setRoadmapHighlight(true);
        requestAnimationFrame(() => {
          roadmapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        setTimeout(() => setRoadmapHighlight(false), 1800);
      }
    }
    setBusy("");
  }

  async function toggleStepTask(skill: string, taskIndex: number) {
    if (!user?.path) return;
    const res = await fetch("/api/path", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skill, taskIndex }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser({ ...user, path: { ...user.path, steps: data.steps } });
    }
  }

  if (!user) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading career matches" />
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

  const verified = user.verifiedSkills ?? [];
  const claimed = [
    ...(user.skills ?? "").split(","),
    ...(user.resume?.skills ?? []),
  ].map((s) => s.trim().toLowerCase());

  const categories = ["All", ...Array.from(new Set(ROLES.map((r) => r.category)))];

  const matches = ROLES.map((r) => {
    const coreScore =
      r.skills.reduce(
        (sum, s) =>
          sum +
          (verified.some((v) => v.toLowerCase() === s.toLowerCase())
            ? 1
            : claimed.includes(s.toLowerCase())
            ? 0.5
            : 0),
        0
      ) / r.skills.length;
    const bonusHits = r.bonusSkills.filter(
      (b) =>
        verified.some((v) => v.toLowerCase() === b.toLowerCase()) ||
        claimed.includes(b.toLowerCase())
    ).length;
    const score = Math.min(100, Math.round(coreScore * 90 + Math.min(10, bonusHits * 3)));
    return { ...r, score };
  })
    .filter((r) => {
      const catOk = category === "All" || r.category === category;
      const q = query.trim().toLowerCase();
      const searchOk =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.skills.some((s) => s.toLowerCase().includes(q));
      return catOk && searchOk;
    })
    .sort((a, b) => b.score - a.score);

  const totalTasks =
    user.path?.steps.reduce((acc, s) => acc + s.tasks.length, 0) ?? 0;
  const doneTasks =
    user.path?.steps.reduce((acc, s) => acc + (s.completedTasks?.length ?? 0), 0) ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="badge-primary">
            <Compass size={13} /> Weighted Career Matching
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Career Paths & Skill Roadmaps
          </h1>
          <p className="text-sm text-text-muted">
            Verified skills carry full weight while claimed skills carry 50%. Click any skill chip to verify it now.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search role or skill..."
            className="input mt-0 pl-9"
          />
        </div>
      </div>

      <div>
        <SpringTabs
          layoutId="career-category-pill"
          ariaLabel="Filter career tracks by category"
          size="sm"
          value={category}
          onChange={setCategory}
          options={categories.map((c) => ({ id: c, label: c }))}
        />
      </div>

      {message && (
        <div className="card border-warning/40 bg-warning/10 py-3 text-sm font-medium text-warning">
          {message}
        </div>
      )}

      {/* Career Track Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {matches.map((r) => (
          <div key={r.name} className="card flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="badge text-[11px]">{r.category}</span>
                  <h2 className="mt-1.5 text-lg font-bold">{r.name}</h2>
                  <p className="text-xs text-text-muted">{r.description}</p>
                </div>
                <span className="font-mono text-2xl font-extrabold text-primary">
                  {r.score}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-700"
                  style={{ width: `${r.score}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {r.skills.map((s) => {
                  const isVerified = verified.some(
                    (v) => v.toLowerCase() === s.toLowerCase()
                  );
                  const isClaimed = claimed.includes(s.toLowerCase());
                  if (isVerified) {
                    return (
                      <span key={s} className="badge-primary">
                        <CheckCircle2 size={12} /> {s}
                      </span>
                    );
                  }
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={!!busy}
                      onClick={() => send("/api/quiz", { skill: s }, `quiz:${s}`)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:border-primary ${
                        isClaimed
                          ? "border-warning/45 bg-warning/10 text-warning"
                          : "border-border bg-surface-muted/40 text-text-muted hover:text-text"
                      }`}
                      title="Click to take 5-question verification quiz"
                    >
                      {busy === `quiz:${s}` ? (
                        <Spinner label={s} />
                      ) : (
                        <>
                          <span>{s}</span>
                          <span className="opacity-75">
                            {isClaimed ? "(claimed · verify)" : "· verify"}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs text-text-muted">
                <p>
                  <strong className="text-text">Portfolio Idea: </strong>
                  {r.projectIdea}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-text-muted">
                Focus: {r.interviewFocus}
              </span>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => send("/api/path", { role: r.name }, r.name)}
                className="btn shrink-0"
              >
                {busy === r.name ? (
                  <Spinner label="Building" />
                ) : (
                  <>
                    <Sparkles size={14} /> Build Roadmap
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Learning Roadmap */}
      {user.path && (
        <section
          ref={roadmapRef}
          className={`card scroll-mt-24 space-y-5 transition-all duration-500 ${
            roadmapHighlight ? "ring-2 ring-primary ring-offset-2 ring-offset-bg" : ""
          }`}
        >
          <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
            <div>
              <span className="badge-primary">
                <Lightbulb size={13} /> Active Roadmap
              </span>
              <h2 className="mt-1.5 text-xl font-bold">{user.path.role}</h2>
              <p className="mt-1 text-sm text-text-muted">{user.path.why}</p>
            </div>
            {totalTasks > 0 && (
              <div className="rounded-xl border border-border bg-surface-muted/40 px-4 py-2.5 text-right">
                <p className="font-mono text-lg font-bold text-primary">
                  {doneTasks}/{totalTasks}
                </p>
                <p className="text-[11px] text-text-muted">Tasks completed</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {user.path.steps.map((step, i) => {
              const isVerified = verified.includes(step.skill);
              const checkedSet = new Set(step.completedTasks ?? []);
              return (
                <div
                  key={step.skill}
                  className="rounded-2xl border border-border bg-surface-muted/25 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold">
                      Step {i + 1}: {step.skill}
                    </h3>
                    {isVerified ? (
                      <span className="badge-primary">
                        <CheckCircle2 size={14} /> Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!!busy}
                        onClick={() => send("/api/quiz", { skill: step.skill }, step.skill)}
                        className="btn py-1.5 text-xs"
                      >
                        {busy === step.skill ? (
                          <Spinner label="Preparing" />
                        ) : (
                          <>
                            <ShieldCheck size={14} /> Take Skill Check
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <ul className="mt-3 space-y-2">
                    {step.tasks.map((task, idx) => {
                      const checked = checkedSet.has(idx);
                      return (
                        <li key={idx}>
                          <button
                            type="button"
                            onClick={() => toggleStepTask(step.skill, idx)}
                            className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl border border-border/60 bg-surface px-3 py-2 text-left text-sm transition hover:border-primary/40 ${
                              checked ? "opacity-65 line-through" : ""
                            }`}
                          >
                            {checked ? (
                              <CheckSquare size={17} className="mt-0.5 shrink-0 text-primary" />
                            ) : (
                              <Square size={17} className="mt-0.5 shrink-0 text-text-muted" />
                            )}
                            <span>{task}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick Skill Verification Launcher & Attempt History */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="card space-y-3 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Award size={18} className="text-primary" />
            <span>Verify Any Skill</span>
          </h2>
          <p className="text-xs text-text-muted">
            Take a progressive 5-question check (Foundational → Applied → Debugging) for any tracked skill. Score 4/5+ to verify.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Choose skill to verify"
              value={quickSkill}
              onChange={(e) => setQuickSkill(e.target.value)}
              className="input mt-0 flex-1"
            >
              {ALL_TAXONOMY_SKILLS.map((s) => (
                <option key={s} value={s}>
                  {s} {verified.includes(s) ? "✓" : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!!busy}
              onClick={() => void send("/api/quiz", { skill: quickSkill }, `quick:${quickSkill}`)}
              className="btn shrink-0"
            >
              {busy === `quick:${quickSkill}` ? (
                <Spinner label="Creating" />
              ) : (
                "Start Check"
              )}
            </button>
          </div>
        </div>

        <div className="card space-y-3 lg:col-span-7">
          <h2 className="font-bold">Recent Skill Assessments ({attempts.length})</h2>
          {attempts.length === 0 ? (
            <p className="text-xs text-text-muted">
              No assessment attempts recorded yet. Click any skill badge above to start your first verification check.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {attempts.slice(0, 6).map((a) => (
                <div
                  key={a._id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-muted/30 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold">{a.skill}</p>
                    <p className="text-text-muted">
                      {a.timeTakenSec ? `${a.timeTakenSec}s` : "Completed"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold ${
                      a.passed ? "text-success" : "text-danger"
                    }`}
                  >
                    {a.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {a.score ?? 0}/5
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
