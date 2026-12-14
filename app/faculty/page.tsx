"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Building2, Search, UserPlus, Users } from "lucide-react";
import Spinner from "@/components/Spinner";
import RiskPanel from "@/components/RiskPanel";
import AdmissionAdmin from "@/components/AdmissionAdmin";

type StudentRow = {
  _id?: string;
  name?: string;
  email?: string;
  password?: string;
  attendance?: number | string;
  cgpa?: number | string;
  marks?: number | string;
  course?: string;
};

const numbers = [
  ["attendance", "Attendance %", "100"],
  ["cgpa", "CGPA", "10"],
  ["marks", "Marks", "100"],
] as const;

const account = [
  ["name", "Name"],
  ["email", "Email"],
  ["password", "Temporary password"],
] as const;

function StudentForm({
  student,
  onSaved,
}: {
  student?: StudentRow;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<StudentRow>(student ?? {});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(e: React.SyntheticEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/faculty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMessage(res.ok ? "Saved ✓" : data.error || "Failed");
    setBusy(false);
    if (res.ok) {
      if (!student) setForm({});
      onSaved();
    }
  }

  const input = (key: keyof StudentRow, label: string, max?: string) => (
    <label key={key} className="text-xs font-medium">
      {label}
      <input
        required
        value={String(form[key] ?? "")}
        step="any"
        min="0"
        max={max}
        type={max ? "number" : key === "email" ? "email" : "text"}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="input"
      />
    </label>
  );

  return (
    <form onSubmit={save} className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          {!student && <UserPlus size={16} className="text-primary" />}
          <span>
            {student ? `${student.name} · ${student.email}` : "Add New Student"}
          </span>
        </h2>
        {student?.course && <span className="badge text-[11px]">{student.course}</span>}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {!student && account.map(([k, l]) => input(k, l))}
        {numbers.map(([k, l, max]) => input(k, l, max))}
      </div>

      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn py-2 text-xs">
          {busy ? <Spinner label="Saving" /> : "Save Record"}
        </button>
        {message && <span className="text-xs font-medium text-primary">{message}</span>}
      </div>
    </form>
  );
}

export default function FacultyPage() {
  const router = useRouter();
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [institute, setInstitute] = useState("NIT Jamshedpur");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const [facRes, profRes] = await Promise.all([
      fetch("/api/faculty"),
      fetch("/api/profile"),
    ]);
    if (!facRes.ok) {
      router.push("/login");
      return;
    }
    const prof = await profRes.json();
    if (prof?.institute) setInstitute(prof.institute);
    setStudents(await facRes.json());
  }, [router]);

  useEffect(() => {
    const id = requestAnimationFrame(() => void load());
    return () => cancelAnimationFrame(id);
  }, [load]);

  if (!students) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading faculty console" />
      </div>
    );
  }

  const avgCgpa =
    students.length > 0
      ? (
          students.reduce((s, x) => s + (Number(x.cgpa) || 0), 0) / students.length
        ).toFixed(2)
      : "0.00";
  const lowAttendance = students.filter((s) => Number(s.attendance ?? 100) < 75).length;

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(s.name ?? "").toLowerCase().includes(q) ||
      String(s.email ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-primary">
              <Users size={13} /> Faculty Advising Console
            </span>
            <span className="badge">
              <Building2 size={12} className="text-primary" /> {institute}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {institute} · Records, Admissions & Risk
          </h1>
        </div>
      </div>

      {/* Cohort KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-xs text-text-muted">Enrolled Students</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-primary">
            {students.length}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-muted">Cohort Avg CGPA</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-primary">{avgCgpa}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-text-muted">Attendance &lt; 75%</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-warning">
            {lowAttendance}
          </p>
        </div>
      </div>

      <RiskPanel />
      <AdmissionAdmin />
      <StudentForm onSaved={() => void load()} />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">Student Directory ({filtered.length})</h2>
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter students..."
              className="input mt-0 pl-9"
            />
          </div>
        </div>
        {filtered.map((s) => (
          <StudentForm key={s._id} student={s} onSaved={() => void load()} />
        ))}
      </div>
    </div>
  );
}
