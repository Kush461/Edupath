import { randomInt } from "node:crypto";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { getAsker } from "@/lib/asker";
import {
  getAdmissionCycle,
  getDefaultCoursesText,
  parseCoursesText,
} from "@/lib/institutes";

const VALID_DECISIONS = ["Pending Review", "Accepted", "Rejected"] as const;

export async function GET() {
  const db = await getDb();
  const user = await getUser();
  if (user?.role === "faculty") {
    const institute = String(user.institute || "NIT Jamshedpur");
    const all = await db
      .collection("applications")
      .find({ institute })
      .sort({ status: 1, deadlineAt: 1, submittedAt: -1 })
      .limit(40)
      .toArray();
    return Response.json({ applications: all, institute });
  }

  const asker = await getAsker();
  const filters: Record<string, unknown>[] = [];
  if (asker) filters.push({ asker });
  if (user?.email) filters.push({ email: String(user.email).toLowerCase() });

  const mine =
    filters.length > 0
      ? await db
          .collection("applications")
          .find({ $or: filters })
          .sort({ submittedAt: -1 })
          .limit(15)
          .toArray()
      : [];
  return Response.json({ applications: mine });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role === "faculty") {
    return Response.json(
      { error: "Faculty accounts cannot submit student admission proposals." },
      { status: 403 }
    );
  }
  if (user?.role === "student" && user.enrolled !== false) {
    return Response.json(
      { error: "Already-enrolled students cannot submit an admission application request." },
      { status: 403 }
    );
  }

  const b = await req.json();
  const name = String(b.name ?? "").trim().slice(0, 100);
  const email = String(b.email ?? "").trim().toLowerCase().slice(0, 120);
  const phone = String(b.phone ?? "").trim().slice(0, 30);
  const institute = String(b.institute ?? "").trim().slice(0, 120);
  const program = String(b.program ?? "").trim().slice(0, 80);
  const percentage = Number(b.percentage);
  const examName = String(b.examName ?? "").trim().slice(0, 40);
  const examValue = b.examValue !== undefined && b.examValue !== "" ? Number(b.examValue) : null;
  const note = String(b.note ?? "").trim().slice(0, 400);

  if (
    !name ||
    !email ||
    !institute ||
    !program ||
    Number.isNaN(percentage) ||
    percentage < 0 ||
    percentage > 100
  ) {
    return Response.json(
      { error: "Please provide valid name, email, target institute, program, and 12th % (0-100)." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const settingsDoc = await db.collection("settings").findOne({ key: "admission", institute });
  const coursesText = String(settingsDoc?.courses ?? getDefaultCoursesText(institute));
  const parsedCourses = parseCoursesText(coursesText);
  const matched = parsedCourses.find(
    (c) => c.name.toLowerCase() === program.toLowerCase()
  );

  const min12th = matched?.min12th ?? 0;
  let eligible = percentage >= min12th;
  if (matched && matched.metric !== "percent") {
    if (examValue === null || Number.isNaN(examValue) || examValue <= 0) {
      eligible = false;
    } else if (matched.metric === "rank") {
      eligible = eligible && examValue <= matched.cutoff;
    } else {
      eligible = eligible && examValue >= matched.cutoff;
    }
  }

  const responseWindowDays = Math.min(30, Math.max(1, Number(settingsDoc?.responseWindowDays ?? 7)));
  const submittedAt = new Date();
  const deadlineAt = new Date(submittedAt.getTime() + responseWindowDays * 86400000);

  const asker = await getAsker(true);
  const { sessionYear } = getAdmissionCycle();
  const refId = `EDU-${sessionYear}-${randomInt(1000, 9999)}`;
  const doc = {
    refId,
    asker,
    institute,
    name,
    email,
    phone,
    program,
    percentage,
    examName: examName || matched?.exam || "12th Board",
    examValue,
    cutoffRule: matched?.displayRule ?? `Min 12th >= ${min12th}%`,
    minCutoff: min12th,
    eligible,
    note,
    status: "Pending Review",
    decisionNote: "",
    submittedAt,
    deadlineAt,
  };

  await db.collection("applications").insertOne(doc);
  return Response.json({ ok: true, application: doc });
}

export async function PATCH(req: Request) {
  const faculty = await getUser();
  if (faculty?.role !== "faculty") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const facultyInstitute = String(faculty.institute || "NIT Jamshedpur");

  const b = await req.json();
  const id = String(b.id ?? "");
  const status = String(b.status ?? "");
  const decisionNote = String(b.decisionNote ?? "").trim().slice(0, 300);

  if (!ObjectId.isValid(id) || !VALID_DECISIONS.includes(status as (typeof VALID_DECISIONS)[number])) {
    return Response.json({ error: "Invalid decision update" }, { status: 400 });
  }

  const db = await getDb();
  const existing = await db.collection("applications").findOne({ _id: new ObjectId(id) });
  if (!existing) return Response.json({ error: "Proposal not found" }, { status: 404 });
  if (existing.institute !== facultyInstitute) {
    return Response.json(
      { error: `Only ${existing.institute} faculty can act on this proposal.` },
      { status: 403 }
    );
  }

  if (existing.deadlineAt && new Date(existing.deadlineAt).getTime() < Date.now()) {
    return Response.json(
      { error: "The review deadline for this proposal has already passed." },
      { status: 400 }
    );
  }

  await db.collection("applications").updateOne(
    { _id: existing._id },
    {
      $set: {
        status,
        decisionNote,
        decidedBy: faculty.email,
        decidedAt: new Date(),
      },
    }
  );

  // If accepted and the applicant has a student account, bind their accepted institute/course
  if (status === "Accepted") {
    await db.collection("users").updateOne(
      { email: existing.email, role: "student" },
      {
        $set: {
          institute: existing.institute,
          course: existing.program,
        },
      }
    );
  }

  return Response.json({ ok: true });
}
