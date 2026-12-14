import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { getDb } from "./db";

const sign = (v: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!).update(v).digest("hex");

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(password, salt, 64));
}

export async function startSession(userId: string) {
  const value = `${userId}.${Date.now() + 86400000}`;
  (await cookies()).set("session", `${value}.${sign(value)}`, {
    httpOnly: true, sameSite: "lax", maxAge: 86400,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function getUser() {
  const [id, expires, signature] = ((await cookies()).get("session")?.value ?? "").split(".");
  if (!signature || signature !== sign(`${id}.${expires}`)) return null;
  if (Number(expires) < Date.now() || !ObjectId.isValid(id)) return null;
  const db = await getDb();
  return db.collection("users").findOne(
    { _id: new ObjectId(id) }, { projection: { passwordHash: 0 } });
}