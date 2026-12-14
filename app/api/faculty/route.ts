import { getDb } from "@/lib/db";
import { getUser, hashPassword } from "@/lib/auth";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET() {
  const faculty = await getUser();
  if (faculty?.role !== "faculty") return fail("Not allowed", 403);
  const institute = String(faculty.institute || "NIT Jamshedpur");

  const students = await (await getDb())
    .collection("users")
    .find({ role: "student", institute }, { projection: { passwordHash: 0 } })
    .sort({ name: 1 })
    .toArray();
  return Response.json(students);
}

export async function POST(req: Request) {
  const faculty = await getUser();
  if (faculty?.role !== "faculty") return fail("Not allowed", 403);
  const institute = String(faculty.institute || "NIT Jamshedpur");

  const b = await req.json();
  const email = String(b.email ?? "").trim().toLowerCase();
  const record = {
    attendance: Number(b.attendance),
    cgpa: Number(b.cgpa),
    marks: Number(b.marks),
    enrolled: true,
  };
  const ok = (v: number, max: number) => !Number.isNaN(v) && v >= 0 && v <= max;
  if (!email || !ok(record.attendance, 100) || !ok(record.cgpa, 10) || !ok(record.marks, 100)) {
    return fail("Check the values");
  }

  const db = await getDb();
  const users = db.collection("users");
  const old = await users.findOne({ email });
  if (old && old.role !== "student") return fail("That email is not a student");
  if (old && old.institute && old.institute !== institute) {
    return fail(`Student belongs to ${old.institute}, not ${institute}`, 403);
  }

  if (old) {
    await users.updateOne({ _id: old._id }, { $set: { ...record, institute } });
  } else {
    if (!b.name || String(b.password ?? "").length < 6) {
      return fail("Name and 6+ character password required");
    }
    await users.insertOne({
      email,
      name: String(b.name),
      role: "student",
      institute,
      passwordHash: hashPassword(String(b.password)),
      ...record,
    });
  }

  await db.collection("audit").insertOne({
    by: faculty.email,
    institute,
    student: email,
    before: old ? { attendance: old.attendance, cgpa: old.cgpa, marks: old.marks } : null,
    after: record,
    at: new Date(),
  });
  return Response.json({ ok: true });
}
