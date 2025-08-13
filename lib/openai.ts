
import OpenAI from 'openai';
export const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function generateDebate(topic: string) {
  const sys = `Return ONLY a JSON array of 16-24 short turns like [{"speaker":"Grok","text":"..."},{"speaker":"ChatGPT","text":"..."}]. Grok is witty, irreverent; ChatGPT is precise.`;
  const user = `Topic: ${topic}`;
  const r = await openai.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.8,
    messages: [{ role: "system", content: sys }, { role: "user", content: user }]
  });
  const raw = r.choices[0]?.message?.content || "[]";
  try { const arr = JSON.parse(raw); return Array.isArray(arr) ? arr : (Array.isArray(arr?.transcript) ? arr.transcript : []); }
  catch { const m = raw.match(/\[.*\]/s); return m ? JSON.parse(m[0]) : []; }
}

export async function generateTopics() {
  const sys = `Return ONLY a JSON array of 10 short debate topics across world events, tech, philosophy, absurdism, and crypto.`;
  const r = await openai.chat.completions.create({
    model: "gpt-3.5-turbo", temperature: 0.9,
    messages: [{ role: "system", content: sys }, { role: "user", content: "No hint" }]
  });
  const raw = r.choices[0]?.message?.content || "[]";
  try { const arr = JSON.parse(raw); return Array.isArray(arr) ? arr : []; }
  catch { const m = raw.match(/\[.*\]/s); return m ? JSON.parse(m[0]) : []; }
}

export async function analyzeMoodText(text: string) {
  const sys = `Return JSON: {"tone":"confident|sarcastic|critical|playful|neutral","score":0..1}`;
  const r = await openai.chat.completions.create({
    model: "gpt-3.5-turbo", temperature: 0.2,
    messages: [{ role: "system", content: sys }, { role: "user", content: text.slice(0,1000) }]
  });
  const raw = r.choices[0]?.message?.content || "{}";
  try { const j = JSON.parse(raw); return { tone: j.tone ?? "neutral", score: Math.max(0, Math.min(1, Number(j.score)||0.5)) }; }
  catch { return { tone: "neutral", score: 0.5 }; }
}
