// 운동 일지 JSON 한 번에 가져오기 (프로필 시트 내 최소 UI)
(() => {
  const sheet = document.querySelector('#sheet-profile .sheet-body');
  if (!sheet || document.getElementById('import-log-box')) return;

  const wrap = document.createElement('div');
  wrap.id = 'import-log-box';
  wrap.style.cssText = 'margin-top:16px;padding-top:12px;border-top:1px solid var(--border,rgba(127,127,127,.18));';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'profile-row';
  toggle.style.cssText = 'width:100%;margin:0;display:flex;justify-content:space-between;align-items:center;';
  toggle.innerHTML = '<span>📥 기록 가져오기</span><span class="profile-sub">열기 ›</span>';

  const panel = document.createElement('div');
  panel.style.cssText = 'display:none;margin-top:10px;';

  const hint = document.createElement('div');
  hint.style.cssText = 'font-size:12px;color:var(--muted,#777);margin-bottom:6px;line-height:1.4;';
  hint.textContent = '받은 기록 JSON을 아래에 붙여넣고 저장하면 해당 날짜에 바로 들어가고, 로그인 상태면 자동 백업돼요.';

  const ta = document.createElement('textarea');
  ta.id = 'import-log-input';
  ta.placeholder = '{"log_2026-12-24": { ... }}';
  ta.rows = 5;
  ta.style.cssText = 'width:100%;box-sizing:border-box;border-radius:12px;border:1px solid var(--border,rgba(127,127,127,.25));background:var(--card,#fff);color:var(--text,#111);padding:10px;font-size:16px;font-family:ui-monospace,monospace;';

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;margin-top:8px;';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pill-btn key';
  btn.style.cssText = 'flex:1;min-height:42px;';
  btn.textContent = '가져와서 저장';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'pill-btn';
  cancel.style.cssText = 'min-height:42px;padding:0 14px;';
  cancel.textContent = '닫기';

  row.append(cancel, btn);
  panel.append(hint, ta, row);
  wrap.append(toggle, panel);
  sheet.appendChild(wrap);

  toggle.addEventListener('click', () => {
    const open = panel.style.display === 'none';
    panel.style.display = open ? 'block' : 'none';
    toggle.querySelector('.profile-sub').textContent = open ? '접기' : '열기 ›';
    if (open) ta.focus();
  });
  cancel.addEventListener('click', () => {
    panel.style.display = 'none';
    toggle.querySelector('.profile-sub').textContent = '열기 ›';
  });

  btn.addEventListener('click', () => {
    const raw = (ta.value || '').trim();
    if (!raw) {
      if (window.showToast) showToast('JSON을 먼저 붙여넣어 주세요');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      if (window.showToast) showToast('형식이 올바르지 않아요 (JSON 확인)');
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      if (window.showToast) showToast('날짜 키가 있는 객체 형식이어야 해요');
      return;
    }

    const keys = Object.keys(parsed).filter(k => /^log_\d{4}-\d{2}-\d{2}$/.test(k));
    if (!keys.length) {
      if (window.showToast) showToast('log_YYYY-MM-DD 형식 날짜를 못 찾았어요');
      return;
    }

    let saved = 0;
    const savedDates = [];
    for (const k of keys) {
      const val = parsed[k];
      if (!val || typeof val !== 'object' || !Array.isArray(val.exercises)) continue;
      const cleanEx = val.exercises
        .filter(ex => ex && typeof ex.name === 'string' && Array.isArray(ex.sets))
        .map(ex => ({
          name: ex.name,
          part: typeof ex.part === 'string' ? ex.part : '등',
          tip: typeof ex.tip === 'string' ? ex.tip : '',
          motion: typeof ex.motion === 'string' ? ex.motion : (window.inferMotionType ? inferMotionType(ex.name, ex.part) : 'row'),
          sets: ex.sets.map(s => ({
            weight: Number(s && s.weight) || 0,
            reps: Number(s && s.reps) || 0,
            done: Boolean(s && s.done !== false)
          }))
        }));
      const entry = {
        sourceLabel: typeof val.sourceLabel === 'string' ? val.sourceLabel : '메모 일지',
        completed: Boolean(val.completed),
        exercises: cleanEx
      };
      try {
        localStorage.setItem(k, JSON.stringify(entry));
        saved++;
        savedDates.push(k.slice(4));
      } catch (e) {}
    }

    if (!saved) {
      if (window.showToast) showToast('저장할 수 있는 운동 기록이 없어요');
      return;
    }

    savedDates.sort();
    const lastDate = savedDates[savedDates.length - 1];
    try {
      if (typeof selectedDate !== 'undefined') selectedDate = lastDate;
      if (window.renderWorkout) renderWorkout();
      if (window.renderWeekStrip) renderWeekStrip();
    } catch (e) {}

    ta.value = '';
    panel.style.display = 'none';
    toggle.querySelector('.profile-sub').textContent = '열기 ›';
    if (window.closeSheet) closeSheet('sheet-profile');
    if (window.showToast) showToast(`${saved}일 기록을 저장했어요 (${savedDates.join(', ')})`);
  });
})();
