"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  History,
  Mic,
  MicOff,
  Sparkles,
  Volume2,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import { ROLES } from "@/lib/roles";

type Turn = { question: string; answer?: string; late?: boolean };
type InterviewReport = {
  total: number;
  summary: string;
  strengths?: string[];
  improvements?: string[];
  results: { score: number; feedback: string; tip?: string }[];
};
type InterviewResult = {
  _id?: string;
  role?: string;
  focus?: string;
  finishedAt?: string;
  report: InterviewReport;
  turns: Turn[];
};
type CurrentQuestion = {
  id: string;
  question: string;
  number: number;
  role: string;
  focus: string;
  difficulty: string;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function QuestionCard({
  current,
  busy,
  onSubmit,
}: {
  current: CurrentQuestion;
  busy: boolean;
  onSubmit: (answer: string) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [left, setLeft] = useState(120);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  useEffect(() => {
    const t = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      clearInterval(t);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (left === 0 && !busy) {
      const id = requestAnimationFrame(() => onSubmit(answer));
      return () => cancelAnimationFrame(id);
    }
  }, [left, busy, answer, onSubmit]);

  function toggleVoice() {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (ev) => {
      const latest = ev.results[ev.results.length - 1];
      if (latest?.isFinal) {
        const spoken = latest[0].transcript.trim();
        setAnswer((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  }

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="badge-primary">
            Question {current.number} of 5
          </span>
          <span className="badge">{current.focus}</span>
        </div>
        <span
          className={`badge font-mono font-bold ${
            left <= 20 ? "border-danger/50 bg-danger/10 text-danger" : ""
          }`}
        >
          <Clock size={13} /> {left}s left
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className={`h-full transition-all duration-700 ${
            left <= 20 ? "bg-danger" : "bg-primary"
          }`}
          style={{ width: `${Math.round((left / 120) * 100)}%` }}
        />
      </div>

      <h2 className="text-lg font-bold leading-snug sm:text-xl">{current.question}</h2>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            if ("speechSynthesis" in window) {
              window.speechSynthesis.cancel();
              window.speechSynthesis.speak(new SpeechSynthesisUtterance(current.question));
            }
          }}
          className="btn-secondary py-1.5 text-xs"
        >
          <Volume2 size={14} /> Read aloud
        </button>

        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              listening
                ? "border-danger bg-danger/10 text-danger"
                : "border-border bg-surface text-text-muted hover:border-primary/50 hover:text-text"
            }`}
          >
            {listening ? <MicOff size={14} /> : <Mic size={14} />}
            <span>{listening ? "Stop Dictation" : "Dictate Answer"}</span>
          </button>
        )}
      </div>

      <textarea
        rows={6}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        onPaste={(e) => e.preventDefault()}
        placeholder="Type or dictate your structured response (paste disabled for practice integrity)..."
        className="input"
      />

      <div className="flex items-center justify-between">
        <span className="text-xs text-text-muted">
          Tip: Explain your reasoning, trade-offs, and concrete examples.
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => onSubmit(answer)}
          className="btn px-7"
        >
          {busy ? <Spinner label="Evaluating" /> : "Submit Answer"}
        </button>
      </div>
    </div>
  );
}

export default function InterviewPage() {
  const router = useRouter();
  const [role, setRole] = useState(ROLES[0].name);
  const [focus, setFocus] = useState("Mixed Technical & Behavioral");
  const [difficulty, setDifficulty] = useState("Intern / Fresher");
  const [current, setCurrent] = useState<CurrentQuestion | null>(null);
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [history, setHistory] = useState<InterviewResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    const res = await fetch("/api/interview");
    if (res.status === 403) {
      router.push("/login");
      return;
    }
    if (res.ok) {
      setHistory(await res.json());
    }
  }, [router]);

  useEffect(() => {
    const id = requestAnimationFrame(() => void loadHistory());
    return () => cancelAnimationFrame(id);
  }, [loadHistory]);

  const send = useCallback(
    async (method: string, body: object) => {
      setBusy(true);
      setError("");
      try {
        const res = await fetch("/api/interview", {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.status === 403) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        if (!res.ok) setError(data.error || "Interview request failed");
        else if (data.report) {
          setResult(data);
          void loadHistory();
        } else {
          setCurrent(data);
        }
      } catch {
        setError("Network error while contacting interview coach.");
      } finally {
        setBusy(false);
      }
    },
    [loadHistory, router]
  );

  if (result) {
    return (
      <div className="space-y-6">
        <div className="card flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="badge-primary">
              <Sparkles size={13} /> Interview Debrief · {result.role ?? role}
            </span>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              {result.report.summary}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center rounded-2xl border border-primary/35 bg-primary-soft px-6 py-4">
            <p className="font-mono text-4xl font-extrabold text-primary">
              {result.report.total}/100
            </p>
            <p className="text-xs font-medium text-text-muted">Overall Score</p>
          </div>
        </div>

        {(result.report.strengths || result.report.improvements) && (
          <div className="grid gap-4 md:grid-cols-2">
            {result.report.strengths && (
              <div className="card space-y-2">
                <h2 className="text-sm font-bold text-success">Key Strengths</h2>
                <ul className="list-disc space-y-1 pl-4 text-sm text-text-muted">
                  {result.report.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.report.improvements && (
              <div className="card space-y-2">
                <h2 className="text-sm font-bold text-warning">Focus Areas to Improve</h2>
                <ul className="list-disc space-y-1 pl-4 text-sm text-text-muted">
                  {result.report.improvements.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {result.turns.map((t, i) => (
            <div key={i} className="card space-y-2 text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="font-bold">
                  {i + 1}. {t.question}
                </p>
                <span className="badge-primary shrink-0 font-mono">
                  {result.report.results[i]?.score ?? 0}/10
                </span>
              </div>
              <p className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs text-text-muted">
                <strong className="text-text">Your answer: </strong>
                {t.answer || "No answer provided"}
                {t.late && " (submitted after timer)"}
              </p>
              <p className="text-xs font-medium text-primary">
                {result.report.results[i]?.feedback}
              </p>
              {result.report.results[i]?.tip && (
                <p className="text-xs text-text-muted">
                  <strong className="text-text">Coach Tip: </strong>
                  {result.report.results[i].tip}
                </p>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setResult(null);
            setCurrent(null);
          }}
          className="btn"
        >
          Start Another Mock Interview
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="badge-primary">
          <Mic size={13} /> Voice & Rubric Studio
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          AI Mock Interview
        </h1>
        <p className="text-sm text-text-muted">
          Adaptive 5-question practice tailored to your verified skills and resume, with optional voice dictation.
        </p>
      </div>

      {error && (
        <div className="card border-danger/40 bg-danger/10 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {current ? (
        <QuestionCard
          key={current.number}
          current={current}
          busy={busy}
          onSubmit={(answer) => void send("PUT", { id: current.id, answer })}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card space-y-4 lg:col-span-7">
            <h2 className="font-bold">Configure Practice Session</h2>

            <label className="block text-sm font-medium">
              Target role
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input"
              >
                {ROLES.map((r) => (
                  <option key={r.name}>{r.name}</option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Interview focus
                <select
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  className="input"
                >
                  <option>Mixed Technical & Behavioral</option>
                  <option>Deep Technical</option>
                  <option>Behavioral & HR</option>
                  <option>Project Walkthrough</option>
                </select>
              </label>

              <label className="block text-sm font-medium">
                Experience level
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="input"
                >
                  <option>Intern / Fresher</option>
                  <option>Entry / Junior</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void send("POST", { role, focus, difficulty })}
              className="btn w-full py-3"
            >
              {busy ? <Spinner label="Preparing interviewer" /> : "Start 5-Question Interview"}
            </button>
          </div>

          <div className="card space-y-3 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-bold">
              <History size={17} className="text-primary" />
              <span>Past Mock Interviews</span>
            </h2>
            {history.length === 0 ? (
              <p className="text-sm text-text-muted">
                Complete your first mock interview to see score history and review detailed feedback here.
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((item, idx) => (
                  <button
                    key={item._id ?? idx}
                    type="button"
                    onClick={() => setResult(item)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-surface-muted/40 p-3 text-left transition hover:border-primary/50"
                  >
                    <div>
                      <p className="text-sm font-semibold">{item.role}</p>
                      <p className="text-xs text-text-muted">{item.focus ?? "Mixed"}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-primary">
                      <CheckCircle2 size={14} /> {item.report.total}/100
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
