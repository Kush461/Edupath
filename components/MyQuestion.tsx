"use client";
import { useEffect, useState } from "react";
import { Clock, CheckCircle2 } from "lucide-react";

type QuestionItem = {
  _id: string;
  question: string;
  answer?: string;
};

export default function MyQuestions() {
  const [mine, setMine] = useState<QuestionItem[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await (await fetch("/api/questions")).json();
        if (!active) return;
        setMine(data.mine ?? []);
        if (data.count > 0) await fetch("/api/questions", { method: "PATCH" });
      } catch {
        // ignore transient network errors
      }
    }
    void load();
    const t = setInterval(() => void load(), 15000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  if (mine.length === 0) return null;

  return (
    <div className="card space-y-3">
      <h2 className="font-bold">Escalated Questions to Admissions Team</h2>
      <div className="space-y-2.5">
        {mine.map((q) => (
          <div
            key={q._id}
            className="rounded-xl border border-border bg-surface-muted/30 p-3.5 text-sm"
          >
            <p className="font-semibold">{q.question}</p>
            <p
              className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                q.answer ? "font-medium text-primary" : "text-text-muted"
              }`}
            >
              {q.answer ? <CheckCircle2 size={14} /> : <Clock size={14} />}
              <span>{q.answer ?? "Waiting for admissions team reply..."}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
