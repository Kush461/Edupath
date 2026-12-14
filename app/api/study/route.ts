import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import type { StudyTask } from "@/lib/types";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET() {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  return Response.json({
    tasks: (user.studyTasks as StudyTask[]) ?? [],
    focusMinutes: Number(user.focusMinutes ?? 0),
    focusSessions: Number(user.focusSessions ?? 0),
  });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const b = await req.json();
  const title = String(b.title ?? "").trim().slice(0, 140);
  if (!title) return fail("Task title is required");

  const allowedTypes = ["Assignment", "Exam", "Project", "Skill Prep"] as const;
  const allowedPriority = ["High", "Medium", "Low"] as const;

  const task: StudyTask = {
    id: randomUUID(),
    title,
    subject: String(b.subject ?? "General").trim().slice(0, 60) || "General",
    type: allowedTypes.includes(b.type) ? b.type : "Assignment",
    priority: allowedPriority.includes(b.priority) ? b.priority : "Medium",
    dueDate: String(b.dueDate ?? "").slice(0, 20),
    done: false,
    createdAt: new Date().toISOString(),
  };

  const db = await getDb();
  const tasks = [task, ...((user.studyTasks as StudyTask[]) ?? [])].slice(0, 60);
  await db.collection("users").updateOne({ _id: user._id }, { $set: { studyTasks: tasks } });
  return Response.json({ task, tasks });
}

export async function PATCH(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const b = await req.json();
  const db = await getDb();

  if (typeof b.addFocusMinutes === "number" && b.addFocusMinutes > 0) {
    const mins = Math.min(180, Math.round(b.addFocusMinutes));
    await db.collection("users").updateOne(
      { _id: user._id },
      { $inc: { focusMinutes: mins, focusSessions: 1 } }
    );
    return Response.json({
      ok: true,
      focusMinutes: Number(user.focusMinutes ?? 0) + mins,
      focusSessions: Number(user.focusSessions ?? 0) + 1,
    });
  }

  const id = String(b.id ?? "");
  const tasks = ((user.studyTasks as StudyTask[]) ?? []).map((t) =>
    t.id === id ? { ...t, done: typeof b.done === "boolean" ? b.done : !t.done } : t
  );
  await db.collection("users").updateOne({ _id: user._id }, { $set: { studyTasks: tasks } });
  return Response.json({ tasks });
}

export async function DELETE(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const { id } = await req.json();
  const tasks = ((user.studyTasks as StudyTask[]) ?? []).filter((t) => t.id !== String(id));
  await (await getDb()).collection("users").updateOne({ _id: user._id }, { $set: { studyTasks: tasks } });
  return Response.json({ tasks });
}
