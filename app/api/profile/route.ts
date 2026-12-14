import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET() {
  return Response.json(await getUser());
}

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const b = await req.json();
  const updates: Record<string, unknown> = {
    name: String(b.name ?? user.name ?? "").trim().slice(0, 100),
    course: String(b.course ?? "").trim().slice(0, 120),
    skills: String(b.skills ?? "").trim().slice(0, 500),
    goal: String(b.goal ?? "").trim().slice(0, 200),
    github: String(b.github ?? "").trim().slice(0, 200),
    linkedin: String(b.linkedin ?? "").trim().slice(0, 200),
  };

  if (typeof b.institute === "string" && b.institute.trim()) {
    updates.institute = b.institute.trim().slice(0, 120);
  }

  if (Array.isArray(b.showcaseSkills)) {
    const verified: string[] = Array.isArray(user.verifiedSkills) ? user.verifiedSkills : [];
    updates.showcaseSkills = b.showcaseSkills
      .map(String)
      .filter((s: string) => verified.includes(s));
  }

  await (await getDb()).collection("users").updateOne(
    { _id: user._id },
    { $set: updates }
  );
  return Response.json({ ok: true });
}
