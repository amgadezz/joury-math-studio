// Supabase Edge Function: turns a parent's problem photo into new practice questions using FREE AI services.
// Questions are saved with status 'review' — a parent must approve them before Joury can see them (enforced by RLS).
//
// Secrets (Supabase → Edge Functions → Secrets). Each can hold SEVERAL keys separated by commas:
//   GEMINI_API_KEY      e.g.  key1,key2          (Google AI Studio, free tier)
//   OPENROUTER_API_KEY  e.g.  sk-or-...,sk-or-... (openrouter.ai, free ":free" models)
// Optional:
//   AI_ORDER            default "gemini,openrouter"  (which service to try first)
//   GEMINI_MODELS       default "gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash,gemini-2.5-flash-lite"
//   OPENROUTER_MODELS   default "google/gemma-4-31b-it:free,nvidia/nemotron-3.5-super-vl:free,google/gemma-4-26b-a4b-it:free,openrouter/free"
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { encodeBase64 } from "jsr:@std/encoding@1.0.5/base64";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const list = (v: string | undefined, d: string) => (v && v.trim() ? v : d).split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Chapter = { id: string; title: string; lessons: string[] };
type Q = { chapter: string; lesson: number; type: "input" | "mcq"; prompt: string; answer: string; options?: string[]; steps: string[] };

const PROPS = {
  chapter: { type: "string" }, lesson: { type: "integer" }, type: { type: "string", enum: ["input", "mcq"] },
  prompt: { type: "string" }, answer: { type: "string" }, options: { type: "array", items: { type: "string" } },
  steps: { type: "array", items: { type: "string" } },
};
const REQ = ["chapter", "lesson", "type", "prompt", "answer", "options", "steps"];
// Gemini's schema dialect (upper-case types)
const up = (o: any): any => Array.isArray(o) ? o.map(up) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === "type" && typeof v === "string" ? v.toUpperCase() : up(v)])) : o;
const GEMINI_SCHEMA = up({ type: "object", properties: { questions: { type: "array", items: { type: "object", properties: PROPS, required: REQ } } }, required: ["questions"] });
const OR_SCHEMA = { type: "object", additionalProperties: false, required: ["questions"], properties: { questions: { type: "array", items: { type: "object", additionalProperties: false, properties: PROPS, required: REQ } } } };

// pull the {"questions":[...]} object out of a model's reply (handles ```json fences and extra text)
function parseQuestions(text: string): Q[] {
  const t = text.replace(/```(?:json)?/gi, "").trim();
  try { return JSON.parse(t).questions ?? []; } catch { /* fall through */ }
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)).questions ?? []; } catch { /* ignore */ } }
  return [];
}

type Try = { ok: true; qs: Q[]; by: string } | { ok: false; status: number; error: string };

async function tryGemini(key: string, model: string, prompt: string, b64: string): Promise<Try> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: "image/jpeg", data: b64 } }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: GEMINI_SCHEMA, temperature: 0.4 },
    }),
  });
  if (!r.ok) return { ok: false, status: r.status, error: (await r.text()).slice(0, 160) };
  const out = await r.json();
  const text = out?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  const qs = parseQuestions(text);
  return qs.length ? { ok: true, qs, by: `Gemini ${model}` } : { ok: false, status: 422, error: "unreadable answer" };
}

async function tryOpenRouter(key: string, model: string, prompt: string, b64: string, strict: boolean): Promise<Try> {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "HTTP-Referer": "https://amgadezz.github.io/joury-math-studio/", "X-Title": "Math Studio" },
    body: JSON.stringify({
      model, temperature: 0.4,
      messages: [{ role: "user", content: [
        { type: "text", text: prompt + '\nReply with ONLY a JSON object: {"questions":[{"chapter":"","lesson":0,"type":"input","prompt":"","answer":"","options":[],"steps":["","",""]}]}' },
        { type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } },
      ] }],
      ...(strict ? { response_format: { type: "json_schema", json_schema: { name: "questions", strict: true, schema: OR_SCHEMA } } } : {}),
    }),
  });
  if (!r.ok) return { ok: false, status: r.status, error: (await r.text()).slice(0, 160) };
  const out = await r.json();
  if (out?.error) return { ok: false, status: Number(out.error.code) || 502, error: String(out.error.message || "error").slice(0, 160) };
  const qs = parseQuestions(String(out?.choices?.[0]?.message?.content ?? ""));
  return qs.length ? { ok: true, qs, by: `OpenRouter ${out?.model || model}` } : { ok: false, status: 422, error: "unreadable answer" };
}

// Try every service → key → model until one works. Busy/limited ones are skipped automatically.
async function generate(prompt: string, b64: string): Promise<{ qs: Q[]; by: string; tried: string[] } | { error: string; status: number; tried: string[] }> {
  const gKeys = list(Deno.env.get("GEMINI_API_KEY"), ""), oKeys = list(Deno.env.get("OPENROUTER_API_KEY"), "");
  const gModels = list(Deno.env.get("GEMINI_MODELS") ?? Deno.env.get("GEMINI_MODEL"), "gemini-flash-latest,gemini-flash-lite-latest,gemini-2.5-flash,gemini-2.5-flash-lite");
  const oModels = list(Deno.env.get("OPENROUTER_MODELS"), "google/gemma-4-31b-it:free,nvidia/nemotron-3.5-super-vl:free,google/gemma-4-26b-a4b-it:free,openrouter/free");
  const order = list(Deno.env.get("AI_ORDER"), "gemini,openrouter");
  const tried: string[] = []; let busy = 0, limited = 0, badKey = 0, last = "";
  const started = Date.now();
  for (const svc of order) {
    const keys = svc === "gemini" ? gKeys : svc === "openrouter" ? oKeys : [];
    const models = svc === "gemini" ? gModels : oModels;
    for (let k = 0; k < keys.length; k++) {
      let keyDead = false;
      for (const model of models) {
        if (keyDead) break;
        if (Date.now() - started > 120_000) return { error: "AI services are slow right now: try again in a few minutes", status: 504, tried };
        for (let attempt = 0; attempt < 2; attempt++) {
          let r: Try;
          try { r = svc === "gemini" ? await tryGemini(keys[k], model, prompt, b64) : await tryOpenRouter(keys[k], model, prompt, b64, attempt === 0); }
          catch (e) { r = { ok: false, status: 0, error: String(e).slice(0, 120) }; }
          tried.push(`${svc}#${k + 1} ${model}: ${r.ok ? "ok" : r.status}`);
          if (r.ok) return { qs: r.qs, by: r.by, tried };
          last = `${svc} ${model} ${r.status}: ${r.error}`;
          if (r.status === 401 || r.status === 403) { badKey++; keyDead = true; break; }   // bad key → next key
          if (r.status === 429) { limited++; if (svc === "gemini") keyDead = /quota|per day|PerDay/i.test(r.error); break; } // limit → next model (or next key if daily quota)
          if (r.status === 404 || r.status === 400) break;                                // model unavailable → next model
          if (r.status === 422 && svc === "openrouter" && attempt === 0) continue;          // retry without strict JSON mode
          if (r.status >= 500 || r.status === 0) { busy++; await sleep(1500); continue; }  // busy → short wait, one retry
          break;
        }
      }
    }
  }
  if (!gKeys.length && !oKeys.length) return { error: "No AI key set: add GEMINI_API_KEY or OPENROUTER_API_KEY in Supabase secrets", status: 500, tried };
  if (badKey && !busy && !limited) return { error: "The AI keys were rejected: check the secrets in Supabase", status: 502, tried };
  if (limited && !busy) return { error: "Free limits reached on all keys: try again later or tomorrow", status: 429, tried };
  if (busy) return { error: "AI services are busy right now: try again in a few minutes", status: 503, tried };
  return { error: "No AI model could read this photo (" + last.slice(0, 120) + ")", status: 502, tried };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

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
  const fail = async (msg: string, status = 500, tried: string[] = []) => { await sb.from("problem_images").update({ ai_status: "error", ai_error: msg.slice(0, 300) }).eq("id", photo.id); return json({ error: msg, tried }, status); };
  await sb.from("problem_images").update({ ai_status: "processing", ai_error: null }).eq("id", photo.id);

  const file = await sb.storage.from("problems").download(photo.path);
  if (file.error || !file.data) return fail("Could not read the photo");
  const b64 = encodeBase64(new Uint8Array(await file.data.arrayBuffer()));

  const fixed = photo.chapter ? chapters.find((c) => c.id === photo.chapter) : null;
  const chList = (fixed ? [fixed] : chapters).map((c) => `${c.id} "${c.title}": ${c.lessons.map((l, i) => `${i}=${l}`).join("; ")}`).join("\n");
  const prompt = `You are a Cambridge Primary Mathematics Year 6 teacher writing practice questions for an 11-year-old girl.
The photo shows a workbook problem she found hard.${photo.note ? ` Parent's note: "${photo.note}".` : ""}
1. Work out what skill the problem tests.
2. Write 4 NEW practice questions on the same skill (change the numbers and context; do not copy the original). Start easier and get slightly harder.
3. Use British English, short sentences, child-friendly contexts. No names of real people, no personal data.
Rules for each question:
- chapter: one id from the list below${fixed ? ` (use ${fixed.id})` : ""}; lesson: the lesson number (integer) from that chapter's list${photo.lesson != null ? ` (prefer ${photo.lesson})` : ""}.
- type "input" (typed answer, options = []) or "mcq" (4 options, exactly one correct, answer must be one of the options).
- answer: exact and short (a number like 48 or 0.75, a fraction like 3/4, or a word); no units unless needed.
- steps: exactly 3 short coaching steps that lead to the answer; the first step must be a hint that does not give the answer away.
- Double-check every answer by calculation.
Chapters:\n${chList}`;

  const g = await generate(prompt, b64);
  if ("error" in g) return fail(g.error, g.status, g.tried);

  // validate + clean before anything is saved
  const ids = new Map(chapters.map((c) => [c.id, c]));
  const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const rows = g.qs.slice(0, 6).map((q) => {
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
    return { chapter: c.id, lesson, type, prompt: promptText, answer, options, steps, visual: null, source: "photo-ai", status: "review", active: true, photo_id: photo.id, created_by: `${g.by} (from photo)`.slice(0, 80) };
  }).filter(Boolean);

  if (!rows.length) return fail(`${g.by} could not make questions from this photo`, 502, g.tried);
  const ins = await sb.from("custom_questions").insert(rows);
  if (ins.error) return fail("Could not save questions: " + ins.error.message, 500, g.tried);
  await sb.from("problem_images").update({ ai_status: "done", ai_error: null, status: "used" }).eq("id", photo.id);
  return json({ ok: true, count: rows.length, by: g.by, tried: g.tried });
});
