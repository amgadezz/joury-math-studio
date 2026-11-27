// Supabase Edge Function: turns a parent's problem photo into new practice questions with Google Gemini (free tier).
// Questions are saved with status 'review' — a parent must approve them before Joury can see them (enforced by RLS).
// Secrets needed (Supabase → Edge Functions → Secrets): GEMINI_API_KEY   (optional: GEMINI_MODEL)
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { encodeBase64 } from "jsr:@std/encoding@1.0.5/base64";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Chapter = { id: string; title: string; lessons: string[] };
type Q = { chapter: string; lesson: number; type: "input" | "mcq"; prompt: string; answer: string; options?: string[]; steps: string[] };

const SCHEMA = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          chapter: { type: "STRING" }, lesson: { type: "INTEGER" }, type: { type: "STRING", enum: ["input", "mcq"] },
          prompt: { type: "STRING" }, answer: { type: "STRING" }, options: { type: "ARRAY", items: { type: "STRING" } },
          steps: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: ["chapter", "lesson", "type", "prompt", "answer", "steps"],
      },
    },
  },
  required: ["questions"],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY secret is not set in Supabase" }, 500);

  // act AS the signed-in parent, so all normal security rules apply
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data: role } = await sb.rpc("app_role");
  if (role !== "parent") return json({ error: "Parents only" }, 403);

  let body: { photo_id?: number; chapters?: Chapter[] };
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const chapters = (body.chapters ?? []).filter((c) => c && typeof c.id === "string" && Array.isArray(c.lessons)).slice(0, 40);
  if (!body.photo_id || !chapters.length) return json({ error: "photo_id and chapters are required" }, 400);

  const { data: photo, error: pe } = await sb.from("problem_images").select("*").eq("id", body.photo_id).maybeSingle();
  if (pe || !photo) return json({ error: "Photo not found" }, 404);
  const fail = async (msg: string, status = 500) => { await sb.from("problem_images").update({ ai_status: "error", ai_error: msg.slice(0, 300) }).eq("id", photo.id); return json({ error: msg }, status); };
  await sb.from("problem_images").update({ ai_status: "processing", ai_error: null }).eq("id", photo.id);

  const file = await sb.storage.from("problems").download(photo.path);
  if (file.error || !file.data) return fail("Could not read the photo");
  const b64 = encodeBase64(new Uint8Array(await file.data.arrayBuffer()));

  const fixed = photo.chapter ? chapters.find((c) => c.id === photo.chapter) : null;
  const list = (fixed ? [fixed] : chapters).map((c) => `${c.id} "${c.title}": ${c.lessons.map((l, i) => `${i}=${l}`).join("; ")}`).join("\n");
  const prompt = `You are a Cambridge Primary Mathematics Year 6 teacher writing practice questions for an 11-year-old girl.
The photo shows a workbook problem she found hard.${photo.note ? ` Parent's note: "${photo.note}".` : ""}
1. Work out what skill the problem tests.
2. Write 4 NEW practice questions on the same skill (change the numbers and context; do not copy the original). Start easier and get slightly harder.
3. Use British English, short sentences, child-friendly contexts. No names of real people, no personal data.
Rules for each question:
- chapter: one id from the list below${fixed ? ` (use ${fixed.id})` : ""}; lesson: the lesson number (integer) from that chapter's list${photo.lesson != null ? ` (prefer ${photo.lesson})` : ""}.
- type "input" (typed answer) or "mcq" (4 options, exactly one correct, answer must be one of the options).
- answer: exact and short (a number like 48 or 0.75, a fraction like 3/4, or a word); no units unless needed.
- steps: exactly 3 short coaching steps that lead to the answer; the first step must be a hint that does not give the answer away.
- Double-check every answer by calculation.
Chapters:\n${list}`;

  // Free-tier models are sometimes overloaded (503) or rate-limited (429): retry, then fall back to other free models.
  const models = [...new Set([Deno.env.get("GEMINI_MODEL"), "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash", "gemini-2.5-flash-lite"].filter(Boolean))] as string[];
  const payload = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: b64 } }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0.4 },
  });
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let res: Response | null = null, lastErr = "";
  outer: for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: payload,
        });
      } catch { lastErr = "Could not reach Gemini"; res = null; await sleep(1500); continue; }
      if (res.ok) break outer;
      const detail = (await res.text()).slice(0, 160);
      lastErr = `Gemini ${model} error ${res.status}: ${detail}`;
      if (res.status === 404 || res.status === 400) continue outer;        // model not available on this key: try the next one
      if (res.status === 429 || res.status >= 500) { await sleep(attempt ? 4000 : 2000); continue; }   // busy / limit: wait, retry, then next model
      break outer;                                                         // other errors (e.g. bad key): stop
    }
  }
  if (!res || !res.ok) {
    if (/ 403| 401/.test(lastErr) || /API key/i.test(lastErr)) return fail("Gemini rejected the API key: check the GEMINI_API_KEY secret", 502);
    if (/ 429/.test(lastErr)) return fail("Gemini free limit reached: try again later or tomorrow", 429);
    if (/ 5\d\d/.test(lastErr)) return fail("Gemini is busy right now (503): try again in a few minutes", 503);
    return fail(lastErr || "Gemini did not answer");
  }

  let qs: Q[] = [];
  try {
    const out = await res.json();
    const text = out?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    qs = JSON.parse(text).questions ?? [];
  } catch { return fail("Gemini returned an unreadable answer"); }

  // validate + clean before anything is saved
  const ids = new Map(chapters.map((c) => [c.id, c]));
  const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const rows = qs.slice(0, 6).map((q) => {
    const c = ids.get(q.chapter) ?? fixed ?? ids.get(photo.chapter) ?? null;
    if (!c) return null;
    const lesson = Number.isInteger(q.lesson) && q.lesson >= 0 && q.lesson < c.lessons.length ? q.lesson : (photo.lesson ?? 0);
    const promptText = clean(q.prompt, 400), answer = clean(q.answer, 60);
    const steps = (q.steps ?? []).map((s) => clean(s, 200)).filter(Boolean).slice(0, 4);
    if (!promptText || !answer || !steps.length) return null;
    let type: "input" | "mcq" = q.type === "mcq" ? "mcq" : "input", options: string[] | null = null;
    if (type === "mcq") {
      const o = [...new Set((q.options ?? []).map((x) => clean(x, 60)).filter(Boolean))];
      if (!o.includes(answer)) o.unshift(answer);
      options = o.slice(0, 4);
      if (options.length < 2) { type = "input"; options = null; }
    }
    return { chapter: c.id, lesson, type, prompt: promptText, answer, options, steps, visual: null, source: "photo-ai", status: "review", active: true, photo_id: photo.id, created_by: "Gemini (from photo)" };
  }).filter(Boolean);

  if (!rows.length) return fail("Gemini could not make questions from this photo");
  const ins = await sb.from("custom_questions").insert(rows);
  if (ins.error) return fail("Could not save questions: " + ins.error.message);
  await sb.from("problem_images").update({ ai_status: "done", ai_error: null, status: "used" }).eq("id", photo.id);
  return json({ ok: true, count: rows.length });
});
