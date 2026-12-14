import { getUser } from "@/lib/auth";
import { askAI } from "@/lib/llm";

export async function POST(req: Request) {
  const user = await getUser();
  if (user?.role !== "student") {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  const b = await req.json();
  const topic = String(b.topic ?? "").trim().slice(0, 300);
  const mode = String(b.mode ?? "explain");
  if (!topic) return Response.json({ error: "Enter a topic or question" }, { status: 400 });

  try {
    if (mode === "flashcards") {
      const raw = await askAI(`Create 5 concise study flashcards for a college student learning: "${topic}".
Return only JSON: {"cards":[{"front":"concise question or term","back":"clear 1-2 sentence answer"}]}`);
      const parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
      if (!Array.isArray(parsed.cards) || parsed.cards.length === 0) {
        throw new Error("Bad flashcards");
      }
      return Response.json({ mode: "flashcards", cards: parsed.cards.slice(0, 6) });
    }

    if (mode === "plan") {
      const raw = await askAI(`Build a focused 3-step exam revision plan for a ${String(user.course || "college")} student studying: "${topic}".
Return only JSON: {"goal":"1 sentence summary","sessions":[{"title":"Session title","minutes":30,"checklist":["specific action 1","specific action 2"]}]}`);
      const parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
      if (!Array.isArray(parsed.sessions)) throw new Error("Bad plan");
      return Response.json({ mode: "plan", plan: parsed });
    }

    const raw = await askAI(`Explain "${topic}" to a ${String(user.course || "college")} student using the Feynman method.
Return only JSON: {"coreIdea":"2 clear sentences","analogy":"1 relatable analogy","pitfalls":["common mistake 1","common mistake 2"],"checkQuestion":"1 short self-test question","checkAnswer":"short answer"}`);
    const parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    return Response.json({ mode: "explain", explanation: parsed });
  } catch {
    return Response.json(
      { error: "Study Coach could not generate right now. Try again shortly." },
      { status: 502 }
    );
  }
}
