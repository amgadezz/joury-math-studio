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
    flushing = true;
    try {
      for (let i = 0; i < q.length; i += 200) {
        const { error } = await client.from('attempts').insert(q.slice(i, i + 200));
        if (error) { save(q.slice(i)); return { ok: false, pending: q.length - i, error }; }
      }
      save([]); return { ok: true, pending: 0 };
    } catch (e) { return { ok: false, pending: load().length, error: e }; }
    finally { flushing = false; }
  }

  window.DB = {
    configured, client,
    pending: () => load().length,
    clearQueue: () => save([]),
    me: () => me,
    // Returns { id, role, name } for the signed-in user, or null. Uses the cached profile when offline.
    async whoami() {
      if (!client) return null;
      const { data } = await client.auth.getSession(); const u = data.session?.user; if (!u) { me = null; return null; }
      const cacheKey = storageKey + '-profile';
      let { data: p, error } = await client.from('profiles').select('role, display_name, avatar, theme').eq('user_id', u.id).maybeSingle();
      if (error && /column/i.test(error.message || '')) ({ data: p, error } = await client.from('profiles').select('role, display_name').eq('user_id', u.id).maybeSingle()); // before avatar columns exist
      if (p) { me = { id: u.id, role: p.role, name: p.display_name, avatar: p.avatar, theme: p.theme }; try { localStorage.setItem(cacheKey, JSON.stringify(me)); } catch {} }
      else if (error) { try { const c = JSON.parse(localStorage.getItem(cacheKey)); me = c && c.id === u.id ? c : null; } catch { me = null; } }
      else me = { id: u.id, role: null, name: u.email };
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
    async family() { if (!client) return []; const { data } = await client.from('profiles').select('user_id, role, display_name, avatar'); return data || []; },
    async signOut() { me = null; try { localStorage.removeItem(storageKey + '-profile'); } catch {} await client.auth.signOut(); },
    async logAttempt(row) { save([...load(), { student: cfg.STUDENT || 'joury', ...row }]); return flush(); },
    flush,
    async getControl() { if (!client) return null; const { data } = await client.from('control').select('*').eq('id', 1).maybeSingle(); return data; },
    async getRewards() {
      if (!client) return null;
      const [m, w, p] = await Promise.all([
        client.from('milestones').select('*').eq('active', true).order('points'),
        client.from('wishlist').select('*').order('created_at', { ascending: false }),
        client.rpc('student_points'),
      ]);
      if (m.error || w.error) return null;
      const pendingXp = load().reduce((s, r) => s + (r.xp || 0), 0);
      return { milestones: m.data, wishes: w.data, earned: p.error ? null : Number(p.data) + pendingXp };
    },
    async addWish(row) { const { error } = await client.from('wishlist').insert(row); return error; },
    async setWishStatus(id, status) { const { error } = await client.from('wishlist').update({ status }).eq('id', id); return error; },
    async updateWish(id, patch) { const { error } = await client.from('wishlist').update(patch).eq('id', id); return error; },
    async removeWish(id) { const { error } = await client.from('wishlist').delete().eq('id', id); return error; },
    async getCustomQuestions() { if (!client) return []; const { data } = await client.from('custom_questions').select('*').eq('active', true); return data || []; },
  };
  window.addEventListener('online', flush);
  setInterval(flush, 60000);
})();
