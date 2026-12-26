// 3방향 병합: local(이 폰), remote(서버), base(마지막으로 저장한 상태)
function mergeData(local, remote, base) {
  const out = {};
  const done = v => (String(v).match(/"done":true/g) || []).length;
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[k], r = remote[k];
    let v;
    if (base) v = l === base[k] ? r : l;            // 이 폰에서 바뀐 것만 우선
    else if (l === undefined || r === undefined) v = l === undefined ? r : l;
    else v = k.startsWith('log_') && done(l) > done(r) ? l : r; // 첫 로그인
    if (v !== undefined) out[k] = v;
  }
  return out;
}

(() => {
  const URL_ = 'https://zakcisyzgovsgsnfxqvd.supabase.co';  // Supabase Project URL
  const KEY = 'sb_publishable__5fsVD9Qb0rLcvoTetm4WA_tgBVlaHM';   // anon(publishable) key. service_role 키는 절대 넣지 마세요.
  if (!URL_ || !KEY) return;

  const invite = new URLSearchParams(location.search).get('friend');
  if (invite && /^[0-9a-f]{10}$/i.test(invite)) {
    localStorage.setItem('pending_friend', invite);
    history.replaceState(null, '', location.pathname + location.hash);
  }

  const lib = document.createElement('script');
  lib.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  lib.onload = start;
  document.head.appendChild(lib);

  function start() {
    const db = supabase.createClient(URL_, KEY);
    const anchor = document.getElementById('friends-list');
    if (!anchor) return;
    const box = document.createElement('div');
    box.style.cssText = 'margin-top:16px;font-size:13px;display:grid;gap:8px';
    anchor.after(box);
    if (localStorage.getItem('pending_friend')) setTimeout(openProfileSheet, 300);
    let me = null, lastSent = '';

    const el = (tag, text, onclick) => {
      const n = document.createElement(tag);
      if (text) n.textContent = text;
      if (onclick) { n.onclick = onclick; n.type = 'button'; n.style.cssText = 'min-height:40px;padding:0 14px;border-radius:12px;background:var(--fill);color:var(--text);font-weight:600'; }
      return n;
    };
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const sharing = () => me && localStorage.getItem('share_on') === me.id;
    const check = ({ data, error }) => { if (error) showToast('연결에 실패했어요. 다시 시도해 주세요'); return data; };

    async function sync() {
      if (!sharing()) return;
      const day = today();
      let log = null;
      try { log = JSON.parse(localStorage.getItem('log_' + day)); } catch (e) {}
      const data = { exercises: ((log && log.exercises) || []).map(x => ({ name: x.name, sets: (x.sets || []).map(s => ({ weight: s.weight, reps: s.reps, done: !!s.done })) })) };
      const sig = me.id + day + JSON.stringify(data);
      if (sig === lastSent) return;
      const { error } = await db.from('daily_logs').upsert({ user_id: me.id, day, data });
      if (!error) lastSent = sig;
    }

    let renderId = 0;
    async function render() {
      const id = ++renderId;
      box.replaceChildren(el('b', '온라인 친구'));
      if (!me) {
        for (const [provider, label] of [['google', '구글로 로그인'], ['kakao', '카카오로 로그인']])
          box.append(el('button', label, () => db.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } })));
        return;
      }
      const [p, f, l] = await Promise.all([
        db.from('profiles').select('*'),
        db.from('friendships').select('*'),
        db.from('daily_logs').select('*').eq('day', today())
      ]);
      if (id !== renderId) return;
      const people = check(p) || [], links = check(f) || [], logs = check(l) || [];
      const mine = people.find(x => x.id === me.id);
      if (mine) box.append(el('div', `내 초대 코드: ${mine.code}`));

      box.append(el('button', sharing() ? '오늘 운동 공유 끄기' : '오늘 운동 공유 켜기', async () => {
        if (sharing()) {
          const { error } = await db.from('daily_logs').delete().eq('user_id', me.id);
          if (error) return showToast('공유를 끄지 못했어요. 다시 시도해 주세요');
          localStorage.removeItem('share_on');
        } else {
          localStorage.setItem('share_on', me.id);
          lastSent = '';
          await sync();
        }
        render();
      }));

      if (mine) box.append(el('button', '초대 링크 보내기', async () => {
        const url = `${location.origin}${location.pathname}?friend=${mine.code}`;
        try {
          if (navigator.share) await navigator.share({ title: '운동 친구 초대', url });
          else {
            await navigator.clipboard.writeText(url);
            showToast('초대 링크를 복사했어요');
          }
        } catch (e) {}
      }));

      const pending = localStorage.getItem('pending_friend');
      if (pending && mine && pending !== mine.code)
        box.append(el('button', '초대받은 친구에게 요청 보내기', async () => {
          const msg = check(await db.rpc('request_friend', { friend_code: pending }));
          if (msg) {
            localStorage.removeItem('pending_friend');
            showToast(msg);
            render();
          }
        }));

      const input = el('input');
      input.className = 'text-input';
      input.placeholder = '친구 초대 코드';
      box.append(input, el('button', '친구 요청', async () => {
        const msg = check(await db.rpc('request_friend', { friend_code: input.value }));
        if (msg) { showToast(msg); render(); }
      }));

      for (const link of links) {
        const incoming = link.to_id === me.id;
        const other = incoming ? link.from_id : link.to_id;
        const name = (people.find(x => x.id === other) || {}).name || '친구';
        const match = q => q.eq('from_id', link.from_id).eq('to_id', link.to_id);
        const card = el('details');
        card.append(el('summary', name + (link.accepted ? '' : incoming ? ' · 받은 요청' : ' · 수락 대기')));
        if (link.accepted) {
          const log = logs.find(x => x.user_id === other);
          const list = (log && log.data && log.data.exercises) || [];
          if (!list.length) card.append(el('div', '오늘 공유된 운동이 없어요'));
          for (const x of list) card.append(el('div', `${x.name}: ${(x.sets || []).map(s => `${s.weight}kg×${s.reps}${s.done ? ' ✓' : ''}`).join(', ')}`));
        } else if (incoming) {
          card.append(el('button', '수락', async () => { check(await match(db.from('friendships').update({ accepted: true }))); render(); }));
        }
        card.append(el('button', '삭제', async () => { check(await match(db.from('friendships').delete())); render(); }));
        box.append(card);
      }
      box.append(el('button', '로그아웃', () => db.auth.signOut()));
    }


    // 로그인 상태에서 기록 자동 저장·복원
    const isData = k => k.startsWith('log_') || ['body_profile', 'weekly_plan', 'user_profile_name', 'theme_pref', 'pastel_pref', 'friends_list', 'rest_seconds', 'custom_exercises', 'starter_done', 'active_program'].includes(k);
    const snapshot = () => Object.fromEntries(Object.keys(localStorage).filter(isData).map(k => [k, localStorage.getItem(k)]));
    const same = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
    let busy = false, warned = false;
    async function backup(pull) {
      if (!me || busy) return;
      let meta = null;
      try { meta = JSON.parse(localStorage.getItem('sync_meta')); } catch (e) {}
      if (meta && meta.user !== me.id) {
        if (!warned) { warned = true; showToast('다른 계정의 기록이 있어 자동 저장을 멈췄어요'); }
        return;
      }
      if (!pull && meta && same(snapshot(), meta.base)) return;
      if (document.getElementById('sess-clock')?.offsetParent && pull) pull = false;
      busy = true;
      try {
        const { data: row, error } = await db.from('backups').select('data').eq('user_id', me.id).maybeSingle();
        if (error) return;
        const local = snapshot();
        const merged = mergeData(local, row ? row.data : {}, meta && row ? meta.base : null);
        if (!row || !same(merged, row.data)) {
          const res = await db.from('backups').upsert({ user_id: me.id, data: merged, updated_at: new Date().toISOString() });
          if (res.error) return;
        }
        const changed = !same(local, merged);
        // 운동 중에는 화면을 새로 고치지 않고 다음에 반영
        if (changed && document.getElementById('sess-clock')?.offsetParent) return;
        if (changed) {
          Object.keys(local).forEach(k => { if (!(k in merged)) localStorage.removeItem(k); });
          Object.entries(merged).forEach(([k, v]) => localStorage.setItem(k, v));
        }
        localStorage.setItem('sync_meta', JSON.stringify({ user: me.id, base: merged }));
        if (changed) location.reload();
      } finally { busy = false; }
    }
    setInterval(() => backup(false), 10000);
    document.addEventListener('visibilitychange', () => backup(!document.hidden));

    db.auth.onAuthStateChange((_, session) => {
      const next = session ? session.user : null;
      const changed = (next && next.id) !== (me && me.id);
      me = next;
      if (changed || !box.childElementCount) setTimeout(async () => { await backup(true); render(); sync(); }, 0);
    });
    setInterval(sync, 10000);
    document.addEventListener('visibilitychange', () => { sync(); if (!document.hidden && me && !box.contains(document.activeElement)) render(); });
  }
})();
