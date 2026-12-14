import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { getAsker } from "@/lib/asker";

export async function GET() {
  const db = await getDb();
  const questions = db.collection("questions");
  const user = await getUser();

  if (user?.role === "faculty") {
    const institute = String(user.institute || "NIT Jamshedpur");
    const [pendingQuestions, pendingApplications] = await Promise.all([
      questions.countDocuments({
        answer: { $exists: false },
        $or: [
          { institute },
          ...(institute === "NIT Jamshedpur" ? [{ institute: { $exists: false } }] : []),
        ],
      }),
      db.collection("applications").countDocuments({
        institute,
        status: "Pending Review",
        deadlineAt: { $gte: new Date() },
      }),
    ]);

    return Response.json({
      count: pendingQuestions + pendingApplications,
      pendingQuestions,
      pendingApplications,
      institute,
      mine: [],
    });
  }

  const asker = await getAsker();
  const mine = asker
    ? await questions.find({ asker }).sort({ at: -1 }).limit(10).toArray()
    : [];
  return Response.json({
    count: mine.filter((q) => q.answer && !q.seen).length,
    mine,
  });
}

export async function PUT(req: Request) {
  const faculty = await getUser();
  if (faculty?.role !== "faculty") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const institute = String(faculty.institute || "NIT Jamshedpur");
  const { id, answer } = await req.json();
  const text = String(answer ?? "").trim().slice(0, 500);
  if (!ObjectId.isValid(id) || !text) {
    return Response.json({ error: "Write an answer" }, { status: 400 });
  }

  const db = await getDb();
  const q = await db.collection("questions").findOneAndUpdate(
    { _id: new ObjectId(String(id)), answer: { $exists: false } },
    { $set: { answer: text, seen: false, answeredBy: faculty.email } }
  );
  if (!q) return Response.json({ error: "Already answered" }, { status: 400 });

  const qInstitute = String(q.institute || institute);
  const settings = db.collection("settings");
  const doc = await settings.findOne({ key: "admission", institute: qInstitute });
  if (doc) {
    await settings.updateOne(
      { _id: doc._id },
      { $set: { info: `${doc.info}\nQ: ${q.question}\nA: ${text}` } }
    );
  }
  return Response.json({ ok: true });
}

export async function PATCH() {
  const asker = await getAsker();
  if (asker) {
    await (await getDb())
      .collection("questions")
      .updateMany({ asker, answer: { $exists: true } }, { $set: { seen: true } });
  }
  return Response.json({ ok: true });
}
