"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  Building2,
  Calendar,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Shield,
  Sparkles,
  UserPlus,
} from "lucide-react";
import Spinner from "@/components/Spinner";
import { SpringTabs } from "@/components/SpringTabs";
import InstitutePicker from "@/components/InstitutePicker";
import {
  ALL_INDIA_COLLEGES,
  getAdmissionCycle,
  PROGRAM_OPTIONS,
} from "@/lib/institutes";

const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th"];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  // Common fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Signup-specific fields
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [institutes, setInstitutes] = useState<string[]>(ALL_INDIA_COLLEGES);
  const [instituteChoice, setInstituteChoice] = useState("NIT Jamshedpur");
  const [otherSelected, setOtherSelected] = useState(false);
  const [customInstitute, setCustomInstitute] = useState("");
  const [enrolled, setEnrolled] = useState<boolean>(true);
  const [programName, setProgramName] = useState<string>("B.Tech CSE");
  const [yearNum, setYearNum] = useState<number>(1);
  const [attendance, setAttendance] = useState("80");
  const [cgpa, setCgpa] = useState("7.8");
  const [marks, setMarks] = useState("75");

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const cycle = getAdmissionCycle();
  const selectedProg =
    PROGRAM_OPTIONS.find((p) => p.name === programName) ?? PROGRAM_OPTIONS[0];
  const clampedYear = Math.min(yearNum, selectedProg.years);

  useEffect(() => {
    const resetId = requestAnimationFrame(() => {
      setBusy(false);
      setError("");
    });
    const onAuth = () => {
      setBusy(false);
      setError("");
    };
    window.addEventListener("edupath:auth-change", onAuth);

    fetch("/api/admission")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.institutes)) {
          setInstitutes(
            Array.from(new Set([...ALL_INDIA_COLLEGES, ...d.institutes]))
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelAnimationFrame(resetId);
      window.removeEventListener("edupath:auth-change", onAuth);
    };
  }, []);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setInfo("");

    try {
      if (mode === "signin") {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Unable to sign in");
          return;
        }
        window.dispatchEvent(new Event("edupath:auth-change"));
        router.push(data.role === "faculty" ? "/faculty" : "/profile");
        router.refresh();
        return;
      }

      const finalInstitute = otherSelected
        ? customInstitute.trim()
        : instituteChoice;
      if (!finalInstitute) {
        setError("Please enter your institute name.");
        return;
      }

      const formattedCourse = `${selectedProg.name} · ${
        ORDINAL[clampedYear - 1] ?? `${clampedYear}th`
      } Year`;

      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          institute: finalInstitute,
          enrolled: role === "student" ? enrolled : undefined,
          course: role === "student" && enrolled ? formattedCourse : undefined,
          attendance: role === "student" && enrolled ? Number(attendance) : undefined,
          cgpa: role === "student" && enrolled ? Number(cgpa) : undefined,
          marks: role === "student" && enrolled ? Number(marks) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account");
        return;
      }

      window.dispatchEvent(new Event("edupath:auth-change"));
      if (data.role === "faculty") {
        router.push("/faculty");
      } else if (!data.enrolled) {
        router.push(`/admission?institute=${encodeURIComponent(finalInstitute)}`);
      } else {
        router.push("/profile");
      }
      router.refresh();
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setBusy(false);
    }
  }

  async function seedDemo() {
    setSeeding(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/seed");
      if (res.ok) {
        setInfo("Demo accounts for NIT Jamshedpur are ready.");
      } else {
        setInfo("Demo seeding is disabled in production mode.");
      }
    } catch {
      setError("Could not reach the database to seed demo accounts.");
    } finally {
      setSeeding(false);
    }
  }

  function fillDemo(type: "student" | "faculty") {
    setMode("signin");
    setError("");
    if (type === "student") {
      setEmail("student@demo.com");
      setPassword("student123");
    } else {
      setEmail("faculty@demo.com");
      setPassword("faculty123");
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-4 md:grid-cols-12 md:items-start">
      <form onSubmit={handleSubmit} className="card space-y-5 md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="badge-primary">
              {mode === "signin" ? <KeyRound size={13} /> : <UserPlus size={13} />}
              EduPath Portal
            </span>
            <h1 className="pt-1 text-2xl font-bold tracking-tight">
              {mode === "signin" ? "Welcome back" : "Create your EduPath account"}
            </h1>
          </div>

          <SpringTabs
            layoutId="auth-mode-pill"
            ariaLabel="Authentication mode"
            size="sm"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError("");
            }}
            options={[
              { id: "signin", label: "Sign In" },
              { id: "signup", label: "Create Account" },
            ]}
          />
        </div>

        {mode === "signup" && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: "student" as const, label: "Student", Icon: GraduationCap },
                { id: "faculty" as const, label: "Faculty / Advisor", Icon: Shield },
              ].map(({ id, label, Icon }) => {
                const active = role === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    className={`relative flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? "border-primary/40 text-primary"
                        : "border-border bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="signup-role-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-primary/50 bg-primary-soft"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      <Icon size={16} />
                      <span>{label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <label className="block text-sm font-medium">
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Verma"
                required
                className="input"
              />
            </label>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                <Building2 size={14} className="text-primary" />
                <span>Your Institute / College (All NITs, IITs, BITS + Others)</span>
              </p>
              <InstitutePicker
                value={instituteChoice}
                extraInstitutes={institutes}
                otherSelected={otherSelected}
                onChange={(inst) => {
                  setOtherSelected(false);
                  setInstituteChoice(inst);
                }}
                onSelectOther={() => setOtherSelected(true)}
                customValue={customInstitute}
                onCustomChange={setCustomInstitute}
              />
            </div>
          </>
        )}

        <label className="block text-sm font-medium">
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@nitjsr.ac.in"
            required
            className="input"
          />
        </label>

        <label className="block text-sm font-medium">
          Password
          <div className="relative">
            <input
              name="password"
              type={showPass ? "text" : "password"}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              minLength={mode === "signup" ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Minimum 6 characters" : "Enter your password"}
              required
              className="input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-text-muted transition hover:text-text"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {mode === "signup" && role === "student" && (
          <div className="space-y-3 rounded-2xl border border-border bg-surface-muted/40 p-4">
            <p className="text-sm font-semibold">
              Are you already enrolled at this institute?
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                {
                  val: true,
                  title: "Yes, already enrolled",
                  sub: "I already have Attendance & CGPA",
                },
                {
                  val: false,
                  title: "No, enrolling for upcoming intake",
                  sub: `Session starts ${cycle.sessionStartLabel} (${cycle.windowLabel})`,
                },
              ].map((opt) => {
                const active = enrolled === opt.val;
                return (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setEnrolled(opt.val)}
                    className={`relative cursor-pointer rounded-xl border p-3 text-left text-xs transition-all duration-200 active:scale-[0.98] ${
                      active
                        ? "border-primary/40 text-text"
                        : "border-border bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="enrolled-choice-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-primary/50 bg-primary-soft"
                      />
                    )}
                    <div className="relative z-10">
                      <p className="font-bold text-primary">{opt.title}</p>
                      <p className="mt-0.5 opacity-80">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {enrolled ? (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <label className="text-xs font-medium">
                  Program ({selectedProg.years} yrs · {selectedProg.semesters} sems)
                  <select
                    value={programName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setProgramName(next);
                      const infoProg = PROGRAM_OPTIONS.find((p) => p.name === next);
                      if (infoProg && yearNum > infoProg.years) setYearNum(infoProg.years);
                    }}
                    className="input"
                  >
                    {PROGRAM_OPTIONS.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} ({p.years} yrs)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-medium">
                  Current Year (1–{selectedProg.years})
                  <select
                    value={clampedYear}
                    onChange={(e) => setYearNum(Number(e.target.value))}
                    className="input"
                  >
                    {Array.from({ length: selectedProg.years }, (_, i) => i + 1).map(
                      (yr) => (
                        <option key={yr} value={yr}>
                          {ORDINAL[yr - 1] ?? `${yr}th`} Year
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label className="text-xs font-medium">
                  Current Attendance %
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    required
                    value={attendance}
                    onChange={(e) => setAttendance(e.target.value)}
                    className="input"
                  />
                </label>
                <label className="text-xs font-medium">
                  Current CGPA (0–10)
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="any"
                    required
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    className="input"
                  />
                </label>
                <label className="text-xs font-medium sm:col-span-2">
                  Recent Internal Marks (0–100)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    required
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    className="input"
                  />
                </label>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary-soft p-3 text-xs">
                <Calendar size={15} className="mt-0.5 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-primary">{cycle.statusText}</p>
                  <p className="text-text-muted">
                    Annual enrollment runs <strong>December to May</strong>; the incoming session starts{" "}
                    <strong>{cycle.sessionStartLabel}</strong>. After creating your account you&apos;ll go straight to the institute&apos;s Admissions page.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger"
          >
            {error}
          </div>
        )}

        <button disabled={busy} className="btn w-full py-3">
          {busy ? (
            <Spinner label={mode === "signin" ? "Signing in" : "Creating account"} />
          ) : mode === "signin" ? (
            "Sign in"
          ) : (
            "Create Account & Continue"
          )}
        </button>
      </form>

      <aside className="card space-y-4 bg-surface-muted/50 md:col-span-5">
        <div className="flex items-center gap-2 text-sm font-bold text-primary">
          <Sparkles size={16} />
          <span>Quick Demo Access (NIT Jamshedpur)</span>
        </div>
        <p className="text-xs leading-relaxed text-text-muted">
          Existing demo students and faculty are configured for{" "}
          <strong className="text-text">NIT Jamshedpur</strong>. Click below to fill credentials or initialize demo records.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => fillDemo("student")}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-surface p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm active:scale-[0.98]"
          >
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <GraduationCap size={15} className="text-primary" /> Demo Student · NIT Jamshedpur
              </p>
              <p className="font-mono text-xs text-text-muted">student@demo.com · student123</p>
            </div>
            <span className="badge-primary">Fill</span>
          </button>

          <button
            type="button"
            onClick={() => fillDemo("faculty")}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-border bg-surface p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm active:scale-[0.98]"
          >
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Shield size={15} className="text-primary" /> Demo Faculty · NIT Jamshedpur
              </p>
              <p className="font-mono text-xs text-text-muted">faculty@demo.com · faculty123</p>
            </div>
            <span className="badge-primary">Fill</span>
          </button>
        </div>

        <div className="border-t border-border pt-3">
          <button
            type="button"
            disabled={seeding}
            onClick={seedDemo}
            className="btn-secondary w-full text-xs"
          >
            {seeding ? <Spinner label="Initializing demo users" /> : "Initialize / Reset Demo Accounts"}
          </button>
          {info && <p className="mt-2 text-xs font-medium text-primary">{info}</p>}
        </div>
      </aside>
    </div>
  );
}
