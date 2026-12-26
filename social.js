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

  // 초대 링크(?friend=코드): 로그인 후에도 쓸 수 있게 보관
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
    let me = null;

    const el = (tag, text, onclick) => {
      const n = document.createElement(tag);
      if (text) n.textContent = text;
      if (onclick) { n.onclick = onclick; n.type = 'button'; n.style.cssText = 'min-height:40px;padding:0 14px;border-radius:12px;background:var(--fill);color:var(--text);font-weight:600'; }
      return n;
    };
    const sharing = () => me && localStorage.getItem('share_all') === me.id;
    const check = ({ data, error }) => { if (error) showToast('연결에 실패했어요. 다시 시도해 주세요'); return data; };

    const sent = {};
    async function sync() {
      if (!me) return;
      const profile = { name: (localStorage.getItem('user_profile_name') || '').slice(0, 16), photo: localStorage.getItem('user_photo') };
      if (!profile.name) delete profile.name;
      if (!profile.photo) delete profile.photo;
      const psig = me.id + JSON.stringify(profile);
      if (Object.keys(profile).length && sent.profile !== psig) {
        const { error } = await db.from('profiles').update(profile).eq('id', me.id);
        if (!error) sent.profile = psig;
      }
      if (!sharing()) return;
      const rows = [], sigs = {};
      for (const key of Object.keys(localStorage)) {
        const m = /^log_(\d{4}-\d{2}-\d{2})$/.exec(key);
        if (!m) continue;
        let log = null;
        try { log = JSON.parse(localStorage.getItem(key)); } catch (e) { continue; }
        const data = { exercises: ((log && log.exercises) || []).map(x => ({ name: x.name, part: x.part, sets: (x.sets || []).map(s => ({ weight: s.weight, reps: s.reps, done: !!s.done })) })) };
        const sig = me.id + JSON.stringify(data);
        if (sent[m[1]] === sig) continue;
        rows.push({ user_id: me.id, day: m[1], data });
        sigs[m[1]] = sig;
      }
      if (!rows.length) return;
      const { error } = await db.from('daily_logs').upsert(rows);
      if (!error) Object.assign(sent, sigs);
    }

    function face(person) {
      const n = el('span', person.photo ? '' : (person.name || '친구').slice(0, 1));
      n.style.cssText = 'width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--fill) center/cover';
      if (person.photo) n.style.backgroundImage = `url("${person.photo}")`;
      return n;
    }
    // 친구의 운동 현황: 7일 볼륨, 날짜 선택, 종목별 최고 중량 (수락된 친구만 서버가 허용)
    async function openRecords(id, friend) {
      const make = (tag, text, css) => { const n = el(tag, text); if (css) n.style.cssText = css; return n; };
      const CARD = 'background:var(--card);border-radius:20px;padding:18px;display:grid;gap:10px';
      const layer = make('div', '', 'position:fixed;inset:0;z-index:1000;overflow-y:auto;background:var(--fill);color:var(--text);padding:calc(16px + env(safe-area-inset-top)) 16px 40px;display:grid;gap:12px;align-content:start');
      const head = make('div', '', 'display:flex;align-items:center;gap:10px');
      head.append(face(friend), make('b', friend.name || '친구', 'flex:1;font-size:18px'), el('button', '닫기', () => layer.remove()));
      const status = make('div', '불러오는 중…');
      layer.append(head, status);
      document.body.append(layer);
      const { data, error } = await db.from('daily_logs').select('day,data').eq('user_id', id).order('day', { ascending: false }).limit(1000);
      if (error) { status.textContent = '기록을 불러오지 못했어요'; return; }

      const byDay = new Map(data.map(r => [r.day, (r.data && r.data.exercises) || []]));
      if (![...byDay.values()].some(x => x.length)) { status.textContent = '공유된 운동 기록이 없어요'; return; }
      status.remove();
      const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const parse = key => new Date(key + 'T00:00:00');
      const shift = (key, n) => { const d = parse(key); d.setDate(d.getDate() + n); return iso(d); };
      const WEEK = '일월화수목금토';
      const volume = list => list.reduce((a, x) => a + (x.sets || []).filter(s => s.done).reduce((b, s) => b + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0), 0);
      const today = iso(new Date());
      let selected = today;

      const week = make('div', '', CARD);
      const day = make('div', '', CARD);
      const prs = make('div', '', CARD);
      layer.append(week, day, prs);

      function draw() {
        // 선택한 날짜가 들어 있는 7일 (최근 구간은 오늘로 끝남)
        const behind = Math.max(0, Math.round((parse(today) - parse(selected)) / 86400000));
        const end = shift(today, -Math.floor(behind / 7) * 7);
        const days = Array.from({ length: 7 }, (_, i) => shift(end, i - 6));
        const vols = days.map(k => volume(byDay.get(k) || []));
        const max = Math.max(1, ...vols);

        const nav = make('div', '', 'display:flex;align-items:center;gap:8px');
        const next = el('button', '›', () => { selected = shift(selected, 7) > today ? today : shift(selected, 7); draw(); });
        next.disabled = end === today;
        nav.append(el('button', '‹', () => { selected = shift(selected, -7); draw(); }),
          make('b', `7일 볼륨 ${Math.round(vols.reduce((a, b) => a + b, 0)).toLocaleString()}kg`, 'flex:1;text-align:center'), next);

        const bars = make('div', '', 'display:grid;grid-template-columns:repeat(7,1fr);gap:6px;align-items:end');
        days.forEach((k, i) => {
          const on = k === selected;
          const col = el('button', '', () => { selected = k; draw(); });
          col.type = 'button';
          col.setAttribute('aria-pressed', String(on));
          col.style.cssText = `display:grid;gap:4px;justify-items:center;align-content:end;height:150px;border-radius:12px;color:var(--text);${on ? 'background:var(--fill)' : ''}`;
          col.append(
            make('span', vols[i] ? (vols[i] >= 1000 ? (vols[i] / 1000).toFixed(1) + 't' : Math.round(vols[i]) + 'kg') : '', 'font-size:11px'),
            make('span', '', `width:60%;border-radius:6px;background:var(--key, var(--text));height:${vols[i] ? Math.max(8, vols[i] / max * 90) : 4}px;opacity:${vols[i] ? 1 : 0.2}`),
            make('span', WEEK[parse(k).getDay()], `font-size:12px;font-weight:${on ? 800 : 400}`));
          bars.append(col);
        });
        const picker = make('input');
        picker.type = 'date';
        picker.className = 'text-input';
        picker.max = today;
        picker.value = selected;
        picker.setAttribute('aria-label', '날짜 선택');
        picker.onchange = () => { if (picker.value && picker.value <= today) { selected = picker.value; draw(); } };
        week.replaceChildren(nav, bars, picker);

        const list = byDay.get(selected) || [];
        const d = parse(selected);
        day.replaceChildren(make('b', `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`, 'font-size:16px'));
        if (!list.length) day.append(make('div', '이 날은 운동 기록이 없어요'));
        for (const x of list) {
          const row = make('div');
          row.append(make('b', x.name), make('div', (x.sets || []).map(s => `${s.weight}kg×${s.reps}${s.done ? ' ✓' : ''}`).join(', '), 'font-size:13px'));
          day.append(row);
        }
      }

      const best = new Map();
      for (const [k, list] of byDay) for (const x of list) for (const s of x.sets || []) {
        if (!s.done) continue;
        const w = Number(s.weight) || 0, r = Number(s.reps) || 0, b = best.get(x.name);
        if (!b || w > b.w || (w === b.w && r > b.r)) best.set(x.name, { w, r, k, part: x.part });
      }
      prs.append(make('b', '종목별 최고 중량 (PR)', 'font-size:16px'));
      if (!best.size) prs.append(make('div', '완료한 세트가 아직 없어요'));
      for (const [name, b] of [...best].sort((a, c) => c[1].w - a[1].w)) {
        const row = make('div', '', 'display:flex;justify-content:space-between;gap:10px;align-items:center');
        const left = make('div');
        left.append(make('div', name), make('div', `${b.part ? b.part + ' · ' : ''}${b.k.slice(5).replace('-', '/')}`, 'font-size:12px;opacity:.6'));
        row.append(left, make('b', `${b.w}kg × ${b.r}`, 'white-space:nowrap'));
        prs.append(row);
      }
      draw();
    }

    let renderId = 0;
    let tab = localStorage.getItem('pending_friend') ? 'invite' : 'list';
    let showCode = false;
    async function toggleShare() {
      if (sharing()) {
        const { error } = await db.from('daily_logs').delete().eq('user_id', me.id);
        if (error) return showToast('공개를 끄지 못했어요. 다시 시도해 주세요');
        localStorage.removeItem('share_all');
      } else {
        if (!confirm('수락한 친구가 내 모든 날짜의 운동 기록을 볼 수 있어요. 공개할까요?')) return;
        localStorage.setItem('share_all', me.id);
        Object.keys(sent).forEach(k => delete sent[k]);
        await sync();
      }
      render();
    }
    async function render() {
      const id = ++renderId;
      if (!me) {
        box.replaceChildren(el('b', '친구'));
        for (const [provider, label] of [['google', '구글로 로그인'], ['kakao', '카카오로 로그인']])
          box.append(el('button', label, () => db.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } })));
        return;
      }
      const [p, f] = await Promise.all([db.from('profiles').select('*'), db.from('friendships').select('*')]);
      if (id !== renderId) return; // 늦게 끝난 이전 그리기는 버림
      const people = check(p) || [], links = check(f) || [];
      const mine = people.find(x => x.id === me.id);
      const incomingCount = links.filter(l => !l.accepted && l.to_id === me.id).length;

      const tabs = el('div');
      tabs.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px';
      for (const [key, label] of [['list', '친구 목록'], ['invite', '친구 초대' + (incomingCount ? ` (${incomingCount})` : '')]]) {
        const b = el('button', label, () => { tab = key; render(); });
        if (tab === key) { b.style.background = 'var(--text)'; b.style.color = 'var(--card)'; }
        b.setAttribute('aria-pressed', String(tab === key));
        tabs.append(b);
      }
      box.replaceChildren(tabs);

      const card = link => {
        const incoming = link.to_id === me.id;
        const other = incoming ? link.from_id : link.to_id;
        const friend = people.find(x => x.id === other) || {};
        const name = friend.name || '친구';
        const match = q => q.eq('from_id', link.from_id).eq('to_id', link.to_id);
        const row = el('div');
        row.style.cssText = 'display:flex;align-items:center;gap:8px';
        const who = el('button', '', link.accepted ? () => openRecords(other, friend) : null);
        who.type = 'button';
        who.style.cssText = 'flex:1;display:flex;align-items:center;gap:10px;min-height:52px;text-align:left;font-weight:700;color:var(--text)';
        who.append(face(friend), el('span', name + (link.accepted ? ' ›' : incoming ? ' · 받은 요청' : ' · 수락 대기')));
        row.append(who);
        if (incoming && !link.accepted) row.append(el('button', '수락', async () => { check(await match(db.from('friendships').update({ accepted: true }))); tab = 'list'; render(); }));
        row.append(el('button', '삭제', async () => {
          if (!confirm(`${name} 님을 삭제할까요?`)) return;
          check(await match(db.from('friendships').delete()));
          render();
        }));
        return row;
      };

      if (tab === 'list') {
        const row = el('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;min-height:48px;font-weight:700';
        const sw = el('button', '', toggleShare);
        sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-checked', String(!!sharing()));
        sw.setAttribute('aria-label', '내 운동 기록 공개');
        sw.style.cssText = `width:52px;height:32px;border-radius:16px;padding:3px;display:flex;justify-content:${sharing() ? 'flex-end' : 'flex-start'};background:${sharing() ? '#34c759' : '#c7c7cc'}`;
        const knob = el('span');
        knob.style.cssText = 'width:26px;height:26px;border-radius:50%;background:#fff';
        sw.append(knob);
        row.append(el('span', '내 운동 기록 공개'), sw);
        box.append(row);
        const friends = links.filter(l => l.accepted);
        if (!friends.length) box.append(el('div', '아직 친구가 없어요. 친구 초대에서 추가해 보세요'));
        friends.forEach(l => box.append(card(l)));
        box.append(el('button', '로그아웃', () => db.auth.signOut()));
        return;
      }

      if (mine) {
        box.append(el('button', showCode ? `내 초대 코드: ${mine.code}` : '내 초대 코드 보기', () => { showCode = !showCode; render(); }));
        box.append(el('button', '초대 링크 보내기', async () => {
          const url = `${location.origin}${location.pathname}?friend=${mine.code}`;
          try {
            if (navigator.share) await navigator.share({ title: '운동 친구 초대', url });
            else { await navigator.clipboard.writeText(url); showToast('초대 링크를 복사했어요'); }
          } catch (e) {}
        }));
      }
      const request = async code => {
        const msg = check(await db.rpc('request_friend', { friend_code: code }));
        if (msg) { localStorage.removeItem('pending_friend'); showToast(msg); render(); }
      };
      const pending = localStorage.getItem('pending_friend');
      if (pending && mine && pending !== mine.code) box.append(el('button', '초대받은 친구에게 요청 보내기', () => request(pending)));
      const input = el('input');
      input.className = 'text-input';
      input.placeholder = '친구 초대 코드 입력';
      box.append(input, el('button', '친구 요청', () => request(input.value)));
      links.filter(l => !l.accepted).forEach(l => box.append(card(l)));
    }

    // 로그인 상태에서 기록 자동 저장·복원
    const isData = k => k.startsWith('log_') || ['body_profile', 'weekly_plan', 'user_profile_name', 'theme_pref', 'pastel_pref', 'friends_list', 'rest_seconds', 'custom_exercises', 'starter_done', 'user_photo', 'active_program'].includes(k);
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
