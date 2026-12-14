import { GoogleGenAI } from "@google/genai";

const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function askAI(prompt: string): Promise<string> {
  try {
    const res = await gemini.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
    });
    if (!res.text) throw new Error("Empty reply");
    return res.text;
  } catch (err) {
    console.error("Gemini failed, trying Groq", err);
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res.ok) throw new Error(`Groq error ${res.status}`);
    const data = await res.json();
    return data.choices[0].message.content;
  }
}