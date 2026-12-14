import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { checkPassword, startSession } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const db = await getDb();
  const user = await db.collection("users").findOne({ email: String(email).trim().toLowerCase() });
  if (!user || !checkPassword(String(password), user.passwordHash))
    return Response.json({ error: "Wrong email or password" }, { status: 401 });
  await startSession(user._id.toString());
  return Response.json({ role: user.role });
}

export async function DELETE() {
  (await cookies()).delete("session");
  return Response.json({ ok: true });
}