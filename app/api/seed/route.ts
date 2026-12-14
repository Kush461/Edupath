import { getDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function GET() {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
  const db = await getDb();
  const users = db.collection("users");

  const demo = [
    {
      email: "student@demo.com",
      name: "Aarav Sharma",
      role: "student",
      institute: "NIT Jamshedpur",
      enrolled: true,
      password: "student123",
      record: {
        cgpa: 7.4,
        attendance: 68,
        marks: 62,
        course: "B.Tech CSE · 3rd Year",
        skills: "JavaScript, React, Python, SQL, Git",
        goal: "Full Stack Developer at a product company",
        verifiedSkills: ["Git", "HTML"],
        showcaseSkills: ["Git"],
      },
    },
    {
      email: "faculty@demo.com",
      name: "Dr. Meera Nair",
      role: "faculty",
      institute: "NIT Jamshedpur",
      password: "faculty123",
      record: {},
    },
  ];

  for (const { password, record, ...user } of demo) {
    await users.updateOne(
      { email: user.email },
      {
        $set: {
          ...user,
          passwordHash: hashPassword(password),
        },
        $setOnInsert: {
          ...record,
        },
      },
      { upsert: true }
    );
  }

  return Response.json({ seeded: demo.length, institute: "NIT Jamshedpur" });
}
