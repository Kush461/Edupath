"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  FileCheck2,
  GraduationCap,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  XCircle,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import MyQuestions from "@/components/MyQuestion";
import InstitutePicker from "@/components/InstitutePicker";
import {
  ALL_INDIA_COLLEGES,
  getAdmissionCycle,
  getProgramDuration,
  parseCoursesText,
  type CourseCutoff,
  type ExamType,
} from "@/lib/institutes";

type Viewer = {
  role?: "student" | "faculty";
  enrolled?: boolean;
  institute?: string;
  name?: string;
  email?: string;
};

type ApplicationItem = {
  _id?: string;
  refId: string;
  institute: string;
  name: string;
  email: string;
  program: string;
  percentage: number;
  examName?: string;
  examValue?: number | null;
  cutoffRule?: string;
  eligible: boolean;
  status: "Pending Review" | "Accepted" | "Rejected";
  decisionNote?: string;
  deadlineAt?: string;
  submittedAt: string;
};

const FEATURED_COLLEGES = [
  "NIT Jamshedpur",
  "IIT Bombay",
  "IIT Delhi",
  "NIT Trichy (Tiruchirappalli)",
  "NIT Surathkal (Karnataka)",
  "BITS Pilani",
];

const QUICK_PROMPTS = [
  "What is the annual tuition fee per program?",
  "What are the hostel and mess fees?",
  "What documents are needed for verification?",
  "When do applications open and close?",
];

const REQUIRED_DOCS = [
  "10th Board Marksheet",
  "12th Board Marksheet / Provisional",
  "Government Photo ID (Aadhaar / Passport)",
  "Transfer / Migration Certificate",
  "2 Passport-Size Photographs",
];

function formatDeadline(iso?: string) {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Decision deadline passed";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  return `${days}d ${hours}h left for faculty decision`;
}

const DEFAULT_CYCLE = getAdmissionCycle();

export default function AdmissionPage() {
  const [institutes, setInstitutes] = useState<string[]>(ALL_INDIA_COLLEGES);
  const [selectedInstitute, setSelectedInstitute] = useState("NIT Jamshedpur");
  const [otherSelected, setOtherSelected] = useState(false);
  const [customInstitute, setCustomInstitute] = useState("");
  const [location, setLocation] = useState("");
  const [cycle, setCycle] = useState(DEFAULT_CYCLE.cycleLabel);
  const [dates, setDates] = useState(DEFAULT_CYCLE.datesSummary);
  const [sessionStarts, setSessionStarts] = useState(DEFAULT_CYCLE.sessionStartLabel);
  const [enrollmentOpen, setEnrollmentOpen] = useState(DEFAULT_CYCLE.isOpen);
  const [responseWindowDays, setResponseWindowDays] = useState(7);
  const [info, setInfo] = useState("");
  const [courses, setCourses] = useState<CourseCutoff[]>([]);

  // Eligibility & Documents
  const [marks, setMarks] = useState("");
  const [examType, setExamType] = useState<ExamType>("JEE Main");
  const [examInput, setExamInput] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  // Pre-Application form
  const [appName, setAppName] = useState("");
  const [appEmail, setAppEmail] = useState("");
  const [appPhone, setAppPhone] = useState("");
  const [appProgram, setAppProgram] = useState("");
  const [appNote, setAppNote] = useState("");
  const [appBusy, setAppBusy] = useState(false);
  const [appMsg, setAppMsg] = useState("");
  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  // AI Assistant
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState<{ q: string; a: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<Viewer | null>(null);

  const loadInstitute = useCallback(async (inst?: string) => {
    const query = inst ? `?institute=${encodeURIComponent(inst)}` : "";
    const res = await fetch(`/api/admission${query}`);
    const d = await res.json();
    if (Array.isArray(d.institutes)) setInstitutes(d.institutes);
    setSelectedInstitute(d.institute || inst || "NIT Jamshedpur");
    setLocation(d.location || "");
    setCycle(d.cycle || DEFAULT_CYCLE.cycleLabel);
    setDates(d.dates || DEFAULT_CYCLE.datesSummary);
    setSessionStarts(d.sessionStarts || DEFAULT_CYCLE.sessionStartLabel);
    setEnrollmentOpen(typeof d.enrollmentOpen === "boolean" ? d.enrollmentOpen : DEFAULT_CYCLE.isOpen);
    setResponseWindowDays(Number(d.responseWindowDays ?? 7));
    setInfo(d.info || "");
    const parsed = parseCoursesText(String(d.courses ?? ""));
    setCourses(parsed);
    setAppProgram(parsed[0]?.name ?? "");
    if (parsed[0]?.exam) {
      setExamType(parsed[0].exam);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    try {
      const res = await fetch("/api/admission/apply");
      if (res.ok) {
        const d = await res.json();
        setApplications(d.applications ?? []);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramInst = params.get("institute") ?? undefined;
    const raf = requestAnimationFrame(() => {
      void loadInstitute(paramInst);
      void loadApplications();
      fetch("/api/profile")
        .then((r) => r.json())
        .then((u) => {
          if (u?.role) {
            setViewer(u);
          }
          if (u?.role === "student") {
            setAppName((prev) => prev || u.name || "");
            setAppEmail((prev) => prev || u.email || "");
          }
        })
        .catch(() => {});
    });
    return () => cancelAnimationFrame(raf);
  }, [loadInstitute, loadApplications]);

  const targetInst = otherSelected
    ? customInstitute.trim() || selectedInstitute
    : selectedInstitute;

  useEffect(() => {
    if (!otherSelected) return;
    const trimmed = customInstitute.trim();
    if (trimmed.length < 3) return;
    const t = setTimeout(() => {
      void loadInstitute(trimmed);
    }, 350);
    return () => clearTimeout(t);
  }, [otherSelected, customInstitute, loadInstitute]);

    async function askQuestion(qText: string) {
    const clean = qText.trim();
    if (!clean || busy) return;
    setBusy(true);
    let answer = "Something went wrong. Please try again.";
    try {
      const res = await fetch("/api/admission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: clean, institute: targetInst }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      answer = data.answer || data.error || answer;
    } catch {
      // keep the error message
    }
    setChat((c) => [...c, { q: clean, a: answer }]);
    setQuestion("");
    setBusy(false);
  }

  async function submitApplication(e: React.SyntheticEvent) {
    e.preventDefault();
    setAppBusy(true);
    setAppMsg("");
    try {
      const res = await fetch("/api/admission/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: appName,
          email: appEmail,
          phone: appPhone,
          institute: targetInst,
          program: appProgram,
          percentage: marks === "" ? 0 : Number(marks),
          examName: examType,
          examValue: examInput === "" ? null : Number(examInput),
          note: appNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppMsg(data.error || "Could not submit proposal.");
      } else {
        setAppMsg(
          `Admission proposal sent to ${targetInst} faculty! Reference ID: ${data.application.refId}`
        );
        setAppNote("");
        await loadApplications();
      }
    } catch {
      setAppMsg("Network error submitting proposal.");
    }
    setAppBusy(false);
  }

  function jumpToApply(programName: string) {
    setAppProgram(programName);
    document.getElementById("apply-form")?.scrollIntoView({ behavior: "smooth" });
  }

  const pct = marks === "" ? null : Number(marks);
  const examVal = examInput === "" ? null : Number(examInput);
  const docsReadyCount = Object.values(checkedDocs).filter(Boolean).length;
  const isEnrolledStudent = viewer?.role === "student" && viewer?.enrolled !== false;
  const isFaculty = viewer?.role === "faculty";
  const canApply = !isEnrolledStudent && !isFaculty;

  return (
    <div className="space-y-6">
      {/* Institution Selector & Context Banner */}
      <section className="hero-mesh relative rounded-3xl border border-[#1e3b49] p-6 text-white shadow-lg sm:p-8">
        <div
          aria-hidden="true"
          className="bg-grid-pattern pointer-events-none absolute inset-0 overflow-hidden rounded-3xl opacity-15"
        />
        <div className="relative space-y-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00ed64]/40 bg-[#00ed64]/15 px-3 py-1 font-semibold text-[#00ed64]">
                  <GraduationCap size={14} /> All-India Admissions Hub · {cycle || "Admissions Portal"}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold ${
                    enrollmentOpen
                      ? "border-[#00ed64]/40 bg-[#00ed64]/10 text-[#6ee7b7]"
                      : "border-amber-400/40 bg-amber-400/10 text-amber-300"
                  }`}
                >
                  {enrollmentOpen ? `Dec–May Enrollment Open · Starts ${sessionStarts}` : "Enrollment Opens Dec 1"}
                </span>
                {location && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white/90">
                    <MapPin size={13} /> {location}
                  </span>
                )}
              </div>

              <div>
                <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  <Building2 size={26} className="shrink-0 text-[#00ed64]" />
                  <span>{targetInst} Admissions</span>
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-white/85">
                  {dates && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={15} className="text-[#00ed64]" />
                      <span>{dates}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6ee7b7]">
                    <Clock size={14} />
                    <span>
                      Faculty decision deadline: {responseWindowDays} days from submission
                    </span>
                  </span>
                </div>
              </div>

              {/* Quick-switch featured colleges so guests immediately see multiple NITs/IITs/BITS */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                <span className="mr-1 text-[11px] font-semibold text-white/70">
                  Popular colleges:
                </span>
                {FEATURED_COLLEGES.map((col) => {
                  const active = !otherSelected && selectedInstitute === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => {
                        setOtherSelected(false);
                        setChat([]);
                        void loadInstitute(col);
                      }}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? "border-[#00ed64] bg-[#00ed64] text-[#001e2b]"
                          : "border-white/20 bg-white/10 text-white/85 hover:border-[#00ed64]/60 hover:bg-white/15"
                      }`}
                    >
                      {col.replace(" (Tiruchirappalli)", "").replace(" (Karnataka)", "")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full rounded-2xl border border-white/15 bg-[#001824]/75 p-3 lg:w-80">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#00ed64]">
                Browse 58+ NITs, IITs, BITS & Others
              </p>
              <InstitutePicker
                darkSurface
                value={selectedInstitute}
                extraInstitutes={institutes}
                otherSelected={otherSelected}
                onChange={(inst) => {
                  setOtherSelected(false);
                  setChat([]);
                  void loadInstitute(inst);
                }}
                onSelectOther={() => {
                  setOtherSelected(true);
                  setChat([]);
                }}
                customValue={customInstitute}
                onCustomChange={(val) => {
                  setCustomInstitute(val);
                }}
              />
            </div>
          </div>

          <div className="grid gap-2.5 pt-1 sm:grid-cols-4">
            {[
              ["1. Pick Institute", `Viewing ${targetInst} cutoffs`],
              ["2. Check Rank & 12th", "Past-year JoSAA / BITSAT / NIMCET"],
              ["3. Send Proposal", `Routes only to ${targetInst} faculty`],
              ["4. Track Decision", `Faculty accepts/rejects within ${responseWindowDays}d`],
            ].map(([title, sub]) => (
              <div
                key={title}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 backdrop-blur-sm"
              >
                <p className="text-xs font-bold text-[#00ed64]">{title}</p>
                <p className="mt-0.5 text-[11px] text-white/75">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eligibility Matrix + Prospectus / Document Checklist */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="card space-y-4 lg:col-span-6">
          <div>
            <h2 className="font-bold">1. {targetInst} Cutoffs (JoSAA / BITSAT / NIMCET 2025)</h2>
            <p className="text-xs text-text-muted">
              Enter your 12th % and entrance rank/score to check real past-year General/Open closing benchmarks.
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <label className="text-xs font-medium sm:col-span-4">
              12th Board %
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                placeholder="e.g. 84.5"
                className="input"
              />
            </label>
            <label className="text-xs font-medium sm:col-span-4">
              Entrance Exam
              <select
                value={examType}
                onChange={(e) => {
                  setExamType(e.target.value as ExamType);
                  setExamInput("");
                }}
                className="input"
              >
                <option value="JEE Main">JEE Main (CRL Rank)</option>
                <option value="JEE Advanced">JEE Advanced (CRL Rank)</option>
                <option value="BITSAT">BITSAT (Score / 390)</option>
                <option value="NIMCET">NIMCET (Rank)</option>
                <option value="GATE">GATE (Score / 1000)</option>
                <option value="12th Board">12th Board % Only</option>
              </select>
            </label>
            <label className="text-xs font-medium sm:col-span-4">
              {examType === "BITSAT"
                ? "BITSAT Score (/390)"
                : examType === "GATE"
                ? "GATE Score (/1000)"
                : examType === "12th Board"
                ? "No Exam Required"
                : `${examType} Rank`}
              <input
                type="number"
                min="1"
                max={examType === "BITSAT" ? 390 : examType === "GATE" ? 1000 : 1500000}
                disabled={examType === "12th Board"}
                value={examInput}
                onChange={(e) => setExamInput(e.target.value)}
                placeholder={
                  examType === "BITSAT"
                    ? "e.g. 295"
                    : examType === "GATE"
                    ? "e.g. 640"
                    : "e.g. 7840"
                }
                className="input"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-text-muted">
              Showing {courses.filter((c) => c.name.toLowerCase().includes(branchFilter.trim().toLowerCase())).length} of {courses.length} branches
            </span>
            <input
              type="search"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              placeholder="Filter branch (e.g. CSE, Civil, MCA)..."
              className="w-52 rounded-full border border-border bg-bg px-3 py-1 text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {courses
              .filter((c) =>
                !branchFilter.trim() ||
                c.name.toLowerCase().includes(branchFilter.trim().toLowerCase())
              )
              .map((c) => {
              const dur = getProgramDuration(c.name);
              const boardOk = pct === null ? null : pct >= c.min12th;
              const matchingExam = c.metric === "percent" || c.exam === examType;

              let statusText = "";
              let isEligible: boolean | null = null;

              if (pct !== null && !boardOk) {
                isEligible = false;
                statusText = `12th < ${c.min12th}%`;
              } else if (c.metric === "percent") {
                if (pct !== null) {
                  isEligible = pct >= c.cutoff;
                  statusText = isEligible ? "Eligible" : `Need +${(c.cutoff - pct).toFixed(1)}%`;
                }
              } else if (matchingExam && examVal !== null && pct !== null) {
                if (c.metric === "rank") {
                  isEligible = examVal <= c.cutoff;
                  const diff = Math.abs(c.cutoff - examVal);
                  statusText = isEligible
                    ? `Eligible (within ${diff.toLocaleString()} ranks)`
                    : `Rank gap: +${diff.toLocaleString()}`;
                } else {
                  isEligible = examVal >= c.cutoff;
                  const diff = Math.abs(examVal - c.cutoff);
                  statusText = isEligible
                    ? `Eligible (+${diff} above cutoff)`
                    : `Need +${diff} marks`;
                }
              } else if (pct !== null && boardOk) {
                statusText = `Board OK · Enter ${c.exam}`;
              }

              return (
                <div
                  key={c.name}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-sm transition ${
                    isEligible === null
                      ? "border-border bg-surface-muted/30"
                      : isEligible
                      ? "border-success/40 bg-success/10"
                      : "border-danger/35 bg-danger/5"
                  }`}
                >
                  <div>
                    <p className="font-bold">
                      {c.name}{" "}
                      <span className="font-mono text-xs font-normal text-text-muted">
                        · {dur.label}
                      </span>
                    </p>
                    <p className="font-mono text-xs text-text-muted">
                      {c.displayRule} · Min 12th: {c.min12th}%
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {statusText && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          isEligible === true
                            ? "text-success"
                            : isEligible === false
                            ? "text-danger"
                            : "text-primary"
                        }`}
                      >
                        {isEligible === true && <CheckCircle2 size={15} />}
                        {isEligible === false && <XCircle size={15} />}
                        <span>{statusText}</span>
                      </span>
                    )}
                    {canApply && (
                      <button
                        type="button"
                        onClick={() => {
                          setExamType(c.exam);
                          jumpToApply(c.name);
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Official Prospectus & Document Readiness */}
        <section className="card space-y-4 lg:col-span-6">
          <div>
            <h2 className="flex items-center gap-2 font-bold">
              <FileCheck2 size={18} className="text-primary" />
              <span>{targetInst} Prospectus & Documents</span>
            </h2>
            <p className="mt-1.5 rounded-xl border border-border bg-surface-muted/40 p-3.5 text-xs leading-relaxed text-text-muted">
              {info || "Loading official institute details..."}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Document Readiness Checklist</span>
              <span className="font-mono text-primary">
                {docsReadyCount}/{REQUIRED_DOCS.length} ready
              </span>
            </div>
            <div className="grid gap-1.5">
              {REQUIRED_DOCS.map((doc) => {
                const checked = !!checkedDocs[doc];
                return (
                  <button
                    key={doc}
                    type="button"
                    onClick={() =>
                      setCheckedDocs((prev) => ({ ...prev, [doc]: !prev[doc] }))
                    }
                    className={`flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/70 bg-surface px-3 py-2 text-left text-xs transition hover:border-primary/40 ${
                      checked ? "opacity-70 line-through" : ""
                    }`}
                  >
                    {checked ? (
                      <CheckSquare size={16} className="shrink-0 text-primary" />
                    ) : (
                      <Square size={16} className="shrink-0 text-text-muted" />
                    )}
                    <span>{doc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Admission Proposal Form (Only for Guests & Non-Enrolled Applicants) & AI Assistant */}
      <div className="grid gap-6 lg:grid-cols-12">
        {canApply ? (
          <section id="apply-form" className="card space-y-4 lg:col-span-6">
            <div>
              <h2 className="flex items-center gap-2 font-bold">
                <ClipboardCheck size={18} className="text-primary" />
                <span>2. Send Admission Proposal to {targetInst}</span>
              </h2>
              <p className="text-xs text-text-muted">
                Sent exclusively to{" "}
                <strong className="text-text">{targetInst}</strong> faculty, who will be notified and have{" "}
                <strong className="text-text">{responseWindowDays} days</strong> to accept or reject.
              </p>
            </div>

            <form onSubmit={submitApplication} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium">
                  Applicant Full Name
                  <input
                    required
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="Your full name"
                    className="input"
                  />
                </label>
                <label className="text-xs font-medium">
                  Email Address
                  <input
                    required
                    type="email"
                    value={appEmail}
                    onChange={(e) => setAppEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-medium">
                  Program
                  <select
                    value={appProgram}
                    onChange={(e) => setAppProgram(e.target.value)}
                    className="input"
                  >
                    {courses.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium">
                  12th Board %
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    placeholder="e.g. 76.5"
                    className="input"
                  />
                </label>
                <label className="text-xs font-medium">
                  Phone (optional)
                  <input
                    value={appPhone}
                    onChange={(e) => setAppPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="input"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium">
                Statement / Scholarship or Hostel Request (optional)
                <textarea
                  rows={2}
                  value={appNote}
                  onChange={(e) => setAppNote(e.target.value)}
                  placeholder="Share entrance rank, scholarship interest, or notes for the institute faculty..."
                  className="input"
                />
              </label>

              <button disabled={appBusy} className="btn w-full">
                {appBusy ? (
                  <Spinner label="Sending proposal" />
                ) : (
                  <>
                    <Sparkles size={15} /> Send Proposal to {targetInst} Faculty
                  </>
                )}
              </button>

              {appMsg && (
                <p className="rounded-xl border border-primary/35 bg-primary-soft p-3 text-xs font-semibold text-primary">
                  {appMsg}
                </p>
              )}
            </form>

            {applications.length > 0 && (
              <div className="space-y-2.5 border-t border-border pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Your Sent Admission Proposals
                </h3>
                {applications.map((a) => (
                  <div
                    key={a.refId}
                    className="space-y-1.5 rounded-xl border border-border bg-surface-muted/30 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          {a.institute} · {a.program}{" "}
                          <span className="font-mono font-normal text-text-muted">
                            ({a.refId})
                          </span>
                        </p>
                        <p className="text-text-muted">
                          12th: {a.percentage}%
                          {a.examValue ? ` · ${a.examName ?? "Exam"}: ${a.examValue.toLocaleString()}` : ""}
                          {" "}({a.eligible ? "Meets cutoff" : "Below cutoff"})
                        </p>
                      </div>
                      <span
                        className={`badge font-bold ${
                          a.status === "Accepted"
                            ? "border-success/40 bg-success/10 text-success"
                            : a.status === "Rejected"
                            ? "border-danger/40 bg-danger/10 text-danger"
                            : "border-primary/40 bg-primary-soft text-primary"
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>
                    {a.status === "Pending Review" && a.deadlineAt && (
                      <p className="flex items-center gap-1 text-[11px] text-warning">
                        <Clock size={12} /> {formatDeadline(a.deadlineAt)}
                      </p>
                    )}
                    {a.decisionNote && (
                      <p className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] text-text">
                        <strong>Faculty remark:</strong> {a.decisionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="card flex flex-col justify-between space-y-4 lg:col-span-6">
            <div className="space-y-2">
              <span className="badge-primary">
                <ShieldCheck size={13} /> {isFaculty ? "Faculty Account" : "Already Enrolled"}
              </span>
              <h2 className="text-lg font-bold">
                {isFaculty
                  ? `Reviewing Applications for ${viewer?.institute || "Your Institute"}`
                  : `You are already enrolled at ${viewer?.institute || "NIT Jamshedpur"}`}
              </h2>
              <p className="text-sm leading-relaxed text-text-muted">
                {isFaculty
                  ? "Faculty members review and accept or reject incoming admission proposals from the Faculty Console rather than submitting student applications."
                  : "Because your account already has active enrollment telemetry (Attendance & CGPA), admission proposal submission is hidden. You can still browse campus info or ask the AI assistant below."}
              </p>
            </div>
            <div>
              <Link href={isFaculty ? "/faculty" : "/profile"} className="btn">
                <span>{isFaculty ? "Open Faculty Console" : "Back to Student Dashboard"}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </section>
        )}

        {/* Grounded AI Assistant */}
        <section className="card flex flex-col justify-between space-y-4 lg:col-span-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <MessageSquare size={17} className="text-primary" />
                <span>3. {targetInst} AI Assistant</span>
              </h2>
              <span className="badge text-[11px]">Institute-scoped FAQ</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void askQuestion(qp)}
                  disabled={busy}
                  className="cursor-pointer rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-text-muted transition hover:border-primary/40 hover:text-text"
                >
                  {qp}
                </button>
              ))}
            </div>

            <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-border bg-surface-muted/25 p-4">
              {chat.length === 0 && (
                <p className="text-center text-xs text-text-muted">
                  Ask specific questions about {targetInst} fees, scholarships, hostel, or documents.
                </p>
              )}
              {chat.map((m, i) => (
                <div key={i} className="space-y-2 text-sm">
                  <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-on-primary">
                    {m.q}
                  </div>
                  <div className="max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-2.5 text-text">
                    {m.a}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="text-xs text-primary">
                  <Spinner label={`Checking ${targetInst} prospectus`} />
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion(question);
            }}
            className="flex items-center gap-2"
          >
            <input
              required
              maxLength={300}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask about ${targetInst} fees, dates, or hostel...`}
              className="input mt-0 flex-1"
            />
            <button disabled={busy} className="btn shrink-0">
              <Send size={15} />
              <span>Ask</span>
            </button>
          </form>
        </section>
      </div>

      <MyQuestions />
    </div>
  );
}
