"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Printer, Sparkles } from "lucide-react";
import Spinner from "@/components/Spinner";
import type { BuilderDraft, UserProfile } from "@/lib/types";

type Content = { summary: string; projects: string[]; experience: string[] };

const toLines = (s?: string) =>
  (s ?? "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export default function ResumeBuilder() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<BuilderDraft>({ template: "modern" });
  const [content, setContent] = useState<Content | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetch("/api/profile");
      const u = await res.json();
      if (!active) return;
      if (u?.role !== "student") {
        router.push("/login");
        return;
      }
      setUser(u);
      setForm({
        template: "modern",
        linkedin: u.linkedin ?? "",
        github: u.github ?? "",
        ...(u.builder ?? {}),
      });
    })();
    return () => {
      active = false;
    };
  }, [router]);

  if (!user) {
    return (
      <div className="flex justify-center py-24 text-primary">
        <Spinner label="Loading resume builder" />
      </div>
    );
  }

  const verified = user.verifiedSkills ?? [];
  const others = [
    ...(user.skills ?? "").split(","),
    ...(user.resume?.skills ?? []),
  ]
    .map((s) => s.trim())
    .filter(
      (s, i, all) =>
        s &&
        all.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i &&
        !verified.some((v) => v.toLowerCase() === s.toLowerCase())
    );

  async function polishWithAI(e: React.SyntheticEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/builder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) setContent(await res.json());
    setBusy(false);
  }

  // Live fallback preview while typing even before clicking Polish
  const activeSummary =
    content?.summary ||
    (user.goal
      ? `${user.course || "Undergraduate"} student targeting ${user.goal}.`
      : "");
  const activeProjects = content?.projects ?? toLines(form.projects);
  const activeExperience = content?.experience ?? toLines(form.experience);
  const template = form.template ?? "modern";

  const previewHeadingClass =
    template === "classic"
      ? "mt-4 border-b-2 border-text pb-0.5 text-xs font-bold uppercase tracking-widest"
      : template === "minimal"
      ? "mt-4 text-xs font-bold uppercase tracking-wider text-text-muted"
      : "mt-4 border-b border-primary/40 pb-0.5 text-xs font-bold uppercase tracking-wider text-primary";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Editor Panel */}
      <form onSubmit={polishWithAI} className="card space-y-4 lg:col-span-5 print:hidden">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Live Resume Builder</h1>
          <select
            aria-label="Resume template"
            value={template}
            onChange={(e) =>
              setForm({ ...form, template: e.target.value as BuilderDraft["template"] })
            }
            className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-semibold"
          >
            <option value="modern">Modern Emerald</option>
            <option value="classic">Classic Academic</option>
            <option value="minimal">Minimalist Tech</option>
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Phone
            <input
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="input"
            />
          </label>
          <label className="text-xs font-medium">
            GitHub
            <input
              value={form.github ?? ""}
              onChange={(e) => setForm({ ...form, github: e.target.value })}
              placeholder="github.com/username"
              className="input"
            />
          </label>
        </div>

        <label className="block text-xs font-medium">
          LinkedIn
          <input
            value={form.linkedin ?? ""}
            onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
            placeholder="linkedin.com/in/username"
            className="input"
          />
        </label>

        <label className="block text-xs font-medium">
          Education (college, degree, years)
          <textarea
            rows={2}
            value={form.education ?? ""}
            onChange={(e) => setForm({ ...form, education: e.target.value })}
            placeholder="ABC Institute of Technology, B.Tech CSE (2023-2027)"
            className="input"
          />
        </label>

        <label className="block text-xs font-medium">
          Projects (one per line)
          <textarea
            rows={3}
            value={form.projects ?? ""}
            onChange={(e) => {
              setContent(null);
              setForm({ ...form, projects: e.target.value });
            }}
            placeholder="EduPath: Built a Next.js + FastAPI career guidance platform..."
            className="input"
          />
        </label>

        <label className="block text-xs font-medium">
          Experience / Internships (one per line)
          <textarea
            rows={3}
            value={form.experience ?? ""}
            onChange={(e) => {
              setContent(null);
              setForm({ ...form, experience: e.target.value });
            }}
            placeholder="Web Dev Intern at XYZ: Reduced page load time by 30%..."
            className="input"
          />
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button disabled={busy} className="btn flex-1">
            {busy ? (
              <Spinner label="Polishing" />
            ) : (
              <>
                <Sparkles size={15} /> Polish & Save Draft
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary"
          >
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </form>

      {/* Live Print-Ready A4 Preview */}
      <div className="lg:col-span-7 print:col-span-12">
        <article
          className={`card min-h-[540px] text-sm leading-relaxed print:border-0 print:p-0 print:shadow-none ${
            template === "classic" ? "font-serif" : ""
          }`}
        >
          <header
            className={
              template === "classic"
                ? "border-b-2 border-text pb-3 text-center"
                : "border-b border-border pb-4"
            }
          >
            <h2 className="text-2xl font-extrabold tracking-tight">{user.name}</h2>
            <p className="mt-1 text-xs text-text-muted">
              {[user.email, form.phone, form.github, form.linkedin]
                .filter(Boolean)
                .join("  ·  ")}
            </p>
          </header>

          {activeSummary && (
            <section className="mt-3">
              <p className="text-xs leading-relaxed text-text">{activeSummary}</p>
            </section>
          )}

          {[form.education, user.course, user.cgpa ? `CGPA: ${user.cgpa}/10` : ""]
            .filter(Boolean).length > 0 && (
            <section>
              <h3 className={previewHeadingClass}>Education</h3>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs">
                {[form.education, user.course, user.cgpa ? `CGPA: ${user.cgpa}/10` : ""]
                  .filter(Boolean)
                  .map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
              </ul>
            </section>
          )}

          {(verified.length > 0 || others.length > 0) && (
            <section>
              <h3 className={previewHeadingClass}>Technical Skills</h3>
              <div className="mt-1.5 space-y-1 text-xs">
                {verified.length > 0 && (
                  <p>
                    <strong className="font-semibold">Verified:</strong>{" "}
                    {verified.join(", ")}
                  </p>
                )}
                {others.length > 0 && (
                  <p>
                    <strong className="font-semibold">Additional:</strong>{" "}
                    {others.join(", ")}
                  </p>
                )}
              </div>
            </section>
          )}

          {activeProjects.length > 0 && (
            <section>
              <h3 className={previewHeadingClass}>Projects</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
                {activeProjects.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </section>
          )}

          {activeExperience.length > 0 && (
            <section>
              <h3 className={previewHeadingClass}>Experience</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs">
                {activeExperience.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </div>
  );
}
