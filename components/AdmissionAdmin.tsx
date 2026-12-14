"use client";
import { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  Building2,
  CheckCircle2,
  Clock,
  MessageSquareReply,
  Save,
  XCircle,
} from "lucide-react";

type QuestionRow = { _id: string; question: string };
type ApplicationRow = {
  _id: string;
  refId: string;
  institute: string;
  name: string;
  email: string;
  phone?: string;
  program: string;
  percentage: number;
  examName?: string;
  examValue?: number | null;
  eligible: boolean;
  status: "Pending Review" | "Accepted" | "Rejected";
  decisionNote?: string;
  deadlineAt?: string;
  note?: string;
};
type AdmissionSettings = {
  institute: string;
  location?: string;
  cycle?: string;
  dates?: string;
  responseWindowDays?: number;
  info?: string;
  courses: string;
  questions?: QuestionRow[];
};

function deadlineLabel(iso?: string) {
  if (!iso) return { text: "No deadline", expired: false, urgent: false };
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return { text: "Deadline passed", expired: true, urgent: true };
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  return {
    text: `${days}d ${hours}h left (Due ${new Date(iso).toLocaleDateString()})`,
    expired: false,
    urgent: ms < 48 * 3600 * 1000,
  };
}

export default function AdmissionAdmin() {
  const [data, setData] = useState<AdmissionSettings | null>(null);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    const [admRes, appRes] = await Promise.all([
      fetch("/api/admission"),
      fetch("/api/admission/apply"),
    ]);
    if (admRes.ok) setData(await admRes.json());
    if (appRes.ok) {
      const a = await appRes.json();
      setApplications(a.applications ?? []);
    }
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => void load());
    return () => cancelAnimationFrame(id);
  }, [load]);

  if (!data) return null;

  async function save() {
    if (!data) return;
    setStatus("");
    const res = await fetch("/api/admission", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setStatus(res.ok ? "Saved ✓" : "Could not save");
  }

  async function decide(id: string, decision: "Accepted" | "Rejected") {
    setActionError("");
    const res = await fetch("/api/admission/apply", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status: decision,
        decisionNote: remarks[id] ?? "",
      }),
    });
    const out = await res.json();
    if (!res.ok) {
      setActionError(out.error || "Could not update proposal");
      return;
    }
    window.dispatchEvent(new Event("edupath:auth-change"));
    await load();
  }

  const pendingApps = applications.filter((a) => a.status === "Pending Review");

  return (
    <div className="space-y-6">
      {/* Incoming Admission Proposals for this Institute Only */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-bold">
              <BellRing size={18} className="text-primary" />
              <span>Incoming Admission Proposals · {data.institute}</span>
            </h2>
            <p className="text-xs text-text-muted">
              Only proposals addressed to {data.institute} appear here. Accept or reject before the decision deadline expires.
            </p>
          </div>
          {pendingApps.length > 0 && (
            <span className="badge border-warning/40 bg-warning/10 font-bold text-warning">
              {pendingApps.length} pending decision
            </span>
          )}
        </div>

        {actionError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-medium text-danger">
            {actionError}
          </p>
        )}

        {applications.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-text-muted">
            No admission proposals have been submitted to {data.institute} yet.
          </p>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => {
              const dl = deadlineLabel(app.deadlineAt);
              const isPending = app.status === "Pending Review";
              return (
                <div
                  key={app._id}
                  className="space-y-3 rounded-2xl border border-border bg-surface-muted/30 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-bold">
                        {app.name} · <span className="text-primary">{app.program}</span>{" "}
                        <span className="font-mono text-xs font-normal text-text-muted">
                          ({app.refId})
                        </span>
                      </p>
                      <p className="text-text-muted">
                        {app.email}
                        {app.phone ? ` · ${app.phone}` : ""} · 12th:{" "}
                        <strong className="text-text">{app.percentage}%</strong>
                        {app.examValue ? (
                          <>
                            {" · "}
                            {app.examName ?? "Exam"}:{" "}
                            <strong className="text-text">{app.examValue.toLocaleString()}</strong>
                          </>
                        ) : null}{" "}
                        ({app.eligible ? "Eligible" : "Below cutoff"})
                      </p>
                      {app.note && (
                        <p className="italic text-text-muted">&ldquo;{app.note}&rdquo;</p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`badge font-bold ${
                          app.status === "Accepted"
                            ? "border-success/40 bg-success/10 text-success"
                            : app.status === "Rejected"
                            ? "border-danger/40 bg-danger/10 text-danger"
                            : "border-warning/40 bg-warning/10 text-warning"
                        }`}
                      >
                        {app.status}
                      </span>
                      {isPending && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            dl.expired || dl.urgent ? "text-danger" : "text-text-muted"
                          }`}
                        >
                          <Clock size={12} /> {dl.text}
                        </span>
                      )}
                    </div>
                  </div>

                  {isPending ? (
                    <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row sm:items-center">
                      <input
                        value={remarks[app._id] ?? ""}
                        onChange={(e) =>
                          setRemarks((prev) => ({ ...prev, [app._id]: e.target.value }))
                        }
                        placeholder="Optional remark (e.g. Counseling slot / missing doc note)"
                        disabled={dl.expired}
                        className="input mt-0 flex-1"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={dl.expired}
                          onClick={() => void decide(app._id, "Accepted")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-success px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <CheckCircle2 size={14} /> Accept
                        </button>
                        <button
                          type="button"
                          disabled={dl.expired}
                          onClick={() => void decide(app._id, "Rejected")}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-danger px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    app.decisionNote && (
                      <p className="text-[11px] text-text-muted">
                        <strong>Decision remark:</strong> {app.decisionNote}
                      </p>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Institute Admissions Prospectus & Settings */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-bold">
              <Building2 size={18} className="text-primary" />
              <span>{data.institute} Prospectus & Settings</span>
            </h2>
            <p className="text-xs text-text-muted">
              Applicants selecting {data.institute} on /admission see these details and cutoffs.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Campus & Accreditation
            <input
              value={data.location ?? ""}
              onChange={(e) => setData({ ...data, location: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-xs font-medium">
            Intake Cycle
            <input
              value={data.cycle ?? ""}
              onChange={(e) => setData({ ...data, cycle: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-xs font-medium">
            Key Application Dates
            <input
              value={data.dates ?? ""}
              onChange={(e) => setData({ ...data, dates: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-xs font-medium">
            Faculty Decision Deadline (Days after submission)
            <input
              type="number"
              min={1}
              max={30}
              value={data.responseWindowDays ?? 7}
              onChange={(e) =>
                setData({ ...data, responseWindowDays: Number(e.target.value) })
              }
              className="input"
            />
          </label>
        </div>

        <label className="block text-xs font-medium">
          Official Admissions Info & Fee Prospectus
          <textarea
            rows={4}
            value={data.info ?? ""}
            onChange={(e) => setData({ ...data, info: e.target.value })}
            className="input"
          />
        </label>

        <label className="block text-xs font-medium">
          Courses & Past-Year Cutoffs (e.g. B.Tech CSE | JEE Main Rank &lt;= 8902 | Min 12th: 75%)
          <textarea
            rows={4}
            value={data.courses}
            onChange={(e) => setData({ ...data, courses: e.target.value })}
            className="input font-mono text-xs"
          />
        </label>

        <div className="flex items-center gap-3">
          <button type="button" onClick={save} className="btn">
            <Save size={15} /> Save {data.institute} Settings
          </button>
          {status && <span className="text-sm font-medium text-primary">{status}</span>}
        </div>

        {data.questions && data.questions.length > 0 && (
          <div className="space-y-3 border-t border-border pt-4">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <MessageSquareReply size={16} className="text-primary" />
              <span>Unanswered Questions for {data.institute} ({data.questions.length})</span>
            </h3>
            {data.questions.map((q) => (
              <form
                key={q._id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-surface-muted/30 p-3 sm:flex-row sm:items-end"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const answer = new FormData(e.currentTarget).get("answer");
                  const res = await fetch("/api/questions", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: q._id, answer }),
                  });
                  if (res.ok) {
                    window.dispatchEvent(new Event("edupath:auth-change"));
                    await load();
                  }
                }}
              >
                <label className="flex-1 text-xs font-semibold">
                  {q.question}
                  <input
                    name="answer"
                    required
                    placeholder="Write official answer..."
                    className="input"
                  />
                </label>
                <button className="btn shrink-0">Reply & Publish</button>
              </form>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
