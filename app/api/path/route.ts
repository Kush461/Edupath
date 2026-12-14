import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { askAI } from "@/lib/llm";
import { ROLES } from "@/lib/roles";
import type { LearningStep } from "@/lib/types";

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const { role } = await req.json();
  const target = ROLES.find((r) => r.name === role);
  if (!target) return Response.json({ error: "Unknown role" }, { status: 400 });

  const verified: string[] = Array.isArray(user.verifiedSkills) ? user.verifiedSkills : [];
  const todo = target.skills.filter((s) => !verified.includes(s));
  const orderedSkills = todo.length > 0 ? todo : target.skills;

  let why = `Focusing on ${orderedSkills.join(", ")} closes the biggest verification gaps for ${role}.`;
  let steps: LearningStep[] = orderedSkills.map((skill) => ({
    skill,
    tasks: [
      `Review core concepts and official docs for ${skill}`,
      `Build a small practical feature demonstrating ${skill}`,
      `Pass the timed ${skill} verification check on EduPath`,
    ],
    completedTasks: [],
  }));

  try {
    const raw = await askAI(`A ${String(user.course || "college")} student wants to become a ${role}.
Skills to cover in order: ${orderedSkills.join(", ")}.
Return only JSON: {"why":"2 crisp sentences explaining the roadmap","steps":[{"skill":"exact skill name","tasks":["3 specific, concrete weekly tasks"]}]}`);
    const ai = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    if (Array.isArray(ai.steps)) {
      steps = steps.map((s) => {
        const found = ai.steps.find(
          (x: { skill?: string }) => x.skill?.toLowerCase() === s.skill.toLowerCase()
        );
        return Array.isArray(found?.tasks)
          ? { skill: s.skill, tasks: found.tasks.slice(0, 4).map(String), completedTasks: [] }
          : s;
      });
    }
    if (typeof ai.why === "string" && ai.why.trim()) {
      why = ai.why.trim();
    }
  } catch {
    // Keep fallback structured steps
  }

  await (await getDb()).collection("users").updateOne(
    { _id: user._id },
    { $set: { path: { role, why, steps, updatedAt: new Date().toISOString() } } }
  );
  return Response.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const { skill, taskIndex } = await req.json();
  if (!user.path?.steps) return Response.json({ error: "No active path" }, { status: 400 });

  const idx = Number(taskIndex);
  const steps = (user.path.steps as LearningStep[]).map((step) => {
    if (step.skill !== skill) return step;
    const prev = new Set(step.completedTasks ?? []);
    if (prev.has(idx)) prev.delete(idx);
    else prev.add(idx);
    return { ...step, completedTasks: Array.from(prev).sort((a, b) => a - b) };
  });

  await (await getDb()).collection("users").updateOne(
    { _id: user._id },
    { $set: { "path.steps": steps } }
  );
  return Response.json({ steps });
}
