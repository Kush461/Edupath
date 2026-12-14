"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Compass,
  FileSearch,
  FileText,
  GraduationCap,
  LineChart,
  Mic,
  ShieldCheck,
  Sparkles,
  Timer,
  Users,
} from "lucide-react";

const tracks = [
  {
    name: "Full Stack Developer",
    readiness: 82,
    cgpa: "8.1",
    attendance: "86%",
    verified: ["JavaScript", "React", "Node.js", "Git"],
    claimed: ["MongoDB", "TypeScript"],
    missing: ["Docker"],
    nextTask: "Build a containerized REST API & pass the MongoDB skill check",
  },
  {
    name: "AI / ML Engineer",
    readiness: 74,
    cgpa: "8.4",
    attendance: "91%",
    verified: ["Python", "SQL", "Git"],
    claimed: ["Machine Learning"],
    missing: ["Docker", "AWS"],
    nextTask: "Complete feature engineering drill & verify Machine Learning",
  },
  {
    name: "Data Analyst",
    readiness: 88,
    cgpa: "7.9",
    attendance: "83%",
    verified: ["SQL", "Python", "Excel", "Data Analysis"],
    claimed: ["Power BI"],
    missing: [],
    nextTask: "Run a timed Data Analyst mock interview to benchmark readiness",
  },
];

const audienceTabs = [
  {
    id: "students",
    label: "For Students",
    headline: "One workspace from semester 1 through placement season.",
    points: [
      "Track faculty-verified CGPA, attendance, and run What-If recovery simulations",
      "Organize deadlines with Pomodoro focus blocks and an AI Feynman/Flashcard coach",
      "Turn resume claims into verified proof via timed 5-question skill assessments",
      "Practice role-specific AI mock interviews with rubric scoring and history",
    ],
    cta: { href: "/login", label: "Open Student Workspace" },
  },
  {
    id: "applicants",
    label: "For Applicants",
    headline: "Instant eligibility checks and honest answers without the runaround.",
    points: [
      "Compare your 12th percentage against every course cutoff in one matrix",
      "Ask the Admissions Assistant about fees, deadlines, hostels, and documents",
      "Unanswered questions automatically route to the admissions team with live status",
      "Get notified directly in your browser the moment faculty replies",
    ],
    cta: { href: "/admission", label: "Check Admissions Eligibility" },
  },
  {
    id: "faculty",
    label: "For Faculty & Mentors",
    headline: "Spot academic risk early with explainable ML telemetry.",
    points: [
      "Maintain verified attendance, CGPA, and internal marks with full audit logs",
      "Run the ML early-warning predictor to surface risk drivers per student",
      "Export intervention cohorts and manage official admissions knowledge base",
      "Answer escalated applicant questions once to automatically enrich the AI FAQ",
    ],
    cta: { href: "/login", label: "Sign in as Faculty" },
  },
];

const bentoTools = [
  {
    icon: LineChart,
    tag: "Academic Telemetry",
    title: "Command Center & What-If Simulator",
    desc: "View faculty-verified attendance, CGPA, and internal marks alongside interactive attendance recovery and target SGPA calculators.",
    href: "/profile",
  },
  {
    icon: BookOpen,
    tag: "Daily Study Engine",
    title: "Study Hub, Pomodoro & AI Coach",
    desc: "Manage exam deadlines, log deep-focus sessions, and turn confusing concepts into plain-English explanations or interactive flashcards.",
    href: "/study",
  },
  {
    icon: FileSearch,
    tag: "ATS + Impact Scoring",
    title: "Deep Resume Analyzer & Live Builder",
    desc: "Detects 65+ skills, quantified metrics, action verbs, and missing links—plus a split-screen live PDF resume builder with 3 templates.",
    href: "/resume",
  },
  {
    icon: ShieldCheck,
    tag: "Anti-Fluff Proof",
    title: "Timed Skill Verification Quizzes",
    desc: "Prove skills with timed, server-enforced assessments with post-quiz explanations so you learn from every miss.",
    href: "/career",
  },
  {
    icon: Mic,
    tag: "Voice & Rubric",
    title: "AI Mock Interview Studio",
    desc: "Choose technical, behavioral, or mixed tracks with optional microphone dictation, adaptive follow-ups, and saved score trends.",
    href: "/interview",
  },
  {
    icon: BrainCircuit,
    tag: "Verified Escalation",
    title: "Admissions RAG & Faculty ML Risk",
    desc: "Grounded admissions Q&A with human escalation plus an explainable scikit-learn early-warning system for faculty.",
    href: "/admission",
  },
];

export default function LandingShowcase() {
  const [selectedTrack, setSelectedTrack] = useState(0);
  const [audience, setAudience] = useState("students");

  const track = tracks[selectedTrack];
  const activeAudience = audienceTabs.find((t) => t.id === audience) ?? audienceTabs[0];

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="hero-mesh relative overflow-hidden rounded-3xl border border-[#1e3b49] px-6 py-12 text-white shadow-xl sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-20"
        />
        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#00ed64]/35 bg-[#00ed64]/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#00ed64]">
              <Sparkles size={14} />
              <span>VERIFIED STUDENT READINESS PLATFORM</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              From admission inquiry to{" "}
              <span className="bg-gradient-to-r from-[#00ed64] to-[#6ee7b7] bg-clip-text text-transparent">
                verified career
              </span>
              .
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
              Most student apps rely on self-reported claims. EduPath connects{" "}
              <strong className="font-semibold text-white">faculty academic telemetry</strong>,{" "}
              <strong className="font-semibold text-white">timed skill proof</strong>,{" "}
              <strong className="font-semibold text-white">daily study coaching</strong>, and{" "}
              <strong className="font-semibold text-white">AI career prep</strong> in one calm workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#00ed64] px-7 py-3 text-sm font-bold text-[#001e2b] shadow-lg shadow-[#00ed64]/20 transition hover:bg-[#35ff88] active:scale-[0.98]"
              >
                <span>Launch Workspace</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/admission"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:border-[#00ed64]/60 hover:bg-white/10"
              >
                <GraduationCap size={16} />
                <span>Admissions Assistant</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs sm:max-w-lg">
              <div>
                <p className="font-mono text-lg font-bold text-[#00ed64]">65+ Skills</p>
                <p className="text-white/70">Categorized ATS detection</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#00ed64]">8 Tracks</p>
                <p className="text-white/70">Interactive career roadmaps</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#00ed64]">ML + LLM</p>
                <p className="text-white/70">Early risk & mock interviews</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Readiness Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-2xl border border-white/15 bg-[#072230]/90 p-5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-[#00ed64]" />
                  <span className="font-mono text-xs font-semibold text-white/90">
                    LIVE READINESS PREVIEW
                  </span>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/75">
                  Click track to inspect
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {tracks.map((t, i) => {
                  const active = selectedTrack === i;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTrack(i)}
                      className={`relative cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200 ${
                        active ? "text-[#001e2b]" : "bg-white/10 text-white/80 hover:bg-white/20"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-track-pill"
                          transition={{ type: "spring", stiffness: 440, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#00ed64]"
                        />
                      )}
                      <span className="relative z-10">
                        {t.name.split(" ")[0]} {t.name.split(" ")[1]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#001824]/70 p-4">
                <div>
                  <p className="text-xs text-white/65">Target Career Match</p>
                  <p className="mt-0.5 text-lg font-bold text-white">{track.name}</p>
                  <div className="mt-2 flex gap-3 font-mono text-xs text-white/75">
                    <span>CGPA {track.cgpa}</span>
                    <span>·</span>
                    <span>Att {track.attendance}</span>
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <div className="flex size-16 items-center justify-center rounded-full border-4 border-[#00ed64] bg-[#00ed64]/10 font-mono text-lg font-bold text-[#00ed64]">
                    {track.readiness}%
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div>
                  <p className="mb-1.5 font-semibold text-white/70">
                    Verified by Timed Assessment
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {track.verified.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 rounded-full border border-[#00ed64]/40 bg-[#00ed64]/15 px-2.5 py-0.5 font-medium text-[#6ee7b7]"
                      >
                        <CheckCircle2 size={12} /> {s}
                      </span>
                    ))}
                  </div>
                </div>

                {(track.claimed.length > 0 || track.missing.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {track.claimed.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-amber-300"
                      >
                        {s} (claimed)
                      </span>
                    ))}
                    {track.missing.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-white/60"
                      >
                        + {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-[#00ed64]/25 bg-[#00ed64]/10 p-3 text-xs text-white/90">
                <span className="font-semibold text-[#00ed64]">Next Best Action: </span>
                {track.nextTask}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4-Step Pipeline */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
              The EduPath Architecture
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Grounded in truth at every stage
            </h2>
          </div>
          <p className="max-w-md text-sm text-text-muted">
            Every feature feeds into a single student readiness graph—replacing guesswork with verifiable signals.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              icon: GraduationCap,
              title: "Admissions & Cutoff",
              desc: "Applicants check eligibility across every program and get grounded AI answers with automatic faculty escalation.",
            },
            {
              step: "02",
              icon: LineChart,
              title: "Academic Telemetry",
              desc: "Faculty publish official CGPA, attendance, and marks; ML risk scoring flags warning signs before finals.",
            },
            {
              step: "03",
              icon: Award,
              title: "Study & Skill Proof",
              desc: "Students build habits in the Study Hub, optimize resumes, and pass timed checks to verify claimed skills.",
            },
            {
              step: "04",
              icon: Compass,
              title: "Career & Interview",
              desc: "Interactive roadmaps and voice-ready AI mock interviews prepare students for real technical & HR rounds.",
            },
          ].map((item) => (
            <div key={item.step} className="card-interactive relative flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <item.icon size={20} />
                  </span>
                  <span className="font-mono text-xs font-bold text-text-muted">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Comprehensive Student Toolkit Bento */}
      <section className="space-y-6">
        <div className="text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
            Comprehensive Student Help Suite
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Everything a student needs to stay on track
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-text-muted">
            Designed to solve daily academic bottlenecks—from recovering attendance and understanding tough lectures to polishing an ATS-ready resume.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bentoTools.map((tool) => (
            <Link
              key={tool.title}
              href={tool.href}
              className="card-interactive group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:scale-105">
                    <tool.icon size={20} />
                  </span>
                  <span className="badge">{tool.tag}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold group-hover:text-primary">
                  {tool.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{tool.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <span>Explore module</span>
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Audience Role Tabs */}
      <section className="card overflow-hidden p-0">
        <div className="grid lg:grid-cols-12">
          <div className="border-b border-border bg-surface-muted/60 p-6 sm:p-8 lg:col-span-5 lg:border-r lg:border-b-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
              <Users size={15} />
              <span>BUILT FOR THE WHOLE CAMPUS</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Tailored views for every role
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              Switch perspectives to see how EduPath supports students, incoming applicants, and faculty advisors.
            </p>

            <div role="tablist" aria-label="EduPath user roles" className="mt-6 flex flex-col gap-2">
              {audienceTabs.map((t) => {
                const selected = audience === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setAudience(t.id)}
                    className={`relative flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors duration-200 ${
                      selected
                        ? "border-primary/40 text-primary"
                        : "border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="landing-audience-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-primary/50 bg-primary-soft"
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                    <ArrowRight
                      size={15}
                      className={`relative z-10 transition-transform duration-200 ${
                        selected ? "translate-x-0.5 opacity-100" : "opacity-30"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div role="tabpanel" className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <h3 className="text-xl font-bold sm:text-2xl">{activeAudience.headline}</h3>
              <ul className="mt-5 space-y-3">
                {activeAudience.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-sm text-text-muted">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <div className="flex items-center gap-4 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Timer size={14} className="text-primary" /> Timed integrity checks
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText size={14} className="text-primary" /> Print-ready PDF resumes
                </span>
              </div>
              <Link href={activeAudience.cta.href} className="btn">
                <span>{activeAudience.cta.label}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
