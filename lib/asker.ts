import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { getUser } from "./auth";

export async function getAsker(create = false) {
  const user = await getUser();
  if (user) return `user:${user._id}`;
  const jar = await cookies();
  let id = jar.get("asker")?.value;
  if (!id && create) {
    id = randomUUID();
    jar.set("asker", id, { httpOnly: true, sameSite: "lax", maxAge: 2592000 });
  }
  return id ? `guest:${id}` : null;
}