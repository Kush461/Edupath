import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import type { RiskPrediction } from "@/lib/types";

export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not allowed" }, { status: 403 });

  if (user.role === "student") {
    if (
      typeof user.attendance !== "number" ||
      typeof user.cgpa !== "number" ||
      typeof user.marks !== "number"
    ) {
      return Response.json({ error: "Academic record incomplete" }, { status: 400 });
    }
    try {
      const res = await fetch(`${process.env.ML_SERVICE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          { attendance: user.attendance, cgpa: user.cgpa, marks: user.marks },
        ]),
      });
      if (!res.ok) throw new Error("Prediction failed");
      const [result] = await res.json();
      return Response.json(result);
    } catch {
      return Response.json({ error: "Python ML service is not available" }, { status: 503 });
    }
  }

  if (user.role !== "faculty") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }

  const institute = String(user.institute || "NIT Jamshedpur");
  const students = await (await getDb())
    .collection("users")
    .find({ role: "student", institute, attendance: { $type: "number" } })
    .toArray();

  if (students.length === 0) return Response.json([]);

  try {
    const res = await fetch(`${process.env.ML_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        students.map(({ attendance, cgpa, marks }) => ({ attendance, cgpa, marks }))
      ),
    });
    if (!res.ok) throw new Error("Prediction failed");
    const results: RiskPrediction[] = await res.json();
    return Response.json(
      students
        .map((s, i) => ({
          name: String(s.name ?? ""),
          email: String(s.email ?? ""),
          ...results[i],
        }))
        .sort((a, b) => b.risk - a.risk)
    );
  } catch {
    return Response.json({ error: "Python ML service is not available" }, { status: 503 });
  }
}
