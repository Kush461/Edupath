import { getDb } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";
import { getAdmissionCycle, getDefaultCoursesText } from "@/lib/institutes";

export async function POST(req: Request) {
  const b = await req.json();
  const name = String(b.name ?? "").trim().slice(0, 100);
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(b.password ?? "");
    if (b.role === "faculty") {
    return Response.json({ error: "Faculty accounts are created by the college administrator." }, { status: 403 });
  }
  const role: string = "student";
  const institute = String(b.institute ?? "").trim().slice(0, 120);

  if (!name || !email || !email.includes("@")) {
    return Response.json({ error: "Valid name and email are required." }, { status: 400 });
  }
  if (password.length < 6) {
    return Response.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }
  if (!institute) {
    return Response.json({ error: "Please select or enter your institute." }, { status: 400 });
  }

  const db = await getDb();
  const users = db.collection("users");
  const exists = await users.findOne({ email });
  if (exists) {
    return Response.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const doc: Record<string, unknown> = {
    name,
    email,
    role,
    institute,
    passwordHash: hashPassword(password),
    createdAt: new Date(),
  };

  if (role === "student") {
    const enrolled = Boolean(b.enrolled);
    doc.enrolled = enrolled;
    if (b.course) doc.course = String(b.course).trim().slice(0, 120);

    if (enrolled) {
      const attendance = Number(b.attendance);
      const cgpa = Number(b.cgpa);
      const marks = Number(b.marks);
      if (
        Number.isNaN(attendance) ||
        attendance < 0 ||
        attendance > 100 ||
        Number.isNaN(cgpa) ||
        cgpa < 0 ||
        cgpa > 10 ||
        Number.isNaN(marks) ||
        marks < 0 ||
        marks > 100
      ) {
        return Response.json(
          { error: "Enrolled students must provide valid attendance (0-100), CGPA (0-10), and marks (0-100)." },
          { status: 400 }
        );
      }
    }
  } else {
    // Ensure the faculty's institute has an admissions settings entry
    const settings = db.collection("settings");
    const hasSetting = await settings.findOne({ key: "admission", institute });
    if (!hasSetting) {
      const cycle = getAdmissionCycle();
      await settings.insertOne({
        key: "admission",
        institute,
        location: `${institute} Main Campus`,
        cycle: cycle.cycleLabel,
        dates: cycle.datesSummary,
        responseWindowDays: 7,
        info: `${institute} official admissions portal. ${cycle.datesSummary}. Programs: B.Tech (4 yrs), BCA (3 yrs), MCA/M.Tech/MBA (2 yrs).`,
        courses: getDefaultCoursesText(institute),
      });
    }
  }

  const { insertedId } = await users.insertOne(doc);
  await startSession(insertedId.toString());

  return Response.json({
    role,
    institute,
    enrolled: doc.enrolled ?? false,
  });
}
