import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { askAI } from "@/lib/llm";
import { ALL_TAXONOMY_SKILLS } from "@/lib/roles";

type Question = {
  q: string;
  code?: string;
  topic?: string;
  difficulty?: "Foundational" | "Applied" | "Debugging";
  options: string[];
  answer: number;
  explanation?: string;
};

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET() {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);

  const attempts = await (await getDb())
    .collection("quizzes")
    .find(
      { userId: user._id, done: true },
      { projection: { questions: 0 } }
    )
    .sort({ finishedAt: -1 })
    .limit(12)
    .toArray();

  return Response.json({ attempts });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const { skill } = await req.json();
  const cleanSkill = String(skill ?? "").trim();

  const claimed = String(user.skills ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const known = new Set([
    ...ALL_TAXONOMY_SKILLS.map((s) => s.toLowerCase()),
    ...((user.resume?.skills as string[]) ?? []).map((s) => s.toLowerCase()),
    ...claimed.map((s) => s.toLowerCase()),
  ]);

  if (!cleanSkill || !known.has(cleanSkill.toLowerCase())) {
    return fail("Unknown skill");
  }

  const quizzes = (await getDb()).collection("quizzes");
  const cooldownMs = 2 * 60 * 1000;
  const recent = await quizzes.findOne({
    userId: user._id,
    skill: cleanSkill,
    done: true,
    passed: false,
    startedAt: { $gt: new Date(Date.now() - cooldownMs) },
  });
  if (recent) {
    const secsLeft = Math.max(
      10,
      Math.ceil((cooldownMs - (Date.now() - new Date(recent.startedAt).getTime())) / 1000)
    );
    return fail(
      `Review your explanations and wait ${secsLeft}s before retaking ${cleanSkill}`,
      429
    );
  }

  let questions: Question[];
  try {
    const raw = await askAI(`Create a 5-question progressive technical skill verification quiz for "${cleanSkill}" aimed at a ${String(user.course || "CS/Engineering")} student.
Structure the 5 questions in order:
1) Foundational concept
2) Applied real-world scenario
3) Applied architecture/tradeoff
4) Debugging / edge-case / output prediction
5) Debugging / best-practice pitfall

Return ONLY a valid JSON array of 5 objects with this exact shape:
[{"q":"question text","code":"optional short 1-4 line snippet or empty string","topic":"2-3 word subtopic","difficulty":"Foundational"|"Applied"|"Debugging","options":["opt A","opt B","opt C","opt D"],"answer":0,"explanation":"1 crisp sentence explaining why the correct option wins"}]
"answer" must be 0, 1, 2, or 3. Keep options distinct and unambiguous.`);

    questions = JSON.parse(raw.slice(raw.indexOf("["), raw.lastIndexOf("]") + 1));
    if (
      questions.length !== 5 ||
      !questions.every((x) => x.options?.length === 4 && [0, 1, 2, 3].includes(x.answer))
    ) {
      throw new Error("Bad quiz");
    }
  } catch (err){
    console.error("Quiz failed:", err);
    return fail("Could not generate the quiz right now. Try again.", 502);
  }

  const { insertedId } = await quizzes.insertOne({
    userId: user._id,
    skill: cleanSkill,
    questions,
    startedAt: new Date(),
    done: false,
  });

  return Response.json({
    quizId: insertedId,
    skill: cleanSkill,
    questions: questions.map(({ q, code, topic, difficulty, options }) => ({
      q,
      code: code || undefined,
      topic: topic || cleanSkill,
      difficulty: difficulty || "Applied",
      options,
    })),
  });
}

export async function PUT(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const { quizId, answers } = await req.json();
  if (!ObjectId.isValid(quizId)) return fail("Invalid quiz");

  const db = await getDb();
  const existing = await db
    .collection("quizzes")
    .findOne({ _id: new ObjectId(String(quizId)), userId: user._id, done: false });
  if (!existing) return fail("Quiz already submitted");

  const qs = existing.questions as Question[];
  const score = qs.filter((x, i) => answers?.[i] === x.answer).length;
  const elapsedMs = Date.now() - new Date(existing.startedAt).getTime();
  const timeTakenSec = Math.max(1, Math.round(elapsedMs / 1000));
  const late = elapsedMs > 180000;
  const passed = !late && score >= 4;

  const missedTopics = Array.from(
    new Set(
      qs
        .filter((x, i) => answers?.[i] !== x.answer)
        .map((x) => x.topic || existing.skill)
    )
  );

  await db.collection("quizzes").updateOne(
    { _id: existing._id },
    {
      $set: {
        done: true,
        finishedAt: new Date(),
        score,
        passed,
        late,
        timeTakenSec,
        missedTopics,
      },
    }
  );

  if (passed) {
    await db.collection("users").updateOne(
      { _id: user._id },
      { $addToSet: { verifiedSkills: existing.skill } }
    );
  }

  return Response.json({
    score,
    passed,
    late,
    timeTakenSec,
    missedTopics,
    correct: qs.map((x) => x.answer),
    explanations: qs.map((x) => x.explanation ?? ""),
  });
}

export async function PATCH(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") return fail("Not allowed", 403);
  const { skill } = await req.json();
  if (!user.verifiedSkills?.includes(skill)) return fail("Skill is not verified");
  await (await getDb()).collection("users").updateOne(
    { _id: user._id },
    { $addToSet: { showcaseSkills: skill } }
  );
  return Response.json({ ok: true });
}
