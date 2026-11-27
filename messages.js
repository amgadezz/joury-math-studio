/* Family chat: messages, gifts (bonus points) and badges. Shared by index.html and monitor.html. */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const BADGES = [
    ['🏆', 'Math Champion'], ['🌟', 'Super Star'], ['🧠', 'Brainiac'], ['🚀', 'Fast Learner'], ['💪', 'Never Give Up'],
    ['🎯', 'Bullseye'], ['📚', 'Hard Worker'], ['👑', 'Queen of Numbers'], ['🔥', 'On Fire'], ['🦄', 'Magical Mind'],
    ['💎', 'Diamond Effort'], ['🌈', 'Big Improvement'],
  ];
  const STICKERS = ['🐮', '🐄', '❤️', '😊', '👍', '🙏', '🎉', '😂', '🥰', '😴', '🤔', '💪'];
  let cache = [], family = {};

  const time = (t) => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return today ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };

  async function load() {
    const c = DB.client; if (!c) return [];
    const [m, f] = await Promise.all([c.from('messages').select('*').order('created_at', { ascending: false }).limit(300), DB.family()]);
    if (m.error) throw m.error;
    family = Object.fromEntries((f || []).map((p) => [p.user_id, p]));
    cache = (m.data || []).reverse(); return cache;
  }
  async function send(row) { const { error } = await DB.client.from('messages').insert(row); return error; }
  async function markRead(ids) { if (!ids.length) return; await DB.client.from('messages').update({ read_at: new Date().toISOString() }).in('id', ids); }
  function subscribe(onChange) {
    return DB.client.channel('family-chat-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (p) => {
        if (p.eventType === 'INSERT') cache.push(p.new);
        else if (p.eventType === 'UPDATE') cache = cache.map((m) => (m.id === p.new.id ? p.new : m));
        else if (p.eventType === 'DELETE') cache = cache.filter((m) => m.id !== p.old.id);
        onChange(p.eventType, p.new || p.old);
      }).subscribe();
  }
  const unread = (meId) => cache.filter((m) => m.sender_id !== meId && !m.read_at);
  // gifts / deductions / badges belong to ONE child (to_student); kid = that child's id
  const giftsTotal = (kid) => cache.filter((m) => (m.kind === 'gift' || m.kind === 'deduct') && (!kid || m.to_student === kid)).reduce((s, m) => s + (m.gift_points || 0), 0);
  const badges = (kid) => cache.filter((m) => m.kind === 'badge' && (!kid || m.to_student === kid));
  const forWhom = (m) => { const kids = Object.values(family).filter((f) => f.role === 'student'); return kids.length > 1 && m.to_student ? ` for ${esc(family[m.to_student]?.display_name || '')}` : ''; };

  function avatarOf(m, size) { const f = family[m.sender_id]; return window.Avatar ? Avatar.html(f?.avatar, size) : ''; }
  function bubble(m, meId) {
    const mine = m.sender_id === meId, who = esc(family[m.sender_id]?.display_name || m.sender_name || '');
    const tick = mine ? `<span class="ml-1">${m.read_at ? '✓✓' : '✓'}</span>` : '';
    if (m.kind === 'deduct') {
      return `<div class="flex justify-center my-3"><div class="w-full max-w-xs rounded-3xl p-4 text-center shadow-sm border-2 bg-rose-50 border-rose-200">
        <div class="text-4xl">➖</div><div class="font-extrabold text-lg text-rose-700 mt-1">${m.gift_points} points${forWhom(m)}</div>
        <div class="text-xs font-semibold text-slate-500 flex items-center justify-center gap-1 mt-1">${avatarOf(m, 18)} Deducted by ${who}</div>
        ${m.body ? `<div class="mt-2 text-sm text-slate-700">Reason: "${esc(m.body)}"</div>` : ''}
        <div class="text-[11px] text-slate-400 mt-2">${time(m.created_at)}${tick}</div></div></div>`;
    }
    if (m.kind === 'gift' || m.kind === 'badge') {
      const isGift = m.kind === 'gift';
      return `<div class="flex justify-center my-3"><div class="w-full max-w-xs rounded-3xl p-4 text-center shadow-sm border-2 ${isGift ? 'bg-gradient-to-br from-amber-50 to-pink-50 border-amber-200' : 'bg-gradient-to-br from-indigo-50 to-emerald-50 border-indigo-200'}">
        <div class="text-5xl">${isGift ? '🎁' : esc(m.badge?.icon || '🏅')}</div>
        <div class="font-extrabold text-lg mt-1">${isGift ? `+${m.gift_points} points!` : esc(m.badge?.title || 'Badge')}${forWhom(m)}</div>
        <div class="text-xs font-semibold text-slate-500 flex items-center justify-center gap-1 mt-1">${avatarOf(m, 18)} ${isGift ? 'Gift' : 'Badge'} from ${who}</div>
        ${m.body ? `<div class="mt-2 text-sm text-slate-700">"${esc(m.body)}"</div>` : ''}
        <div class="text-[11px] text-slate-400 mt-2">${time(m.created_at)}${tick}</div></div></div>`;
    }
    const big = /^\p{Extended_Pictographic}{1,3}$/u.test((m.body || '').replace(/\s|️/g, ''));
    return `<div class="flex items-end gap-2 my-2 ${mine ? 'flex-row-reverse' : ''}">${mine ? '' : avatarOf(m, 30)}
      <div class="max-w-[78%]">${mine ? '' : `<div class="text-[11px] font-semibold text-slate-500 ml-2 mb-0.5">${who}</div>`}
      <div class="${big ? 'text-5xl px-1' : `px-4 py-2.5 rounded-3xl ${mine ? 'bg-indigo-600 text-white rounded-br-md' : 'bg-white border border-slate-200 rounded-bl-md'}`} whitespace-pre-wrap break-words">${esc(m.body)}</div>
      <div class="text-[11px] text-slate-400 mt-0.5 ${mine ? 'text-right mr-2' : 'ml-2'}">${time(m.created_at)}${tick}</div></div></div>`;
  }
  function thread(meId) {
    if (!cache.length) return `<div class="text-center text-slate-400 py-10"><div class="text-5xl mb-2">💌</div>No messages yet — say hi!</div>`;
    let last = '';
    return cache.map((m) => { const day = new Date(m.created_at).toDateString(), sep = day !== last ? `<div class="text-center text-[11px] font-semibold text-slate-400 my-3">${day === new Date().toDateString() ? 'Today' : new Date(m.created_at).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</div>` : ''; last = day; return sep + bubble(m, meId); }).join('');
  }

  window.Chat = { BADGES, STICKERS, load, send, markRead, subscribe, unread, giftsTotal, badges, thread, list: () => cache, family: () => family };
})();
