/* Supabase sync layer with an offline queue. Requires supabase-js UMD loaded first (optional). */
(function () {
  const cfg = window.STUDIO_CONFIG || {};
  const configured = !!(cfg.SUPABASE_URL && /^https:\/\//.test(cfg.SUPABASE_URL) && cfg.SUPABASE_ANON_KEY && !/YOUR_/.test(cfg.SUPABASE_ANON_KEY));
  // separate login sessions for the student app and the parent monitor, even on the same browser
  const storageKey = /monitor/.test(location.pathname) ? 'studio-parent-auth' : 'studio-student-auth';
  const client = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { storageKey, persistSession: true, autoRefreshToken: true } }) : null;
  let me = null; // { id, role, name }
  const QKEY = 'joury_sync_queue_v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };
  const save = (q) => { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-5000))); } catch {} };
  let flushing = false;

  async function flush() {
    if (!client || flushing) return { ok: !client ? null : true, pending: load().length };
    const q = load(); if (!q.length) return { ok: true, pending: 0 };
    const { data: s } = await client.auth.getSession(); if (!s.session) return { ok: false, pending: q.length, needLogin: true };
    // Each queued answer belongs to the child who gave it. Only upload the signed-in child's rows
    // (the database stamps rows with the signed-in account), keep other children's rows for their next login.
    const uid = s.session.user.id;
    const mine = r => r._uid ? r._uid === uid : !!(me && me.id === uid && r.student === me.name);
    const own = q.filter(mine), others = q.filter(r => !mine(r));
    if (!own.length) return { ok: true, pending: 0 };
    flushing = true;
    try {
      for (let i = 0; i < own.length; i += 200) {
        const { error } = await client.from('attempts').insert(own.slice(i, i + 200).map(({ _uid, ...r }) => r));
        if (error) { save([...others, ...own.slice(i)]); return { ok: false, pending: own.length - i, error }; }
      }
      save([...others, ...load().slice(q.length)]); return { ok: true, pending: 0 };
    } catch (e) { return { ok: false, pending: load().length, error: e }; }
    finally { flushing = false; }
  }

  window.DB = {
    configured, client,
    pending: () => load().filter(r => !r._uid || !me || r._uid === me.id).length,
    clearQueue: () => save([]),
    me: () => me,
    // Returns { id, role, name } for the signed-in user, or null. Uses the cached profile when offline.
    async whoami() {
      if (!client) return null;
      const { data } = await client.auth.getSession(); const u = data.session?.user; if (!u) { me = null; return null; }
      const cacheKey = storageKey + '-profile';
      let { data: p, error } = await client.from('profiles').select('*').eq('user_id', u.id).maybeSingle();
      if (p) { me = { id: u.id, role: p.role, name: p.display_name, avatar: p.avatar, theme: p.theme, family: p.family_id, grade: p.grade, subjects: p.subjects || [], email: u.email }; try { localStorage.setItem(cacheKey, JSON.stringify(me)); } catch {} }
      else if (error) { try { const c = JSON.parse(localStorage.getItem(cacheKey)); me = c && c.id === u.id ? c : null; } catch { me = null; } }
      else me = { id: u.id, role: null, name: u.email, email: u.email };   // signed in, but no family yet
      return me;
    },
    // "joury" → joury@example.com (STUDENT_EMAIL_DOMAIN in config.js); a full email is used as-is
    async signIn(login, password) {
      const l = String(login).trim().toLowerCase(), email = l.includes('@') ? l : `${l}@${cfg.STUDENT_EMAIL_DOMAIN || 'example.com'}`;
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) return { error: /invalid/i.test(error.message) ? 'Wrong username or password' : error.message };
      return { me: await DB.whoami() };
    },
    async saveProfile(patch) { if (!client || !me) return null; const { error } = await client.from('profiles').update(patch).eq('user_id', me.id); if (!error) Object.assign(me, patch); return error; },
    async family() { if (!client) return []; const { data } = await client.from('profiles').select('user_id, role, display_name, avatar, grade, subjects, email').order('display_name'); return data || []; },
    // new family: sign up, then the server creates the family with this person as its first parent
    async signUp(email, password) {
      const { data, error } = await client.auth.signUp({ email: String(email).trim().toLowerCase(), password });
      if (error) return { error: /signups? (are )?not allowed|disabled/i.test(error.message) ? 'New sign-ups are switched off for this site. Ask the site owner to turn on "Allow new users to sign up" in Supabase.' : error.message };
      if (!data.session) return { confirm: true };   // email confirmation is switched on in Supabase
      return { ok: true };
    },
    // family-admin cloud function (add child / co-parent, set password, remove child, create family)
    async admin(action, body = {}) {
      const { data, error } = await client.functions.invoke('family-admin', { body: { action, ...body } });
      if (error) { let msg = error.message; try { msg = (await error.context.json()).error || msg; } catch {} if (/Failed to send|not found|404/i.test(msg)) msg = 'The family-admin function is not deployed yet (see README)'; return { error: msg }; }
      return data || {};
    },
    async signOut() { try { await flush(); } catch {} me = null; try { localStorage.removeItem(storageKey + '-profile'); } catch {} await client.auth.signOut(); },
    async logAttempt(row) { save([...load(), { student: me?.name || 'student', _uid: me?.id || null, ...row }]); return flush(); },
    flush,
    // this child's settings (mission, unlocked chapters); parents pass the child's id
    async getControl(kid) { if (!client) return null; const id = kid || me?.id; if (!id) return null; const { data } = await client.from('kid_control').select('*').eq('student_id', id).maybeSingle(); return data; },
    async getRewards() {
      if (!client) return null;
      const [m, w, p] = await Promise.all([
        client.from('milestones').select('*').eq('active', true).order('points'),
        client.from('wishlist').select('*').order('created_at', { ascending: false }),
        client.rpc('student_points'),
      ]);
      if (m.error || w.error) return null;
      const pendingXp = load().filter(r => r._uid ? r._uid === me?.id : r.student === me?.name).reduce((s, r) => s + (r.xp || 0), 0);
      return { milestones: m.data, wishes: w.data, earned: p.error ? null : Number(p.data) + pendingXp };
    },
    async addWish(row) { const { error } = await client.from('wishlist').insert(row); return error; },
    async setWishStatus(id, status) { const { error } = await client.from('wishlist').update({ status }).eq('id', id); return error; },
    async updateWish(id, patch) { const { error } = await client.from('wishlist').update(patch).eq('id', id); return error; },
    async removeWish(id) { const { error } = await client.from('wishlist').delete().eq('id', id); return error; },
    async getCustomQuestions() { if (!client) return []; const { data } = await client.from('custom_questions').select('*').eq('active', true); return data || []; },
    async getSubjectChapters() { if (!client) return []; const { data, error } = await client.from('subject_chapters').select('*').order('num'); return error ? [] : (data || []); },
  };
  window.addEventListener('online', flush);
  setInterval(flush, 60000);
})();
