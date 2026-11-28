// Supabase Edge Function: turns a parent's problem photo into new practice questions using FREE AI services.
// Questions are saved with status 'review' — a parent must approve them before the child can see them (enforced by RLS).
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
type Q = { chapter: string; lesson: number; difficulty?: number; target_time_sec?: number; type: "input" | "mcq"; prompt: string; answer: string; options?: string[]; steps: string[] };

const PROPS = {
  chapter: { type: "string" }, lesson: { type: "integer" }, difficulty: { type: "integer" }, target_time_sec: { type: "integer" }, type: { type: "string", enum: ["input", "mcq"] },
  prompt: { type: "string" }, answer: { type: "string" }, options: { type: "array", items: { type: "string" } },
  steps: { type: "array", items: { type: "string" } },
  visual: { type: "string" },   // JSON text describing ONE diagram from the app's templates (validated below), or ""
};
const REQ = ["chapter", "lesson", "difficulty", "target_time_sec", "type", "prompt", "answer", "options", "steps", "visual"];

// ---------- diagrams: the AI picks one of the app's own templates; we validate every field ----------
const VISUAL_GUIDE = `- visual: a JSON string for ONE helpful diagram (or "" if none helps). Use exactly one of these formats:
  {"type":"numberline","min":0,"max":20,"step":2,"points":[{"v":6,"label":"6"}],"jumps":[{"from":0,"to":6,"label":"+6"}]}
  {"type":"placevalue","numbers":["4.75","47.5"],"badge":"× 10: digits move 1 place left"}
  {"type":"areagrid","colHeads":["30","4"],"rowHeads":["20","5"],"cells":[["600","80"],["150","20"]],"summary":"34 × 25 = 850"}
  {"type":"venn","leftLabel":"Factors of 12","rightLabel":"Factors of 18","left":["4","12"],"both":["1","2","3","6"],"right":["9","18"]}
  {"type":"function","input":"n = 4","rule":"× 3 + 2","output":"14","summary":"3 × 4 + 2 = 14"}
  {"type":"polygon","sides":6,"label":"hexagon: 6 sides"}   (REGULAR polygons only: all sides and angles equal)
  {"type":"shape","points":[[1,1],[5,4],[9,1],[5,9]],"vertexLabels":["A","B","C","D"],"sideLabels":["","","5 cm",""],"label":"concave quadrilateral"}
     (ANY other polygon: give each corner as [x,y] on a 0–10 grid in order around the shape. Use it for concave shapes (a dent pointing inward),
      irregular shapes, triangles (scalene, isosceles, right-angled), and shapes with labelled corners or side lengths.)
  {"type":"quadrilateral","shape":"rhombus","props":["4 equal sides","opposite angles equal"]}   (shape: square|rectangle|rhombus|parallelogram|trapezium|kite)
  {"type":"circle","r":5,"show":"radius"}   (show: radius|diameter|chord|circumference|centre)
  {"type":"averages","values":[3,5,5,8,9],"mode":"median","result":5}   (mode: mean|median|mode|range)
  {"type":"fraction","bars":[{"n":3,"d":4,"label":"3/4"},{"n":6,"d":8,"label":"6/8"}]}
  {"type":"angle","deg":135,"label":"obtuse angle"}  or  {"type":"angle","total":180,"parts":[{"deg":70,"label":"70°"},{"deg":110,"label":"?"}]}
  {"type":"grid","size":10,"points":[{"x":3,"y":5,"label":"A"}]}
  {"type":"compass","from":"N","to":"E","label":"90° clockwise"}
  DIAGRAM RULES (very important):
  * The diagram must show EXACTLY what the question describes: the same number of sides, the same numbers, a dent if it says concave,
    right angles if it says right-angled, equal sides if it says equal. Check this before answering.
  * If the shape is not a regular polygon or one of the 6 named quadrilaterals, use "shape" with exact points.
  * It must NOT reveal the final answer (write "?" where the answer would be). Never write the answer word in the label.
  * Labels: at most 28 characters, plain words (e.g. "a 5-sided shape").
  * If none of the formats can show the question accurately, use "" (no diagram). No diagram is better than a misleading one.`;

const num = (v: unknown, lo: number, hi: number) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 1e6) / 1e6 : null; };
const str = (v: unknown, n = 40) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const strs = (a: unknown, max: number, n = 24) => (Array.isArray(a) ? a : []).slice(0, max).map((x) => str(x, n));
const PV_INT = ["O", "T", "H", "Th", "TTh", "HTh", "M", "TM", "HM", "B", "TB", "HB"], PV_DEC = ["t", "h", "th"];

function cleanVisual(raw: unknown): Record<string, unknown> | null {
  let v: any = raw;
  if (typeof raw === "string") { if (!raw.trim()) return null; try { v = JSON.parse(raw); } catch { return null; } }
  if (!v || typeof v !== "object") return null;
  switch (v.type) {
    case "numberline": {
      const min = num(v.min, -1e6, 1e6), max = num(v.max, -1e6, 1e6); if (min == null || max == null || max <= min) return null;
      let step = num(v.step, 1e-4, 1e6) ?? (max - min) / 10; if ((max - min) / step > 40) step = (max - min) / 10;
      const inR = (x: number | null) => x != null && x >= min && x <= max;
      const points = (Array.isArray(v.points) ? v.points : []).slice(0, 6).map((p: any) => ({ v: num(p?.v, -1e6, 1e6), label: str(p?.label, 16) })).filter((p: any) => inR(p.v));
      const jumps = (Array.isArray(v.jumps) ? v.jumps : []).slice(0, 12).map((j: any) => ({ from: num(j?.from, -1e6, 1e6), to: num(j?.to, -1e6, 1e6), label: str(j?.label, 10) })).filter((j: any) => inR(j.from) && inR(j.to));
      const out: any = { type: "numberline", min, max, step, points }; if (jumps.length) out.jumps = jumps;
      const mid = num(v.mid, min, max); if (mid != null) out.mid = mid; return out;
    }
    case "placevalue": {   // AI gives numbers; we build the table columns exactly like the app does
      const nums = strs(v.numbers, 3, 16).filter((s) => /^-?\d{1,12}(\.\d{1,3})?$/.test(s.replace(/,/g, ""))).map((s) => s.replace(/,|-/g, ""));
      if (!nums.length) return null;
      let ints = 1, decs = 0; nums.forEach((s) => { const [i, d = ""] = s.split("."); ints = Math.max(ints, i.length); decs = Math.max(decs, d.length); });
      const cols = PV_INT.slice(0, ints).reverse().concat(decs ? ["•"] : [], PV_DEC.slice(0, decs));
      const rows = nums.map((s) => { const [i, d = ""] = s.split("."); const r = Array(ints - i.length).fill("").concat(i.split("")); if (decs) r.push("•"); return r.concat(d.padEnd(decs, " ").split("").map((c) => c.trim())); });
      return { type: "placevalue", cols, rows, badge: str(v.badge, 40) || undefined };
    }
    case "areagrid": {
      const colHeads = strs(v.colHeads, 4, 14), rowHeads = strs(v.rowHeads, 4, 14); if (!colHeads.length || !rowHeads.length) return null;
      const cells = rowHeads.map((_, r) => colHeads.map((_, c) => str(v.cells?.[r]?.[c], 14)));
      return { type: "areagrid", colHeads, rowHeads, cells, summary: str(v.summary, 44) };
    }
    case "venn": return { type: "venn", leftLabel: str(v.leftLabel, 22), rightLabel: str(v.rightLabel, 22), left: strs(v.left, 8, 8), both: strs(v.both, 8, 8), right: strs(v.right, 8, 8) };
    case "function": { const o = { type: "function", input: str(v.input, 18), rule: str(v.rule, 22), output: str(v.output, 18), summary: str(v.summary, 44) }; return o.input || o.rule ? o : null; }
    case "polygon": { const s = num(v.sides, 3, 10); return s ? { type: "polygon", sides: Math.round(s), label: str(v.label, 40) } : null; }
    case "shape": {
      const pts = (Array.isArray(v.points) ? v.points : []).slice(0, 12).map((p: any) => [num(Array.isArray(p) ? p[0] : p?.x, 0, 10), num(Array.isArray(p) ? p[1] : p?.y, 0, 10)]);
      if (pts.length < 3 || pts.some((p: any) => p[0] == null || p[1] == null)) return null;
      const uniq = new Set(pts.map((p: any) => p.join(","))); if (uniq.size < 3) return null;
      const out: any = { type: "shape", points: pts, label: str(v.label, 40) };
      const vl = strs(v.vertexLabels, pts.length, 6); if (vl.some(Boolean)) out.vertexLabels = vl;
      const sl = strs(v.sideLabels, pts.length, 8); if (sl.some(Boolean)) out.sideLabels = sl;
      return out;
    }
    case "quadrilateral": {
      const shapes = ["square", "rectangle", "rhombus", "parallelogram", "trapezium", "kite"]; if (!shapes.includes(v.shape)) return null;
      const out: any = { type: "quadrilateral", shape: v.shape, props: strs(v.props, 5, 40) };
      if (Array.isArray(v.angles) && v.angles.length === 4) out.angles = v.angles.map((a: unknown) => (a === "?" ? "?" : num(a, 1, 359) ?? "?")); return out;
    }
    case "circle": { const show = ["radius", "diameter", "chord", "circumference", "centre"].includes(v.show) ? v.show : "radius"; return { type: "circle", r: num(v.r, 0, 1000) ?? "", show }; }
    case "averages": {
      const values = (Array.isArray(v.values) ? v.values : []).slice(0, 10).map((x: unknown) => num(x, 0, 1e5)).filter((x: number | null) => x != null);
      if (values.length < 2) return null; const mode = ["mean", "median", "mode", "range"].includes(v.mode) ? v.mode : "mean";
      return { type: "averages", values, mode, result: num(v.result, -1e5, 1e5) ?? 0 };
    }
    case "fraction": {
      const bars = (Array.isArray(v.bars) ? v.bars : []).slice(0, 4).map((b: any) => { const d = num(b?.d, 1, 24), n = num(b?.n, 0, 24); return d && n != null && n <= d ? { n: Math.round(n), d: Math.round(d), label: str(b?.label, 10) || `${n}/${d}` } : null; }).filter(Boolean);
      return bars.length ? { type: "fraction", bars } : null;
    }
    case "angle": {
      if (Array.isArray(v.parts)) {
        const total = Number(v.total) === 360 ? 360 : 180;
        const parts = v.parts.slice(0, 4).map((p: any) => ({ deg: num(p?.deg, 1, 359), label: str(p?.label, 10) })).filter((p: any) => p.deg != null);
        const sum = parts.reduce((s: number, p: any) => s + p.deg, 0); return parts.length >= 2 && Math.abs(sum - total) < 0.5 ? { type: "angle", total, parts } : null;
      }
      const deg = num(v.deg, 1, 359); return deg ? { type: "angle", deg: Math.round(deg), label: str(v.label, 30) } : null;
    }
    case "grid": {
      const size = Math.round(num(v.size, 5, 12) ?? 10);
      const points = (Array.isArray(v.points) ? v.points : []).slice(0, 6).map((p: any) => ({ x: num(p?.x, 0, size), y: num(p?.y, 0, size), label: str(p?.label, 4) })).filter((p: any) => p.x != null && p.y != null);
      return points.length ? { type: "grid", size, points } : null;
    }
    case "compass": { const D = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]; return D.includes(v.from) && D.includes(v.to) ? { type: "compass", from: v.from, to: v.to, label: str(v.label, 30) } : null; }
    default: return null;
  }
}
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

type Kind = "questions" | "visual" | "solve";
type Try = { ok: true; data: any; by: string } | { ok: false; status: number; error: string };
const VIS_PROPS = { visual: { type: "string" } };
const SOLVE_PROPS = {
  problem: { type: "string" }, chapter: { type: "string" }, lesson: { type: "integer" }, difficulty: { type: "integer" },
  answer: { type: "string" }, steps: { type: "array", items: { type: "string" } }, visual: { type: "string" },
};
const schemaFor = (kind: Kind, gemini: boolean): any => {
  if (kind === "questions") return gemini ? GEMINI_SCHEMA : OR_SCHEMA;
  if (kind === "solve") { const s = { type: "object", properties: SOLVE_PROPS, required: Object.keys(SOLVE_PROPS), ...(gemini ? {} : { additionalProperties: false }) }; return gemini ? up(s) : s; }
  const s = { type: "object", properties: VIS_PROPS, required: ["visual"], ...(gemini ? {} : { additionalProperties: false }) };
  return gemini ? up(s) : s;
};
// read the model's reply for the requested kind
function readReply(kind: Kind, text: string): any {
  if (kind === "questions") { const qs = parseQuestions(text); return qs.length ? qs : null; }
  if (kind === "solve") { const t2 = text.replace(/```(?:json)?/gi, "").trim(), a2 = t2.indexOf("{"), b2 = t2.lastIndexOf("}"); try { const o = JSON.parse(a2 >= 0 && b2 > a2 ? t2.slice(a2, b2 + 1) : t2); return o && o.answer ? o : null; } catch { return null; } }
  const t = text.replace(/```(?:json)?/gi, "").trim(), a = t.indexOf("{"), b = t.lastIndexOf("}");
  try { const o = JSON.parse(a >= 0 && b > a ? t.slice(a, b + 1) : t); return o?.visual ?? (o?.type ? o : null); } catch { return null; }
}

async function tryGemini(key: string, model: string, prompt: string, b64: string | null, kind: Kind): Promise<Try> {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }, ...(b64 ? [{ inline_data: { mime_type: "image/jpeg", data: b64 } }] : [])] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schemaFor(kind, true), temperature: 0.4 },
    }),
  });
  if (!r.ok) return { ok: false, status: r.status, error: (await r.text()).slice(0, 160) };
  const out = await r.json();
  const text = out?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  const data = readReply(kind, text);
  return data ? { ok: true, data, by: `Gemini ${model}` } : { ok: false, status: 422, error: "unreadable answer" };
}

async function tryOpenRouter(key: string, model: string, prompt: string, b64: string | null, strict: boolean, kind: Kind): Promise<Try> {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "HTTP-Referer": "https://amgadezz.github.io/studypal/", "X-Title": "StudyPal" },
    body: JSON.stringify({
      model, temperature: 0.4,
      messages: [{ role: "user", content: [
        { type: "text", text: prompt + (kind === "solve" ? '\nReply with ONLY a JSON object: {"problem":"","chapter":"","lesson":0,"difficulty":1,"answer":"","steps":["",""],"visual":""}' : kind === "visual" ? '\nReply with ONLY a JSON object: {"visual":"<the diagram JSON as a string>"}' : '\nReply with ONLY a JSON object: {"questions":[{"chapter":"","lesson":0,"difficulty":1,"target_time_sec":45,"type":"input","prompt":"","answer":"","options":[],"steps":["","",""],"visual":""}]}') },
        ...(b64 ? [{ type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } }] : []),
      ] }],
      ...(strict ? { response_format: { type: "json_schema", json_schema: { name: kind, strict: true, schema: schemaFor(kind, false) } } } : {}),
    }),
  });
  if (!r.ok) return { ok: false, status: r.status, error: (await r.text()).slice(0, 160) };
  const out = await r.json();
  if (out?.error) return { ok: false, status: Number(out.error.code) || 502, error: String(out.error.message || "error").slice(0, 160) };
  const data = readReply(kind, String(out?.choices?.[0]?.message?.content ?? ""));
  return data ? { ok: true, data, by: `OpenRouter ${out?.model || model}` } : { ok: false, status: 422, error: "unreadable answer" };
}

// Try every service → key → model until one works. Busy/limited ones are skipped automatically.
async function generate(prompt: string, b64: string | null, kind: Kind = "questions", accept: (d: any) => boolean = () => true): Promise<{ data: any; by: string; tried: string[] } | { error: string; status: number; tried: string[] }> {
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
          try { r = svc === "gemini" ? await tryGemini(keys[k], model, prompt, b64, kind) : await tryOpenRouter(keys[k], model, prompt, b64, attempt === 0, kind); }
          catch (e) { r = { ok: false, status: 0, error: String(e).slice(0, 120) }; }
          tried.push(`${svc}#${k + 1} ${model}: ${r.ok ? "ok" : r.status}`);
          if (r.ok && accept(r.data)) return { data: r.data, by: r.by, tried };
          if (r.ok) { tried.push("(answer failed the checks)"); break; }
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
  let body: { photo_id?: number; chapters?: Chapter[] };
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const mode = (body as any).mode;
  if (!(role === "parent" || (role === "student" && mode === "solve"))) return json({ error: role ? "Not allowed" : "Parents only" }, 403);

  // ----- mode "solve": a child's "Ask for help" photo → transcribe, classify, solve. Saved as PENDING for a parent to check.
  // The answer is never returned to the caller; the child can only read it after a parent approves (enforced by RLS).
  if (mode === "solve") {
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceKey) return json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, 500);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey, { auth: { persistSession: false } });
    const pid = Number((body as any).photo_id);
    const { data: photo } = await sb.from("problem_images").select("*").eq("id", pid).maybeSingle();   // caller must be able to see it
    if (!photo || photo.source !== "student") return json({ error: "Problem not found" }, 404);
    const chs: Chapter[] = ((body as any).chapters ?? []).filter((c: Chapter) => c && typeof c.id === "string" && Array.isArray(c.lessons)).slice(0, 40);
    if (!chs.length) return json({ error: "chapters are required" }, 400);
    const sfail = async (msg: string, status = 500) => { await admin.from("problem_images").update({ ai_status: "error", ai_error: msg.slice(0, 300) }).eq("id", pid); return json({ error: msg }, status); };
    await admin.from("problem_images").update({ ai_status: "processing", ai_error: null }).eq("id", pid);
    const f = await admin.storage.from("problems").download(photo.path);
    if (f.error || !f.data) return sfail("Could not read the photo");
    const img = encodeBase64(new Uint8Array(await f.data.arrayBuffer()));
    const list2 = chs.map((c) => `${c.id} "${c.title}": ${c.lessons.map((l, i) => `${i}=${l}`).join("; ")}`).join("\n");
    const { data: kidP } = photo.student_id ? await admin.from("profiles").select("grade").eq("user_id", photo.student_id).maybeSingle() : { data: null };
    const sg = Number(kidP?.grade) || 6;
    const sprompt = `You are a kind primary/middle-school Mathematics teacher (Cambridge style) helping a Grade ${sg} student (about ${sg + 5} years old) with a homework problem they photographed.
1. problem: write out the problem from the photo exactly, in clear text (if there are several, take the first complete one).
2. chapter + lesson: which chapter id and lesson number (integer from that chapter's list) the problem practises.
3. difficulty: 1 = easy (one step), 2 = medium (two steps), 3 = challenge (several steps or a word problem).
4. Solve it carefully and double-check by calculation. answer: the final answer, short (a number like 48 or 0.75, a fraction like 3/4, a word, or a short phrase with units if needed).
5. steps: 3 to 5 short, friendly steps that teach HOW to solve it (method first, then working, then the answer). British English.
6. visual: one diagram that helps explain the SOLUTION (it may show the answer here).
${VISUAL_GUIDE.replace('- visual: a JSON string for ONE helpful diagram (or "" if none helps).', '- visual: a JSON string for ONE helpful diagram (or "" if none helps).').replace('  * It must NOT reveal the final answer (write "?" where the answer would be). Never write the answer word in the label.\n', '')}
Chapters:\n${list2}`;
    const g = await generate(sprompt, img, "solve", (d) => d && typeof d.answer === "string" && d.answer.trim() !== "");
    if ("error" in g) return sfail(g.error, g.status);
    const d = g.data, ids2 = new Map(chs.map((c) => [c.id, c])), c = ids2.get(d.chapter) ?? null;
    const lesson = c && Number.isInteger(d.lesson) && d.lesson >= 0 && d.lesson < c.lessons.length ? d.lesson : 0;
    const difficulty = Number.isInteger(d.difficulty) && d.difficulty >= 1 && d.difficulty <= 3 ? d.difficulty : 2;
    const steps = (Array.isArray(d.steps) ? d.steps : []).map((x: unknown) => str(x, 220)).filter(Boolean).slice(0, 5);
    const up1 = await admin.from("problem_solutions").upsert({ photo_id: pid, answer: str(d.answer, 120), steps, visual: cleanVisual(d.visual), status: "pending", made_by: g.by.slice(0, 80) });
    if (up1.error) return sfail("Could not save the solution: " + up1.error.message);
    await admin.from("problem_images").update({ ai_status: "done", ai_error: null, chapter: c?.id ?? null, lesson: c ? lesson : null, difficulty, problem_text: str(d.problem, 600) || null, help_status: "waiting" }).eq("id", pid);
    return json({ ok: true, chapter: c?.id ?? null, difficulty });   // no answer in the reply
  }
  // ----- mode "visual": add or replace the diagram of ONE question (text only, no photo) -----
  if ((body as any).mode === "visual") {
    const qid = Number((body as any).question_id), avoid = String((body as any).avoid ?? "").slice(0, 20);
    const pnote = String((body as any).note ?? "").replace(/[`$]/g, "").replace(/\s+/g, " ").trim().slice(0, 200);
    const { data: q } = await sb.from("custom_questions").select("*").eq("id", qid).maybeSingle();
    if (!q) return json({ error: "Question not found" }, 404);
    // use the parent's unsaved edits from the review card, if sent
    const B: any = body, txt = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);
    q.prompt = txt(B.prompt, 400) ?? q.prompt; q.answer = txt(B.answer, 60) ?? q.answer;
    if (Array.isArray(B.steps) && B.steps.length) q.steps = B.steps.slice(0, 4).map((x: unknown) => String(x).slice(0, 200));
    const vg = Number((body as any).grade) || 6;
    const vprompt = `You are a Mathematics teacher (Cambridge style). Design ONE simple diagram that helps a Grade ${vg} student understand this question.
Question: ${q.prompt}
${q.type === "mcq" && q.options?.length ? `Choices: ${q.options.join(" | ")}\n` : ""}Correct answer: ${q.answer}
Solution steps: ${(q.steps || []).join(" / ")}
${pnote ? `The parent asked for this in the diagram: "${pnote}". Follow it as long as it stays mathematically correct and does not reveal the answer.\n` : ""}${avoid ? `Use a different diagram type than "${avoid}" if another one fits.\n` : ""}${VISUAL_GUIDE.replace('- visual: a JSON string for ONE helpful diagram (or "" if none helps).', 'Put the diagram JSON (as a string) in the field "visual".')}`;
    const g = await generate(vprompt, null, "visual", (d) => cleanVisual(d) != null);
    if ("error" in g) return json({ error: g.error, tried: g.tried }, g.status);
    const visual = cleanVisual(g.data);
    const saved = await sb.from("custom_questions").update({ visual }).eq("id", qid);
    if (saved.error) return json({ error: "Could not save the diagram: " + saved.error.message }, 500);
    return json({ ok: true, visual, by: g.by });
  }

  const chapters = (body.chapters ?? []).filter((c) => c && typeof c.id === "string" && Array.isArray(c.lessons)).slice(0, 40);
  if (!body.photo_id || !chapters.length) return json({ error: "photo_id and chapters are required" }, 400);

  const { data: photo, error: pe } = await sb.from("problem_images").select("*").eq("id", body.photo_id).maybeSingle();
  if (pe || !photo) return json({ error: "Photo not found" }, 404);
  const fail = async (msg: string, status = 500, tried: string[] = []) => { await sb.from("problem_images").update({ ai_status: "error", ai_error: msg.slice(0, 300) }).eq("id", photo.id); return json({ error: msg, tried }, status); };
  await sb.from("problem_images").update({ ai_status: "processing", ai_error: null }).eq("id", photo.id);

  const file = await sb.storage.from("problems").download(photo.path);
  if (file.error || !file.data) return fail("Could not read the photo");
  const b64 = encodeBase64(new Uint8Array(await file.data.arrayBuffer()));

  const hint = photo.chapter ? chapters.find((c) => c.id === photo.chapter) : null;
  const chList = chapters.map((c) => `${c.id} "${c.title}": ${c.lessons.map((l, i) => `${i}=${l}`).join("; ")}`).join("\n");
  const qg = Math.min(12, Math.max(1, Math.round(Number((body as any).grade) || 6)));
  const prompt = `You are a Mathematics teacher (Cambridge style) writing practice questions for a Grade ${qg} student (about ${qg + 5} years old).
The photo shows a workbook problem the student found hard.${photo.note ? ` Parent's note: "${photo.note}".` : ""}
1. Work out what skill the problem tests.
2. Write 4 NEW practice questions on the same skill (change the numbers and context; do not copy the original). Start easier and get slightly harder.
3. Use British English, short sentences, child-friendly contexts. No names of real people, no personal data.
Rules for each question:
- chapter + lesson: YOU decide which chapter id and which lesson number (integer, from that chapter's list) each question practises, based on the skill in the photo.${hint ? ` The parent suggested chapter ${hint.id}${photo.lesson != null ? `, lesson ${photo.lesson}` : ""}: use it unless the problem clearly belongs to another chapter.` : ""} Questions may belong to different lessons if they practise different skills.
- difficulty: 1 = easy (one step, small numbers), 2 = medium (two steps), 3 = challenge (several steps or a word problem). Make the 4 questions roughly 1, 2, 2, 3.
- target_time_sec: expected seconds for a Grade ${qg} student to answer accurately (roughly 25–35 for difficulty 1, 45–60 for difficulty 2, 70–95 for difficulty 3).
- type "input" (typed answer, options = []) or "mcq" (4 options, exactly one correct, answer must be one of the options).
- answer: exact and short (a number like 48 or 0.75, a fraction like 3/4, or a word); no units unless needed.
- steps: exactly 3 short coaching steps that lead to the answer; the first step must be a hint that does not give the answer away.
- Double-check every answer by calculation.
- If a question asks the child to "look at" a shape, its visual MUST show that exact shape (otherwise rewrite the question so it does not need one).
${VISUAL_GUIDE}
Chapters:\n${chList}`;

  const g = await generate(prompt, b64, "questions");
  if ("error" in g) return fail(g.error, g.status, g.tried);
  const qsOut: Q[] = g.data;

  // validate + clean before anything is saved
  const ids = new Map(chapters.map((c) => [c.id, c]));
  const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const rows = qsOut.slice(0, 6).map((q) => {
    const c = ids.get(q.chapter) ?? hint ?? null;
    if (!c) return null;
    const lesson = Number.isInteger(q.lesson) && q.lesson >= 0 && q.lesson < c.lessons.length ? q.lesson : (c === hint && photo.lesson != null ? photo.lesson : 0);
    const difficulty = Number.isInteger(q.difficulty) && q.difficulty! >= 1 && q.difficulty! <= 3 ? q.difficulty : 2;
    const target_time_sec = Number.isInteger(q.target_time_sec) && q.target_time_sec! >= 10 && q.target_time_sec! <= 600 ? q.target_time_sec : (difficulty === 1 ? 30 : difficulty === 2 ? 50 : 80);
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
    return { subject: photo.subject || "math", grade: qg, chapter: c.id, lesson, difficulty, target_time_sec, type, prompt: promptText, answer, options, steps, visual: cleanVisual((q as any).visual), source: "photo-ai", status: "review", active: true, photo_id: photo.id, student_id: photo.student_id ?? null, created_by: `${g.by} (from photo)`.slice(0, 80) };
  }).filter(Boolean);

  if (!rows.length) return fail(`${g.by} could not make questions from this photo`, 502, g.tried);
  const ins = await sb.from("custom_questions").insert(rows);
  if (ins.error) return fail("Could not save questions: " + ins.error.message, 500, g.tried);
  const first: any = rows[0];
  await sb.from("problem_images").update({ ai_status: "done", ai_error: null, status: "used", ...(photo.chapter ? {} : { chapter: first.chapter, lesson: first.lesson }) }).eq("id", photo.id);
  return json({ ok: true, count: rows.length, by: g.by, tried: g.tried });
});
