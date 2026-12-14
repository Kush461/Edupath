"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  Mic,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import { SpringTabs } from "@/components/SpringTabs";
import { getProgramDuration, inferCompletedSemesters } from "@/lib/institutes";
import type { RiskPrediction, UserProfile } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [risk, setRisk] = useState<RiskPrediction | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  // Interactive What-If Simulator states
  const [simTab, setSimTab] = useState<"attendance" | "cgpa">("attendance");
  const [classesHeld, setClassesHeld] = useState(50);
  const [targetAtt, setTargetAtt] = useState(75);
  const [completedSems, setCompletedSems] = useState(0);
  const [totalSems, setTotalSems] = useState(8);
  const [targetCgpa, setTargetCgpa] = useState(8.0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/profile");
        const u = await res.json();
        if (!active) return;
        if (u?.role !== "student") {
          router.push("/login");
          return;
        }
        setUser(u);
        const progDur = getProgramDuration(u.course);
        setTotalSems(progDur.semesters);
        setCompletedSems(inferCompletedSemesters(u.course, u.cgpa));

        // Fetch student's own ML early-warning telemetry
        const rRes = await fetch("/api/predict");
        if (rRes.ok) {
          const rData = await rRes.json();
          if (active && rData && typeof rData.risk === "number") {
            setRisk(rData);
          }
        }
      } catch {
        if (active) router.push("/login");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  if (!user) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading student command center" />
      </div>
    );
  }

  const verified = user.verifiedSkills ?? [];
  const showcase = user.showcaseSkills ?? [];
  const tasksDone = (user.studyTasks ?? []).filter((t) => t.done).length;
  const tasksTotal = (user.studyTasks ?? []).length;

  // Composite readiness score across telemetry, verified skills & resume
  const academicScore =
    user.cgpa !== undefined && user.attendance !== undefined
      ? Math.min(100, Math.round((user.cgpa / 10) * 55 + (user.attendance / 100) * 45))
      : 60;
  const skillScore = Math.min(100, verified.length * 18 + (user.resume?.score ? Math.round(user.resume.score * 0.4) : 0));
  const readiness = Math.round(academicScore * 0.45 + skillScore * 0.55);

  // Attendance recovery math
  const hasAtt = typeof user.attendance === "number";
  const currentAtt = user.attendance ?? 0;
  const attendedEst = Math.round((currentAtt / 100) * classesHeld);
  const denom = 1 - targetAtt / 100;
  const neededConsecutive =
    !hasAtt || classesHeld === 0 || currentAtt >= targetAtt
      ? 0
      : denom <= 0
      ? Infinity
      : Math.max(0, Math.ceil(((targetAtt / 100) * classesHeld - attendedEst) / denom));

  // Safe bunk buffer if above target
  const maxMissable =
    hasAtt && classesHeld > 0 && currentAtt > targetAtt && targetAtt > 0
      ? Math.max(0, Math.floor((attendedEst / (targetAtt / 100)) - classesHeld))
      : 0;

  // CGPA target math (supports 0 completed semesters for newly enrolled students)
  const currentCgpa = user.cgpa ?? 0;
  const safeCompleted = Math.max(0, Math.min(totalSems - 1, completedSems));
  const remainingSems = Math.max(1, totalSems - safeCompleted);
  const requiredSgpa =
    safeCompleted === 0
      ? targetCgpa
      : (targetCgpa * totalSems - currentCgpa * safeCompleted) / remainingSems;

  async function save(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setStatus("");
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    setStatus(res.ok ? "Saved ✓" : "Could not save");
    setBusy(false);
  }

  async function toggleShowcase(skill: string) {
    if (!user) return;
    const next = showcase.includes(skill)
      ? showcase.filter((s) => s !== skill)
      : [...showcase, skill];
    setUser({ ...user, showcaseSkills: next });
    await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...user, showcaseSkills: next }),
    });
  }

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <section className="card flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-primary">
              <Sparkles size={13} /> Student Command Center
            </span>
            <span className="badge">
              <Building2 size={12} className="text-primary" /> {user.institute || "NIT Jamshedpur"}
            </span>
            {user.course && <span className="badge">{user.course}</span>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-text-muted">
            Goal: <span className="font-medium text-text">{user.goal || "Set your career goal below"}</span>
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary-soft px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Overall Readiness
            </p>
            <p className="text-xs text-text-muted">Academics + Verified Skills</p>
          </div>
          <div className="font-mono text-3xl font-extrabold text-primary">{readiness}%</div>
        </div>
      </section>

      {/* Prospective / Non-enrolled student callout */}
      {user.enrolled === false && user.attendance === undefined && (
        <section className="card flex flex-col justify-between gap-4 border-primary/40 bg-primary-soft sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-bold text-primary">
              <GraduationCap size={18} /> Prospective Applicant Mode
            </p>
            <p className="text-xs text-text-muted">
              You signed up as a prospective student for{" "}
              <strong className="text-text">{user.institute || "NIT Jamshedpur"}</strong>. Submit your admission proposal to that institute&apos;s faculty or track your review deadline on the Admissions page.
            </p>
          </div>
          <Link
            href={`/admission?institute=${encodeURIComponent(user.institute || "NIT Jamshedpur")}`}
            className="btn shrink-0"
          >
            <span>Go to Admissions</span>
            <ArrowRight size={15} />
          </Link>
        </section>
      )}

      {/* Quick Launch Action Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: "/study",
            icon: BookOpen,
            title: "Study Hub",
            meta: tasksTotal > 0 ? `${tasksDone}/${tasksTotal} tasks done` : `${user.focusMinutes ?? 0} focus mins`,
          },
          {
            href: "/resume",
            icon: FileText,
            title: "Resume Studio",
            meta: user.resume ? `ATS Score ${user.resume.score}/100` : "Upload or build PDF",
          },
          {
            href: "/career",
            icon: Compass,
            title: "Career Paths",
            meta: user.path ? `Track: ${user.path.role}` : "Explore 8 career tracks",
          },
          {
            href: "/interview",
            icon: Mic,
            title: "Mock Interview",
            meta: "Timed AI & voice prep",
          },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="card-interactive flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <item.icon size={18} />
              </span>
              <div>
                <p className="text-sm font-bold">{item.title}</p>
                <p className="text-xs text-text-muted">{item.meta}</p>
              </div>
            </div>
            <ArrowRight size={15} className="text-text-muted" />
          </Link>
        ))}
      </div>

      {/* Faculty-Verified Telemetry + Early Warning */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Attendance",
                value: user.attendance !== undefined ? `${user.attendance}%` : "-",
                warn: (user.attendance ?? 100) < 75,
                hint: "Min 75% safe",
              },
              {
                label: "CGPA",
                value: user.cgpa !== undefined ? user.cgpa.toFixed(2) : "-",
                warn: (user.cgpa ?? 10) < 6.5,
                hint: "Out of 10.0",
              },
              {
                label: "Internal Marks",
                value: user.marks !== undefined ? `${user.marks}` : "-",
                warn: (user.marks ?? 100) < 55,
                hint: "Out of 100",
              },
            ].map((m) => (
              <div key={m.label} className="card p-4 sm:p-5">
                <p className="text-xs font-medium text-text-muted">{m.label}</p>
                <p
                  className={`mt-1 font-mono text-2xl font-extrabold sm:text-3xl ${
                    m.warn ? "text-warning" : "text-primary"
                  }`}
                >
                  {m.value}
                </p>
                <p className="mt-1 text-[11px] text-text-muted">{m.hint} · faculty record</p>
              </div>
            ))}
          </div>

          {/* Early warning & ML recommendations */}
          <div className="card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <TrendingUp size={18} className="text-primary" />
                <span>Academic Health & ML Insights</span>
              </h2>
              {risk && (
                <span
                  className={`badge font-semibold ${
                    risk.level === "High"
                      ? "border-danger/40 bg-danger/10 text-danger"
                      : risk.level === "Medium"
                      ? "border-warning/40 bg-warning/10 text-warning"
                      : "border-success/40 bg-success/10 text-success"
                  }`}
                >
                  {risk.level === "Low" ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  {risk.level} Risk · {risk.risk}%
                </span>
              )}
            </div>

            {risk ? (
              <div className="space-y-3 text-sm">
                {risk.reasons.length > 0 && (
                  <ul className="space-y-1 text-text-muted">
                    {risk.reasons.map((r) => (
                      <li key={r} className="flex items-center gap-2 text-warning">
                        <AlertTriangle size={14} className="shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {risk.recommendations && (
                  <div className="rounded-xl border border-border bg-surface-muted/60 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Recommended Next Steps
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-text">
                      {risk.recommendations.map((rec) => (
                        <li key={rec}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-text-muted">
                Start the Python ML service on port 8000 to view real-time academic risk analysis and factor drivers.
              </p>
            )}
          </div>
        </div>

        {/* Interactive What-If Academic Simulator */}
        <div className="card flex flex-col justify-between space-y-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-bold">
                <Calculator size={18} className="text-primary" />
                <span>What-If Simulator</span>
              </h2>
              <SpringTabs
                layoutId="sim-tab-pill"
                ariaLabel="What-If simulator mode"
                size="sm"
                value={simTab}
                onChange={setSimTab}
                options={[
                  { id: "attendance", label: "Attendance" },
                  { id: "cgpa", label: "CGPA Target" },
                ]}
              />
            </div>

            {simTab === "attendance" ? (
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-xs text-text-muted">
                  {hasAtt
                    ? `Based on your current attendance (${currentAtt}%), estimate how many classes you must attend or can miss.`
                    : "Attendance not logged yet — once classes begin, track your safety buffer against the 75% threshold."}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium">
                    Total classes held so far
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={classesHeld}
                      onChange={(e) => setClassesHeld(Math.max(0, Number(e.target.value) || 0))}
                      className="input"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Target attendance %
                    <input
                      type="number"
                      min={50}
                      max={99}
                      value={targetAtt}
                      onChange={(e) => setTargetAtt(Math.min(99, Math.max(50, Number(e.target.value) || 50)))}
                      className="input"
                    />
                  </label>
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary-soft p-3.5 text-xs">
                  {!hasAtt || classesHeld === 0 ? (
                    <p>
                      Starting fresh (0 classes held). Attend at least{" "}
                      <strong className="font-mono text-base text-primary">{targetAtt}%</strong> of upcoming lectures to stay in the safe zone.
                    </p>
                  ) : currentAtt < targetAtt ? (
                    <p>
                      You need{" "}
                      <strong className="font-mono text-base text-primary">
                        {Number.isFinite(neededConsecutive) ? neededConsecutive : "∞"}
                      </strong>{" "}
                      consecutive classes attended to raise {currentAtt}% up to {targetAtt}%.
                    </p>
                  ) : (
                    <p>
                      You are above {targetAtt}%. You have a safety buffer of{" "}
                      <strong className="font-mono text-base text-primary">{maxMissable}</strong>{" "}
                      classes before dropping below {targetAtt}%.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-text-muted">
                    {safeCompleted === 0
                      ? `Starting fresh (0 completed sems): plan across ${totalSems} sems (${totalSems / 2} yrs).`
                      : `From ${currentCgpa} CGPA across ${totalSems} sems (${totalSems / 2} yrs).`}
                  </p>
                  <div className="flex flex-wrap gap-1 text-[11px]">
                    {[
                      { label: "B.Tech (4y)", sems: 8 },
                      { label: "BCA (3y)", sems: 6 },
                      { label: "MCA/M.Tech (2y)", sems: 4 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setTotalSems(p.sems);
                          if (completedSems >= p.sems) setCompletedSems(Math.max(0, p.sems - 1));
                        }}
                        className={`cursor-pointer rounded-full border px-2 py-0.5 font-medium transition ${
                          totalSems === p.sems
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border text-text-muted hover:text-text"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-xs font-medium">
                    Done sems
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, totalSems - 1)}
                      value={safeCompleted}
                      onChange={(e) =>
                        setCompletedSems(
                          Math.max(0, Math.min(totalSems - 1, Number(e.target.value) || 0))
                        )
                      }
                      className="input"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Total sems
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={totalSems}
                      onChange={(e) => {
                        const nextTotal = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                        setTotalSems(nextTotal);
                        if (completedSems >= nextTotal) {
                          setCompletedSems(Math.max(0, nextTotal - 1));
                        }
                      }}
                      className="input"
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Goal CGPA
                    <input
                      type="number"
                      step="0.1"
                      min={4}
                      max={10}
                      value={targetCgpa}
                      onChange={(e) =>
                        setTargetCgpa(Math.min(10, Math.max(4, Number(e.target.value) || 4)))
                      }
                      className="input"
                    />
                  </label>
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary-soft p-3.5 text-xs">
                  {requiredSgpa > 10 ? (
                    <p className="text-warning">
                      Reaching {targetCgpa} requires {requiredSgpa.toFixed(2)} SGPA (&gt;10.0). Try adjusting your target or total semesters.
                    </p>
                  ) : safeCompleted === 0 ? (
                    <p>
                      With 0 semesters completed, aim for an average SGPA of{" "}
                      <strong className="font-mono text-base text-primary">
                        {targetCgpa.toFixed(2)}
                      </strong>{" "}
                      across all {totalSems} semesters to graduate at {targetCgpa}.
                    </p>
                  ) : (
                    <p>
                      Maintain an average SGPA of{" "}
                      <strong className="font-mono text-base text-primary">
                        {Math.max(0, requiredSgpa).toFixed(2)}
                      </strong>{" "}
                      across your remaining {remainingSems} semester{remainingSems > 1 ? "s" : ""} to graduate at {targetCgpa}.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Verified Skills Portfolio */}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-bold">
              <Award size={18} className="text-primary" />
              <span>Verified Skills & Showcase</span>
            </h2>
            <p className="text-xs text-text-muted">
              Verified skills are earned via timed checks. Click any verified badge to pin or unpin it on your showcase.
            </p>
          </div>
          <Link href="/career" className="btn-secondary text-xs">
            <ShieldCheck size={14} /> Verify more skills
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {verified.map((s) => {
            const pinned = showcase.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleShowcase(s)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  pinned
                    ? "border-primary bg-primary text-on-primary shadow-sm"
                    : "border-primary/40 bg-primary-soft text-primary hover:border-primary"
                }`}
              >
                <CheckCircle2 size={13} />
                <span>{s}</span>
                <span className="opacity-75">{pinned ? "· Pinned" : "· Pin"}</span>
              </button>
            );
          })}
          {verified.length === 0 && (
            <p className="text-sm text-text-muted">
              No skills verified yet. Head to Careers or Resume Analyzer to take a quick 5-question check!
            </p>
          )}
        </div>
      </section>

      {/* Profile Editor Form */}
      <form onSubmit={save} className="card space-y-4">
        <h2 className="font-bold">Profile & Career Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Full name
            <input
              value={user.name ?? ""}
              onChange={(e) => setUser({ ...user, name: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-sm font-medium">
            Course & year
            <input
              value={user.course ?? ""}
              placeholder="e.g. B.Tech CSE · 3rd Year"
              onChange={(e) => setUser({ ...user, course: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-sm font-medium">
            Claimed skills (comma separated)
            <input
              value={user.skills ?? ""}
              placeholder="React, Python, SQL, Docker"
              onChange={(e) => setUser({ ...user, skills: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-sm font-medium">
            Career goal
            <input
              value={user.goal ?? ""}
              placeholder="e.g. Full Stack Developer"
              onChange={(e) => setUser({ ...user, goal: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-sm font-medium">
            GitHub URL
            <input
              value={user.github ?? ""}
              placeholder="https://github.com/username"
              onChange={(e) => setUser({ ...user, github: e.target.value })}
              className="input"
            />
          </label>
          <label className="text-sm font-medium">
            LinkedIn URL
            <input
              value={user.linkedin ?? ""}
              placeholder="https://linkedin.com/in/username"
              onChange={(e) => setUser({ ...user, linkedin: e.target.value })}
              className="input"
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button disabled={busy} className="btn">
            {busy ? <Spinner label="Saving" /> : "Save changes"}
          </button>
          {status && <span className="text-sm font-medium text-primary">{status}</span>}
        </div>
      </form>
    </div>
  );
}
