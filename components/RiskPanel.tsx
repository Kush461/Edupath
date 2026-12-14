"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Download, TrendingUp } from "lucide-react";
import Spinner from "./Spinner";
import type { RiskPrediction } from "@/lib/types";

const levelStyle: Record<string, string> = {
  High: "border-danger/40 bg-danger/10 text-danger",
  Medium: "border-warning/40 bg-warning/10 text-warning",
  Low: "border-success/40 bg-success/10 text-success",
};

export default function RiskPanel() {
  const [rows, setRows] = useState<RiskPrediction[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/predict");
      const data = await res.json();
      if (res.ok) setRows(data);
      else setError(data.error || "Prediction failed");
    } catch {
      setError("Could not reach ML service.");
    }
    setBusy(false);
  }

  function exportCsv() {
    if (rows.length === 0) return;
    const header = ["Name", "Email", "Risk %", "Level", "Reasons"].join(",");
    const lines = rows.map((r) =>
      [
        `"${r.name ?? ""}"`,
        `"${r.email ?? ""}"`,
        r.risk,
        r.level,
        `"${r.reasons.join("; ")}"`,
      ].join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "edupath-risk-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const highCount = rows.filter((r) => r.level === "High").length;
  const medCount = rows.filter((r) => r.level === "Medium").length;

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold">
            <TrendingUp size={18} className="text-primary" />
            <span>ML Performance Early-Warning System</span>
          </h2>
          <p className="text-xs text-text-muted">
            Calibrated logistic regression model with attendance-marks interaction analysis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {rows.length > 0 && (
            <button type="button" onClick={exportCsv} className="btn-secondary text-xs">
              <Download size={14} /> Export CSV
            </button>
          )}
          <button type="button" onClick={run} disabled={busy} className="btn">
            {busy ? <Spinner label="Analyzing Cohort" /> : "Run Cohort Prediction"}
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="badge">Analyzed: {rows.length}</span>
            <span className="badge border-danger/40 bg-danger/10 text-danger">
              High Risk: {highCount}
            </span>
            <span className="badge border-warning/40 bg-warning/10 text-warning">
              Medium Risk: {medCount}
            </span>
          </div>

          <div className="space-y-2.5">
            {rows.map((r) => (
              <div
                key={r.email}
                className="rounded-xl border border-border bg-surface-muted/30 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {r.name}{" "}
                      <span className="font-mono text-xs font-normal text-text-muted">
                        ({r.email})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-text-muted">
                      {r.reasons.join(" · ") || "All academic indicators within healthy benchmarks"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold ${
                      levelStyle[r.level] ?? ""
                    }`}
                  >
                    {r.level === "Low" ? (
                      <CheckCircle2 size={13} />
                    ) : (
                      <AlertTriangle size={13} />
                    )}
                    {r.level} · {r.risk}%
                  </span>
                </div>

                {r.drivers && (
                  <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-text-muted">
                    <span>
                      Pressure shares → Attendance:{" "}
                      <strong className="text-text">{r.drivers.attendance}%</strong>
                    </span>
                    <span>
                      CGPA: <strong className="text-text">{r.drivers.cgpa}%</strong>
                    </span>
                    <span>
                      Marks: <strong className="text-text">{r.drivers.marks}%</strong>
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[11px] text-text-muted">
        Demo model trained on synthetic academic cohort data. Intended as an early advising signal, not an automated decision.
      </p>
    </div>
  );
}
