// 내 루틴 상단: 오늘의 부위 선택(+ 추가) 및 가장 최근 같은 부위 운동 불러오기
(() => {
  const PARTS = ['가슴', '등', '하체', '어깨', '이두', '삼두', '코어'];
  const PART_MATCH = {
    '가슴': p => /가슴|흉근|chest/i.test(p),
    '등': p => /등|광배|back/i.test(p),
    '하체': p => /하체|다리|대퇴|둔근|햄스트링|종아리|leg/i.test(p),
    '어깨': p => /어깨|삼각근|shoulder/i.test(p),
    '이두': (p, n = '') => /이두|bicep/i.test(p) || (/팔|arm/i.test(p) && /이두|바이셉|컬|해머|프리처|bicep|curl/i.test(n)),
    '삼두': (p, n = '') => /삼두|tricep/i.test(p) || (/팔|arm/i.test(p) && /삼두|트라이셉|푸시다운|익스텐션|스컬|킥백|딥스|클로즈 ?그립|tricep|pushdown|skull|extension/i.test(n)),
    '팔': p => /팔|이두|삼두|전완|arm/i.test(p),
    '코어': p => /코어|복근|복부|core|abs/i.test(p),
  };

  const keyFor = date => 'today_parts_' + date;
  function loadParts(date) {
    try {
      const arr = JSON.parse(localStorage.getItem(keyFor(date)));
      if (Array.isArray(arr) && arr.length) return arr.map(x => String(x || ''));
    } catch (e) {}
    return [''];
  }
  function saveParts(date, parts) {
    try {
      localStorage.setItem(keyFor(date), JSON.stringify(parts.length ? parts : ['']));
    } catch (e) {}
  }

  function injectStyle() {
    if (document.getElementById('today-parts-style')) return;
    const s = document.createElement('style');
    s.id = 'today-parts-style';
    s.textContent = `
      .tp-box {
        width: 100%;
        text-align: left;
        margin: 0 0 12px;
        padding: 10px 12px;
        border-radius: 14px;
        background: var(--fill, #f2f4f2);
        display: grid;
        gap: 8px;
      }
      .tp-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .tp-label {
        font-size: 13px;
        font-weight: 700;
        color: var(--text, #1c1e1c);
      }
      .tp-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .tp-item {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        background: var(--card, #fff);
        border: 1px solid var(--border, rgba(0,0,0,0.08));
        border-radius: 10px;
        padding: 2px 4px 2px 8px;
      }
      .tp-select {
        border: 0;
        background: transparent;
        color: var(--text, #1c1e1c);
        font-size: 16px !important;
        font-weight: 600;
        padding: 4px 2px;
        min-height: 32px;
        outline: none;
      }
      .tp-del {
        border: 0;
        background: transparent;
        color: var(--text, #1c1e1c);
        opacity: 0.45;
        font-size: 16px;
        width: 24px;
        height: 24px;
        line-height: 24px;
        border-radius: 50%;
        cursor: pointer;
        padding: 0;
      }
      .tp-add {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px dashed var(--border, rgba(0,0,0,0.22));
        background: var(--card, #fff);
        color: var(--text, #1c1e1c);
        font-size: 18px;
        font-weight: 700;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
      }
      .tp-load {
        min-height: 34px;
        padding: 0 12px;
        border-radius: 10px;
        border: 0;
        background: var(--key, #1c6b45);
        color: #fff;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .tp-load:disabled {
        opacity: 0.4;
        cursor: default;
      }
    `;
    document.head.appendChild(s);
  }

  function loadRecentByParts(chosenParts) {
    const unique = [...new Set(chosenParts.filter(Boolean))];
    if (!unique.length) {
      if (typeof showToast === 'function') showToast('먼저 부위를 선택해 주세요');
      return;
    }
    if (typeof getAllLogDates !== 'function' || typeof getDayLog !== 'function') return;
    const dates = getAllLogDates().filter(d => d !== selectedDate);
    const todayLog = getDayLog(selectedDate) || { sourceLabel: '내 루틴', completed: false, exercises: [] };
    if (!Array.isArray(todayLog.exercises)) todayLog.exercises = [];
    const existingNames = new Set(todayLog.exercises.map(x => x.name));

    let addedCount = 0;
    const foundNotes = [];
    const missingParts = [];

    for (const part of unique) {
      const matcher = PART_MATCH[part] || (p => p === part);
      let matched = null;
      for (const d of dates) {
        const dLog = getDayLog(d);
        const list = (dLog && Array.isArray(dLog.exercises)) ? dLog.exercises : [];
        const exs = list.filter(x => matcher(x.part || '', x.name || ''));
        if (exs.length) {
          matched = { d, exs };
          break;
        }
      }
      if (!matched) {
        missingParts.push(part);
        continue;
      }
      let addedForPart = 0;
      for (const ex of matched.exs) {
        if (existingNames.has(ex.name)) continue;
        existingNames.add(ex.name);
        const copiedSets = (ex.sets && ex.sets.length ? ex.sets : [{ weight: 0, reps: 10 }])
          .map(s => ({ weight: Number(s.weight) || 0, reps: Number(s.reps) || 10, done: false }));
        todayLog.exercises.push({
          name: ex.name,
          part: ex.part || part,
          equip: ex.equip || '',
          tip: ex.tip || '',
          motion: ex.motion || (typeof inferMotionType === 'function' ? inferMotionType(ex.name, ex.part || part) : ''),
          sets: copiedSets
        });
        addedForPart++;
        addedCount++;
      }
      const shortD = typeof shortDate === 'function' ? shortDate(matched.d) : matched.d.slice(5).replace('-', '/');
      foundNotes.push(`${part}(${shortD})`);
    }

    if (addedCount > 0) {
      todayLog.completed = false;
      saveDayLog(selectedDate, todayLog);
      renderWorkout();
      let msg = `${foundNotes.join(' · ')} ${addedCount}종목 불러왔어요`;
      if (missingParts.length) msg += ` (${missingParts.join(', ')} 기록 없음)`;
      if (typeof showToast === 'function') showToast(msg);
    } else if (missingParts.length === unique.length) {
      if (typeof showToast === 'function') showToast(`${missingParts.join(', ')} 이전 운동 기록이 아직 없어요`);
    } else {
      if (typeof showToast === 'function') showToast('최근 운동이 이미 오늘 목록에 다 들어 있어요');
    }
  }

  function renderBar() {
    if (typeof selectedDate === 'undefined') return;
    const preview = document.getElementById('today-preview');
    if (!preview) return;
    const card = preview.querySelector('.card');
    if (!card) return;
    const old = card.querySelector('.tp-box');
    if (old) old.remove();

    injectStyle();
    const parts = loadParts(selectedDate);
    const hasSelection = parts.some(Boolean);

    const box = document.createElement('div');
    box.className = 'tp-box';

    const head = document.createElement('div');
    head.className = 'tp-head';
    const label = document.createElement('span');
    label.className = 'tp-label';
    label.textContent = '오늘의 부위';
    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'tp-load';
    loadBtn.textContent = '불러오기';
    loadBtn.disabled = !hasSelection;
    loadBtn.onclick = () => loadRecentByParts(loadParts(selectedDate));
    head.append(label, loadBtn);

    const list = document.createElement('div');
    list.className = 'tp-list';

    parts.forEach((val, idx) => {
      const wrap = document.createElement('span');
      wrap.className = 'tp-item';
      const sel = document.createElement('select');
      sel.className = 'tp-select';
      sel.setAttribute('aria-label', `오늘의 부위 ${idx + 1}`);
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '부위 선택';
      sel.appendChild(placeholder);
      for (const p of PARTS) {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        if (val === p) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.onchange = () => {
        const cur = loadParts(selectedDate);
        cur[idx] = sel.value;
        saveParts(selectedDate, cur);
        renderBar();
      };
      wrap.appendChild(sel);

      if (parts.length > 1) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'tp-del';
        del.setAttribute('aria-label', '부위 삭제');
        del.textContent = '×';
        del.onclick = () => {
          const cur = loadParts(selectedDate);
          cur.splice(idx, 1);
          saveParts(selectedDate, cur);
          renderBar();
        };
        wrap.appendChild(del);
      }
      list.appendChild(wrap);
    });

    if (parts.length < PARTS.length) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'tp-add';
      add.setAttribute('aria-label', '부위 추가');
      add.textContent = '+';
      add.onclick = () => {
        const cur = loadParts(selectedDate);
        cur.push('');
        saveParts(selectedDate, cur);
        renderBar();
      };
      list.appendChild(add);
    }

    box.append(head, list);

    // Put inside .card right after .sec-head (if present), otherwise at very top
    const secHead = card.querySelector('.sec-head');
    if (secHead && secHead.nextSibling) card.insertBefore(box, secHead.nextSibling);
    else card.prepend(box);
  }

  // Hook renderWorkout safely
  const orig = window.renderWorkout;
  if (typeof orig === 'function') {
    window.renderWorkout = function () {
      const out = orig.apply(this, arguments);
      try { renderBar(); } catch (e) {}
      return out;
    };
  }
  try { renderBar(); } catch (e) {}
})();
