// Supabase Edge Function "family-admin": account management that needs admin rights.
//   create_family  – a newly signed-up user (no profile yet) becomes the first parent of a brand-new, empty family
//   add_kid        – parent adds a child login (email + password), name, grade; subjects start OFF
//   add_parent     – parent adds a co-parent login to the same family
//   set_password   – parent sets a new password for one of their children
//   remove_kid     – parent deletes a child's account and all of that child's data
// Every action checks the caller with their own login; the admin key is used only after that check.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const txt = (v: unknown, n: number) => String(v ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const STARTER = [["🥉 Bronze", 500, 50], ["🥈 Silver", 1000, 100], ["🥇 Gold", 2500, 300], ["💎 Diamond", 5000, 700]];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!, serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return json({ error: "Server is missing SUPABASE_SERVICE_ROLE_KEY" }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // who is calling?
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = await admin.auth.getUser(token);
  const me = who?.user; if (!me) return json({ error: "Please sign in" }, 401);
  const { data: myProfile } = await admin.from("profiles").select("*").eq("user_id", me.id).maybeSingle();

  let b: any; try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const action = String(b?.action ?? "");

  // ---- a new account starts its own family ----
  if (action === "create_family") {
    if (myProfile) return json({ error: "This account already belongs to a family" }, 400);
    const name = txt(b.parent_name, 40) || (me.email ?? "Parent").split("@")[0];
    const { data: fam, error: fe } = await admin.from("families").insert({ name: txt(b.family_name, 60) || `${name}'s family` }).select("id").single();
    if (fe) return json({ error: fe.message }, 500);
    const { error: pe } = await admin.from("profiles").insert({ user_id: me.id, role: "parent", display_name: name, family_id: fam.id, email: me.email });
    if (pe) { await admin.from("families").delete().eq("id", fam.id); return json({ error: pe.message }, 500); }
    await admin.from("milestones").insert(STARTER.map(([t, p, e]) => ({ title: t, points: p, max_egp: e, family_id: fam.id })));
    return json({ ok: true, family_id: fam.id });
  }

  // everything else: parents only, inside their own family
  if (!myProfile || myProfile.role !== "parent" || !myProfile.family_id) return json({ error: "Parents only" }, 403);
  const fam = myProfile.family_id as string;
  const myKid = async (id: string) => { const { data } = await admin.from("profiles").select("user_id").eq("user_id", id).eq("family_id", fam).eq("role", "student").maybeSingle(); return !!data; };

  if (action === "add_kid" || action === "add_parent") {
    const email = txt(b.email, 120).toLowerCase(), password = String(b.password ?? ""), name = txt(b.name, 40);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter a valid email (it can be a made-up one, e.g. sara@family.local)" }, 400);
    if (password.length < 6) return json({ error: "Password must be at least 6 characters" }, 400);
    if (!name) return json({ error: "Enter a name" }, 400);
    const grade = action === "add_kid" ? Math.round(Number(b.grade)) : null;
    if (action === "add_kid" && !(grade! >= 1 && grade! <= 12)) return json({ error: "Choose a grade from 1 to 12" }, 400);
    const { data: u, error: ue } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
    if (ue || !u?.user) return json({ error: /already/i.test(ue?.message ?? "") ? "That email is already used by another account" : (ue?.message ?? "Could not create the account") }, 400);
    const { error: pe } = await admin.from("profiles").insert({ user_id: u.user.id, role: action === "add_kid" ? "student" : "parent", display_name: name, family_id: fam, grade, subjects: [], email });
    if (pe) { await admin.auth.admin.deleteUser(u.user.id); return json({ error: pe.message }, 500); }
    if (action === "add_kid") await admin.from("kid_control").insert({ student_id: u.user.id, family_id: fam });
    return json({ ok: true, user_id: u.user.id });
  }

  if (action === "set_password") {
    const kid = String(b.kid ?? ""), password = String(b.password ?? "");
    if (!(await myKid(kid))) return json({ error: "Not your child" }, 403);
    if (password.length < 6) return json({ error: "Password must be at least 6 characters" }, 400);
    const { error } = await admin.auth.admin.updateUserById(kid, { password });
    return error ? json({ error: error.message }, 400) : json({ ok: true });
  }

  if (action === "remove_kid") {
    const kid = String(b.kid ?? "");
    if (!(await myKid(kid))) return json({ error: "Not your child" }, 403);
    const { data: files } = await admin.from("problem_images").select("path").eq("student_id", kid);
    if (files?.length) await admin.storage.from("problems").remove(files.map((f: { path: string }) => f.path));
    const { error } = await admin.auth.admin.deleteUser(kid);   // profile, answers, wishes, settings… are removed by "on delete cascade"
    return error ? json({ error: error.message }, 400) : json({ ok: true });
  }

  return json({ error: "Unknown action" }, 400);
});
