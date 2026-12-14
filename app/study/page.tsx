"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  Layers,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import { SpringTabs } from "@/components/SpringTabs";
import type { StudyTask } from "@/lib/types";

type Flashcard = { front: string; back: string };
type FeynmanExplanation = {
  coreIdea: string;
  analogy: string;
  pitfalls: string[];
  checkQuestion: string;
  checkAnswer: string;
};
type RevisionPlan = {
  goal: string;
  sessions: { title: string; minutes: number; checklist: string[] }[];
};

const MODES = [
  { id: "focus25", label: "Focus 25m", seconds: 25 * 60 },
  { id: "deep50", label: "Deep 50m", seconds: 50 * 60 },
  { id: "break5", label: "Break 5m", seconds: 5 * 60 },
] as const;

export default function StudyPage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [focusMinutes, setFocusMinutes] = useState(0);
  const [focusSessions, setFocusSessions] = useState(0);

  // Task form
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [type, setType] = useState<StudyTask["type"]>("Assignment");
  const [priority, setPriority] = useState<StudyTask["priority"]>("Medium");
  const [dueDate, setDueDate] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [taskBusy, setTaskBusy] = useState(false);

  // Pomodoro state
  const [timerMode, setTimerMode] = useState<(typeof MODES)[number]>(MODES[0]);
  const [secondsLeft, setSecondsLeft] = useState(MODES[0].seconds);
  const [running, setRunning] = useState(false);
  const loggedRef = useRef(false);

  // AI Study Coach state
  const [topic, setTopic] = useState("");
  const [coachMode, setCoachMode] = useState<"explain" | "flashcards" | "plan">("explain");
  const [coachBusy, setCoachBusy] = useState(false);
  const [coachError, setCoachError] = useState("");
  const [explanation, setExplanation] = useState<FeynmanExplanation | null>(null);
  const [showCheckAnswer, setShowCheckAnswer] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [revisionPlan, setRevisionPlan] = useState<RevisionPlan | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/study");
        if (res.status === 403) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (!active) return;
        setTasks(data.tasks ?? []);
        setFocusMinutes(data.focusMinutes ?? 0);
        setFocusSessions(data.focusSessions ?? 0);
        setLoaded(true);
      } catch {
        if (active) router.push("/login");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!loggedRef.current && timerMode.id !== "break5") {
            loggedRef.current = true;
            const mins = Math.round(timerMode.seconds / 60);
            fetch("/api/study", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ addFocusMinutes: mins }),
            })
              .then((r) => r.json())
              .then((d) => {
                if (typeof d.focusMinutes === "number") setFocusMinutes(d.focusMinutes);
                if (typeof d.focusSessions === "number") setFocusSessions(d.focusSessions);
              });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [running, timerMode]);

  function selectTimerMode(m: (typeof MODES)[number]) {
    setRunning(false);
    loggedRef.current = false;
    setTimerMode(m);
    setSecondsLeft(m.seconds);
  }

  async function addTask(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setTaskBusy(true);
    const res = await fetch("/api/study", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, subject, type, priority, dueDate }),
    });
    if (res.ok) {
      const data = await res.json();
      setTasks(data.tasks);
      setTitle("");
      setSubject("");
      setDueDate("");
    }
    setTaskBusy(false);
  }

  async function toggleTask(id: string) {
    const res = await fetch("/api/study", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const data = await res.json();
      setTasks(data.tasks);
    }
  }

  async function removeTask(id: string) {
    const res = await fetch("/api/study", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const data = await res.json();
      setTasks(data.tasks);
    }
  }

  async function runCoach(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!topic.trim()) return;
    setCoachBusy(true);
    setCoachError("");
    setExplanation(null);
    setFlashcards([]);
    setRevisionPlan(null);
    setFlippedCards({});
    setShowCheckAnswer(false);

    try {
      const res = await fetch("/api/study/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, mode: coachMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCoachError(data.error || "Could not reach Study Coach.");
      } else if (data.mode === "explain") {
        setExplanation(data.explanation);
      } else if (data.mode === "flashcards") {
        setFlashcards(data.cards ?? []);
      } else if (data.mode === "plan") {
        setRevisionPlan(data.plan ?? null);
      }
    } catch {
      setCoachError("Network error contacting Study Coach.");
    } finally {
      setCoachBusy(false);
    }
  }

  if (!loaded) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading Study Hub" />
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progress = Math.round(((timerMode.seconds - secondsLeft) / timerMode.seconds) * 100);

  const visibleTasks = tasks.filter((t) =>
    filter === "pending" ? !t.done : filter === "done" ? t.done : true
  );
  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="badge-primary">
            <BookOpen size={13} /> Daily Student Toolkit
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Study Hub & AI Coach
          </h1>
          <p className="text-sm text-text-muted">
            Stay ahead of deadlines, log deep-focus sessions, and turn tough syllabus topics into flashcards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="card flex items-center gap-2.5 px-4 py-2.5">
            <Flame size={18} className="text-primary" />
            <div className="text-xs">
              <p className="font-mono font-bold text-text">{focusMinutes} mins</p>
              <p className="text-text-muted">{focusSessions} focus sessions</p>
            </div>
          </div>
          <div className="card flex items-center gap-2.5 px-4 py-2.5">
            <CheckCircle2 size={18} className="text-primary" />
            <div className="text-xs">
              <p className="font-mono font-bold text-text">
                {completedCount}/{tasks.length}
              </p>
              <p className="text-text-muted">Tasks done</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Pomodoro Deep Focus Timer */}
        <section className="card flex flex-col justify-between space-y-5 lg:col-span-5">
          <div className="space-y-3">
            <h2 className="font-bold">Deep Focus Timer</h2>
            <SpringTabs
              layoutId="timer-mode-pill"
              ariaLabel="Focus timer duration"
              size="sm"
              value={timerMode.id}
              onChange={(id) => {
                const found = MODES.find((m) => m.id === id);
                if (found) selectTimerMode(found);
              }}
              options={MODES.map((m) => ({ id: m.id, label: m.label }))}
            />
          </div>

          <div className="flex flex-col items-center py-2">
            <div className="relative flex size-44 items-center justify-center rounded-full border-4 border-border bg-surface-muted/40">
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-primary transition-all duration-500"
                  strokeDasharray={289}
                  strokeDashoffset={289 - (289 * progress) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-center">
                <p className="font-mono text-4xl font-extrabold tracking-tight">
                  {mm}:{ss}
                </p>
                <p className="text-xs text-text-muted">{timerMode.label}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                loggedRef.current = false;
                setRunning((v) => !v);
              }}
              className="btn px-6"
            >
              {running ? <Pause size={15} /> : <Play size={15} />}
              <span>{running ? "Pause" : "Start"}</span>
            </button>
            <button
              type="button"
              onClick={() => selectTimerMode(timerMode)}
              className="btn-secondary px-4"
              aria-label="Reset timer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </section>

        {/* Right: Deadlines & Task Planner */}
        <section className="card space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold">
              <CalendarClock size={18} className="text-primary" />
              <span>Assignments, Exams & Prep Queue</span>
            </h2>
            <SpringTabs
              layoutId="study-filter-pill"
              ariaLabel="Task filter"
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "done", label: "Done" },
              ]}
            />
          </div>

          <form onSubmit={addTask} className="grid gap-2.5 sm:grid-cols-12">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add assignment, exam topic, or skill task..."
              required
              className="input mt-0 sm:col-span-5"
            />
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject (e.g. DBMS)"
              className="input mt-0 sm:col-span-2"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as StudyTask["type"])}
              className="input mt-0 sm:col-span-2"
            >
              <option>Assignment</option>
              <option>Exam</option>
              <option>Project</option>
              <option>Skill Prep</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as StudyTask["priority"])}
              className="input mt-0 sm:col-span-1.5"
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <button disabled={taskBusy} className="btn px-4 sm:col-span-2">
              <Plus size={15} />
              <span>Add</span>
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-text-muted">
            <label className="flex items-center gap-2">
              <span>Optional due date:</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="rounded-lg border border-border bg-bg px-2.5 py-1 text-xs text-text"
              />
            </label>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {visibleTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-muted">
                No tasks in this view. Add your upcoming exams or assignments above.
              </p>
            ) : (
              visibleTasks.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition ${
                    t.done ? "bg-surface-muted/40 opacity-70" : "bg-surface"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(t.id)}
                    className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    {t.done ? (
                      <CheckCircle2 size={18} className="shrink-0 text-primary" />
                    ) : (
                      <Circle size={18} className="shrink-0 text-text-muted" />
                    )}
                    <div>
                      <p className={`text-sm font-semibold ${t.done ? "line-through" : ""}`}>
                        {t.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                        <span className="badge py-0">{t.subject}</span>
                        <span>{t.type}</span>
                        {t.dueDate && <span>· Due {t.dueDate}</span>}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        t.priority === "High"
                          ? "bg-danger/10 text-danger"
                          : t.priority === "Medium"
                          ? "bg-warning/10 text-warning"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {t.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTask(t.id)}
                      aria-label={`Delete ${t.title}`}
                      className="cursor-pointer rounded-lg p-1.5 text-text-muted hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* AI Study Coach */}
      <section className="card space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Brain size={20} className="text-primary" />
              <span>AI Study Coach & Flashcard Generator</span>
            </h2>
            <p className="text-xs text-text-muted">
              Stuck on a lecture concept? Get a plain-English Feynman breakdown, interactive flashcards, or a 3-session revision plan.
            </p>
          </div>
          <SpringTabs
            layoutId="coach-mode-pill"
            ariaLabel="AI Study Coach mode"
            size="sm"
            value={coachMode}
            onChange={setCoachMode}
            options={[
              { id: "explain", label: "Feynman Explainer", icon: <Sparkles size={13} /> },
              { id: "flashcards", label: "Flashcards", icon: <Layers size={13} /> },
              { id: "plan", label: "Revision Plan", icon: <ListChecks size={13} /> },
            ]}
          />
        </div>

        <form onSubmit={runCoach} className="flex flex-col gap-3 sm:flex-row">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter any topic (e.g. Database Normalization, Dynamic Programming, React useEffect)"
            required
            className="input mt-0 flex-1"
          />
          <button disabled={coachBusy} className="btn shrink-0">
            {coachBusy ? <Spinner label="Generating" /> : "Ask Study Coach"}
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="text-text-muted">Try:</span>
          {[
            "B+ Trees & SQL Indexing",
            "React Closure & Stale State",
            "Bias-Variance Tradeoff in ML",
            "TCP 3-Way Handshake",
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTopic(preset)}
              className="cursor-pointer rounded-full border border-border bg-surface-muted px-3 py-1 text-text-muted transition hover:border-primary/40 hover:text-text"
            >
              {preset}
            </button>
          ))}
        </div>

        {coachError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
            {coachError}
          </p>
        )}

        {explanation && (
          <div className="grid gap-4 rounded-2xl border border-border bg-surface-muted/40 p-5 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-primary">Core Idea</p>
                <p className="mt-1 text-sm leading-relaxed">{explanation.coreIdea}</p>
              </div>
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-primary">
                  Real-World Analogy
                </p>
                <p className="mt-1 text-sm leading-relaxed text-text-muted">
                  {explanation.analogy}
                </p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-warning">
                  Common Exam Pitfalls
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-text-muted">
                  {explanation.pitfalls?.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary-soft p-3.5 text-sm">
                <p className="font-semibold text-primary">Self-Check: {explanation.checkQuestion}</p>
                {showCheckAnswer ? (
                  <p className="mt-1.5 text-xs text-text">{explanation.checkAnswer}</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCheckAnswer(true)}
                    className="mt-2 cursor-pointer text-xs font-semibold underline"
                  >
                    Reveal answer
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {flashcards.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flashcards.map((card, i) => {
              const flipped = !!flippedCards[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    setFlippedCards((prev) => ({ ...prev, [i]: !prev[i] }))
                  }
                  className={`flex min-h-36 cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    flipped
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <span className="font-mono text-[11px] font-semibold uppercase text-primary">
                    {flipped ? "Answer" : `Card ${i + 1} · Click to flip`}
                  </span>
                  <p className="my-2 text-sm font-medium leading-relaxed">
                    {flipped ? card.back : card.front}
                  </p>
                  <span className="text-[11px] text-text-muted">
                    {flipped ? "Tap to see prompt" : "Tap to reveal"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {revisionPlan && (
          <div className="space-y-3 rounded-2xl border border-border bg-surface-muted/40 p-5">
            <p className="text-sm font-semibold text-primary">{revisionPlan.goal}</p>
            <div className="grid gap-3 md:grid-cols-3">
              {revisionPlan.sessions.map((s, idx) => (
                <div key={idx} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-primary">SESSION {idx + 1}</span>
                    <span className="badge">{s.minutes}m</span>
                  </div>
                  <h3 className="mt-2 font-bold text-sm">{s.title}</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-text-muted">
                    {s.checklist.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
