"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import Spinner from "./Spinner";
import { SpringTabs } from "./SpringTabs";

export type QuizQuestion = {
  q: string;
  code?: string;
  topic?: string;
  difficulty?: "Foundational" | "Applied" | "Debugging";
  options: string[];
};

export type QuizPayload = {
  quizId: string;
  skill: string;
  questions: QuizQuestion[];
};

type Result = {
  score: number;
  passed: boolean;
  late: boolean;
  timeTakenSec?: number;
  missedTopics?: string[];
  correct: number[];
  explanations?: string[];
};

const LETTERS = ["A", "B", "C", "D"];

const DIFF_STYLE: Record<string, string> = {
  Foundational: "border-info/35 bg-info/10 text-info",
  Applied: "border-primary/35 bg-primary-soft text-primary",
  Debugging: "border-warning/40 bg-warning/10 text-warning",
};

export function QuizBox({
  quiz,
  onDone,
}: {
  quiz: QuizPayload;
  onDone: (message: string) => void;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"focus" | "all">("focus");
  const [left, setLeft] = useState(165);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [added, setAdded] = useState(false);

  const submit = useCallback(async () => {
    if (busy || result) return;
    setBusy(true);
    const ordered = quiz.questions.map((_, i) => answers[i] ?? -1);
    const res = await fetch("/api/quiz", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizId: quiz.quizId, answers: ordered }),
    });
    const data = await res.json();
    if (!res.ok) {
      onDone(data.error);
      return;
    }
    setResult(data);
    setViewMode("all");
    setBusy(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [answers, busy, onDone, quiz.questions, quiz.quizId, result]);

  async function addSkill() {
    const res = await fetch("/api/quiz", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skill: quiz.skill }),
    });
    if (res.ok) setAdded(true);
  }

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [result]);

  useEffect(() => {
    if (left === 0 && !result && !busy) {
      const id = requestAnimationFrame(() => void submit());
      return () => cancelAnimationFrame(id);
    }
  }, [left, result, busy, submit]);

  // Keyboard shortcuts in focus mode: 1-4 / A-D to select, ArrowLeft / ArrowRight to navigate
  useEffect(() => {
    if (result || viewMode !== "focus") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") {
        setActiveIdx((i) => Math.min(quiz.questions.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setActiveIdx((i) => Math.max(0, i - 1));
      } else {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        const letterIdx = ["a", "b", "c", "d"].indexOf(e.key.toLowerCase());
        const pick = idx !== -1 ? idx : letterIdx;
        if (pick !== -1) {
          setAnswers((prev) => ({ ...prev, [activeIdx]: pick }));
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx, quiz.questions.length, result, viewMode]);

  const answeredCount = Object.keys(answers).length;
  const timePct = Math.round((left / 165) * 100);

  const optionStyle = (i: number, j: number) => {
    if (!result) {
      return answers[i] === j
        ? "border-primary bg-primary-soft text-text shadow-sm"
        : "border-border bg-surface hover:border-primary/50 hover:bg-surface-muted/40";
    }
    if (result.correct[i] === j) return "border-success bg-success/10";
    if (answers[i] === j) return "border-danger bg-danger/10";
    return "border-border opacity-60";
  };

  const renderQuestionCard = (x: QuizQuestion, i: number) => {
    const isFlagged = !!flagged[i];
    return (
      <fieldset key={i} disabled={!!result} className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-text-muted">
              Q{i + 1}/{quiz.questions.length}
            </span>
            {x.difficulty && (
              <span className={`badge font-semibold ${DIFF_STYLE[x.difficulty] ?? ""}`}>
                {x.difficulty}
              </span>
            )}
            {x.topic && <span className="badge">{x.topic}</span>}
          </div>

          {!result && (
            <button
              type="button"
              onClick={() => setFlagged((prev) => ({ ...prev, [i]: !prev[i] }))}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                isFlagged
                  ? "border-warning/50 bg-warning/10 text-warning"
                  : "border-border text-text-muted hover:text-text"
              }`}
            >
              <Flag size={12} />
              <span>{isFlagged ? "Flagged" : "Flag"}</span>
            </button>
          )}
        </div>

        <p className="text-base font-semibold leading-snug">{x.q}</p>

        {x.code && x.code.trim() && (
          <pre className="overflow-x-auto rounded-xl border border-border bg-surface-muted/60 p-3.5 font-mono text-xs leading-relaxed text-text">
            <code>{x.code}</code>
          </pre>
        )}

        <div className="space-y-2">
          {x.options.map((option, j) => {
            const selected = answers[i] === j;
            return (
              <label
                key={j}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-all duration-150 ${optionStyle(
                  i,
                  j
                )}`}
              >
                <input
                  type="radio"
                  name={`q${i}`}
                  checked={selected}
                  onChange={() => setAnswers((prev) => ({ ...prev, [i]: j }))}
                  className="sr-only"
                />
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                    selected
                      ? "bg-primary text-on-primary"
                      : "border border-border bg-surface-muted text-text-muted"
                  }`}
                >
                  {LETTERS[j]}
                </span>
                <span className="flex-1">{option}</span>
                {result && result.correct[i] === j && (
                  <span className="text-xs font-bold text-success">Correct</span>
                )}
                {result && answers[i] === j && result.correct[i] !== j && (
                  <span className="text-xs font-bold text-danger">Your pick</span>
                )}
              </label>
            );
          })}
        </div>

        {result && answers[i] === undefined && (
          <p className="text-xs font-medium text-danger">No answer selected</p>
        )}

        {result && result.explanations?.[i] && (
          <p className="rounded-xl border border-border bg-surface-muted/50 p-3.5 text-xs leading-relaxed text-text-muted">
            <strong className="text-text">Explanation: </strong>
            {result.explanations[i]}
          </p>
        )}
      </fieldset>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header / Score Banner */}
      <div className="card space-y-4">
        {result ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  {result.passed ? (
                    <CheckCircle2 className="text-success" size={24} />
                  ) : (
                    <XCircle className="text-danger" size={24} />
                  )}
                  <p className="font-mono text-3xl font-extrabold text-primary">
                    {result.score}/5{" "}
                    <span className="text-base font-semibold text-text-muted">
                      ({Math.round((result.score / 5) * 100)}%)
                    </span>
                  </p>
                </div>
                <p className="mt-1 text-sm text-text-muted">
                  {result.passed
                    ? `${quiz.skill} verified and added to your profile!`
                    : result.late
                    ? "Time ran out before submission, so verification was not awarded."
                    : "Score 4 out of 5 to earn the verified badge. Review the explanations below."}
                  {result.timeTakenSec ? ` · Completed in ${result.timeTakenSec}s` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.passed && (
                  <button type="button" onClick={addSkill} disabled={added} className="btn">
                    <Sparkles size={14} />
                    <span>{added ? "Pinned to Showcase ✓" : "Pin to Showcase"}</span>
                  </button>
                )}
                <button type="button" onClick={() => onDone("")} className="btn-secondary">
                  Back to Workspace
                </button>
              </div>
            </div>

            {result.missedTopics && result.missedTopics.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs">
                <div>
                  <strong className="text-warning">Topics to review: </strong>
                  <span className="text-text">{result.missedTopics.join(", ")}</span>
                </div>
                <Link href="/study" className="btn-secondary py-1 text-xs">
                  <BookOpen size={13} /> Practice in Study Hub
                </Link>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-primary" />
                <h2 className="font-bold">{quiz.skill} Skill Assessment</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
                <SpringTabs
                  layoutId="quiz-view-mode"
                  ariaLabel="Quiz layout mode"
                  size="sm"
                  value={viewMode}
                  onChange={setViewMode}
                  options={[
                    { id: "focus", label: "Focused" },
                    { id: "all", label: "All 5" },
                  ]}
                />
                <span className="badge">
                  {answeredCount}/{quiz.questions.length} answered
                </span>
                <span
                  className={`badge font-bold ${
                    left <= 25 ? "border-danger/50 bg-danger/10 text-danger" : ""
                  }`}
                >
                  <Clock size={13} /> {left}s left
                </span>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={`h-full transition-all duration-700 ${
                  left <= 25 ? "bg-danger" : "bg-primary"
                }`}
                style={{ width: `${timePct}%` }}
              />
            </div>

            {/* Question Stepper Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {quiz.questions.map((_, i) => {
                  const isAns = answers[i] !== undefined;
                  const isFlag = !!flagged[i];
                  const isCurrent = viewMode === "focus" && activeIdx === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setViewMode("focus");
                        setActiveIdx(i);
                      }}
                      className={`relative flex size-8 cursor-pointer items-center justify-center rounded-full border font-mono text-xs font-bold transition-all duration-150 ${
                        isCurrent
                          ? "border-primary bg-primary text-on-primary shadow-sm"
                          : isAns
                          ? "border-primary/40 bg-primary-soft text-primary"
                          : "border-border bg-surface text-text-muted hover:border-primary/40"
                      }`}
                    >
                      {i + 1}
                      {isFlag && (
                        <span
                          aria-label="Flagged"
                          className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-warning ring-2 ring-surface"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {viewMode === "focus" && (
                <span className="hidden text-[11px] text-text-muted sm:inline">
                  Shortcuts: keys <kbd className="rounded border border-border px-1">1–4</kbd> pick ·{" "}
                  <kbd className="rounded border border-border px-1">←</kbd>{" "}
                  <kbd className="rounded border border-border px-1">→</kbd> navigate
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Question(s) */}
      {viewMode === "focus" && !result ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeIdx}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.16 }}
          >
            {renderQuestionCard(quiz.questions[activeIdx], activeIdx)}
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="space-y-4">
          {quiz.questions.map((x, i) => renderQuestionCard(x, i))}
        </div>
      )}

      {/* Navigation / Submit Footer */}
      {!result && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {viewMode === "focus" ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={activeIdx === 0}
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                className="btn-secondary"
              >
                <ArrowLeft size={14} /> Previous
              </button>
              {activeIdx < quiz.questions.length - 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveIdx((i) => Math.min(quiz.questions.length - 1, i + 1))
                  }
                  className="btn-secondary"
                >
                  Next <ArrowRight size={14} />
                </button>
              )}
            </div>
          ) : (
            <span className="text-xs text-text-muted">
              Pass threshold: 4/5 within time limit
            </span>
          )}

          <button type="button" onClick={submit} disabled={busy} className="btn px-8">
            {busy ? (
              <Spinner label="Grading" />
            ) : (
              `Submit Assessment (${answeredCount}/${quiz.questions.length})`
            )}
          </button>
        </div>
      )}
    </div>
  );
}
