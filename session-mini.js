// 집중 운동 일시정지 · 초기화 + 나가면 우측 하단에 뜨는 드래그 가능한 동그란 디노 타이머 원
(() => {
  const STATE_KEY = 'dino_active_session';
  const POS_KEY = 'dino_orb_pos';
  let active = false;
  let paused = false;
  let sessionDate = null;
  let tick = null;

  function saveState() {
    try {
      if (!active) localStorage.removeItem(STATE_KEY);
      else localStorage.setItem(STATE_KEY, JSON.stringify({
        active: true,
        paused,
        date: sessionDate || selectedDate,
        startedAt: paused ? null : (Date.now() - (sessionSeconds || 0) * 1000),
        seconds: sessionSeconds || 0
      }));
    } catch (e) {}
  }

  function restoreState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      if (!raw || !raw.active) return;
      active = true;
      paused = !!raw.paused;
      sessionDate = raw.date || selectedDate;
      if (paused) {
        sessionSeconds = Math.max(0, Number(raw.seconds) || 0);
      } else if (raw.startedAt) {
        sessionSeconds = Math.max(0, Math.floor((Date.now() - Number(raw.startedAt)) / 1000));
      }
      if (!paused) startClockLoop();
    } catch (e) {}
  }

  function stopClockLoop() {
    if (typeof sessionClockInterval !== 'undefined' && sessionClockInterval) {
      clearInterval(sessionClockInterval);
      sessionClockInterval = null;
    }
    if (tick) {
      clearInterval(tick);
      tick = null;
    }
  }

  function startClockLoop() {
    stopClockLoop();
    const baseStartedAt = Date.now() - (sessionSeconds || 0) * 1000;
    const step = () => {
      if (!active || paused) return;
      sessionSeconds = Math.floor((Date.now() - baseStartedAt) / 1000);
      updateDisplays();
    };
    sessionClockInterval = setInterval(step, 1000);
    tick = sessionClockInterval;
    step();
  }

  function injectStyle() {
    if (document.getElementById('session-mini-style')) return;
    const s = document.createElement('style');
    s.id = 'session-mini-style';
    s.textContent = `
      .sm-ctrl-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 0 0 10px;
        padding: 8px 10px;
        border-radius: 12px;
        background: var(--card, #fff);
        border: 1px solid var(--border, rgba(0,0,0,0.08));
      }
      .sm-status {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        font-weight: 700;
        color: var(--text, #1c1e1c);
      }
      .sm-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #22c55e;
        flex: none;
      }
      .sm-dot.paused { background: #f59e0b; }
      .sm-btns {
        display: inline-flex;
        gap: 6px;
      }
      .sm-btn {
        min-height: 32px;
        padding: 0 11px;
        border-radius: 9px;
        border: 1px solid var(--border, rgba(0,0,0,0.1));
        background: var(--fill, #f2f4f2);
        color: var(--text, #1c1e1c);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .sm-btn.danger {
        color: #c62828;
        border-color: rgba(198,40,40,0.22);
        background: rgba(198,40,40,0.06);
      }

      /* Floating draggable circular Dino orb */
      #dino-mini-orb {
        position: fixed;
        right: 16px;
        bottom: calc(82px + env(safe-area-inset-bottom));
        z-index: 960;
        display: none;
        width: 68px;
        height: 68px;
        border-radius: 50%;
        background: var(--card, #fff);
        border: 2.5px solid #22c55e;
        box-shadow: 0 8px 24px rgba(0,0,0,0.18);
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        padding: 0;
        cursor: grab;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
      }
      #dino-mini-orb.show { display: flex; }
      #dino-mini-orb.paused { border-color: #f59e0b; }
      #dino-mini-orb.dragging {
        cursor: grabbing;
        transform: scale(1.06);
        box-shadow: 0 12px 28px rgba(0,0,0,0.24);
      }
      .sm-orb-dot {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: #22c55e;
        border: 2px solid #fff;
      }
      #dino-mini-orb.paused .sm-orb-dot { background: #f59e0b; }
      .sm-orb-icon {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        object-fit: cover;
        pointer-events: none;
      }
      .sm-orb-time {
        font-size: 11px;
        font-weight: 800;
        color: var(--text, #1c1e1c);
        font-variant-numeric: tabular-nums;
        line-height: 1.1;
        letter-spacing: -0.02em;
        pointer-events: none;
      }
      @keyframes smPulse {
        0%, 100% { box-shadow: 0 8px 24px rgba(0,0,0,0.18), 0 0 0 0 rgba(34,197,94,0.38); }
        50% { box-shadow: 0 8px 24px rgba(0,0,0,0.18), 0 0 0 7px rgba(34,197,94,0); }
      }
      #dino-mini-orb.show:not(.paused):not(.dragging) {
        animation: smPulse 2s ease-in-out infinite;
      }
    `;
    document.head.appendChild(s);
  }

  function ensureCtrlBar() {
    const view = document.getElementById('view-session');
    const tabs = document.getElementById('session-ex-tabs');
    if (!view || !tabs) return null;
    let bar = document.getElementById('sm-ctrl-bar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'sm-ctrl-bar';
    bar.className = 'sm-ctrl-bar';
    bar.innerHTML = `
      <span class="sm-status"><span class="sm-dot" id="sm-ctrl-dot"></span><span id="sm-ctrl-label">진행 중</span></span>
      <span class="sm-btns">
        <button type="button" class="sm-btn" id="sm-btn-pause">일시정지</button>
        <button type="button" class="sm-btn danger" id="sm-btn-reset">초기화</button>
      </span>
    `;
    view.insertBefore(bar, tabs);
    bar.querySelector('#sm-btn-pause').onclick = togglePause;
    bar.querySelector('#sm-btn-reset').onclick = resetSession;
    return bar;
  }

  function applySavedPos(orb) {
    try {
      const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (!p || typeof p.left !== 'number' || typeof p.top !== 'number') return;
      const maxL = Math.max(8, window.innerWidth - 76);
      const maxT = Math.max(8, window.innerHeight - 100);
      const left = Math.min(maxL, Math.max(8, p.left));
      const top = Math.min(maxT, Math.max(56, p.top));
      orb.style.left = left + 'px';
      orb.style.top = top + 'px';
      orb.style.right = 'auto';
      orb.style.bottom = 'auto';
    } catch (e) {}
  }

  function ensureOrb() {
    let orb = document.getElementById('dino-mini-orb');
    if (orb) return orb;
    orb = document.createElement('div');
    orb.id = 'dino-mini-orb';
    orb.setAttribute('role', 'button');
    orb.setAttribute('aria-label', '현재 진행 중인 운동으로 돌아가기 (드래그해 이동 가능)');
    orb.innerHTML = `
      <span class="sm-orb-dot"></span>
      <img class="sm-orb-icon" src="icon-192.png" alt="디노">
      <span class="sm-orb-time" id="sm-orb-time">00:00</span>
    `;
    document.body.appendChild(orb);
    applySavedPos(orb);

    // Drag (pointer events + tap detection)
    let startX = 0, startY = 0, origL = 0, origT = 0, dragging = false, moved = false;
    const onDown = e => {
      const pt = e.touches ? e.touches[0] : e;
      const rect = orb.getBoundingClientRect();
      startX = pt.clientX;
      startY = pt.clientY;
      origL = rect.left;
      origT = rect.top;
      dragging = true;
      moved = false;
      orb.classList.add('dragging');
    };
    const onMove = e => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - startX;
      const dy = pt.clientY - startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
      if (moved) {
        e.preventDefault();
        const maxL = Math.max(8, window.innerWidth - 76);
        const maxT = Math.max(56, window.innerHeight - 100);
        const left = Math.min(maxL, Math.max(8, origL + dx));
        const top = Math.min(maxT, Math.max(56, origT + dy));
        orb.style.left = left + 'px';
        orb.style.top = top + 'px';
        orb.style.right = 'auto';
        orb.style.bottom = 'auto';
      }
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      orb.classList.remove('dragging');
      if (moved) {
        const rect = orb.getBoundingClientRect();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ left: rect.left, top: rect.top })); } catch (e) {}
      } else {
        // Pure tap -> reopen workout session!
        if (sessionDate) selectedDate = sessionDate;
        switchView('session');
        if (typeof renderSession === 'function') renderSession();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    orb.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
    orb.addEventListener('mousedown', onDown);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);

    return orb;
  }

  function updateDisplays() {
    const t = typeof formatTimer === 'function' ? formatTimer(sessionSeconds || 0) : '00:00';
    const clock = document.getElementById('sess-clock');
    if (clock) {
      if (!active) clock.textContent = `대기 중 · ${t}`;
      else clock.textContent = `${paused ? '일시정지' : '운동 중'} · ${t}`;
    }

    const ctrlDot = document.getElementById('sm-ctrl-dot');
    const ctrlLabel = document.getElementById('sm-ctrl-label');
    const btnPause = document.getElementById('sm-btn-pause');
    if (ctrlDot) ctrlDot.classList.toggle('paused', !active || paused);
    if (ctrlLabel) ctrlLabel.textContent = !active ? `대기 중 · ${t}` : (paused ? `일시정지 · ${t}` : `진행 중 · ${t}`);
    if (btnPause) btnPause.textContent = !active ? '시작' : (paused ? '계속하기' : '일시정지');

    const orb = ensureOrb();
    const showOrb = active && (typeof currentView !== 'undefined' && currentView !== 'session');
    orb.classList.toggle('show', !!showOrb);
    orb.classList.toggle('paused', paused);
    const orbTime = document.getElementById('sm-orb-time');
    if (orbTime) orbTime.textContent = t;
  }

  function togglePause() {
    if (!active) {
      active = true;
      paused = false;
      sessionDate = selectedDate;
      startClockLoop();
      saveState();
      updateDisplays();
      if (typeof showToast === 'function') showToast('운동 타이머를 시작했어요');
      return;
    }
    paused = !paused;
    if (paused) {
      stopClockLoop();
      if (typeof showToast === 'function') showToast('운동을 일시정지했어요');
    } else {
      startClockLoop();
      if (typeof showToast === 'function') showToast('운동을 다시 시작했어요');
    }
    saveState();
    updateDisplays();
  }

  function resetSession() {
    if (!confirm('진행 중인 운동 타이머를 초기화하고 종료할까요?\n(체크한 세트 기록은 그대로 유지돼요)')) return;
    active = false;
    paused = false;
    sessionDate = null;
    sessionSeconds = 0;
    stopClockLoop();
    saveState();
    updateDisplays();
    if (typeof currentView !== 'undefined' && currentView === 'session') {
      switchView('workout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (typeof showToast === 'function') showToast('운동 타이머를 초기화했어요');
  }

  // Wrap enterSession (real function name in index.html!) / exitSession / finishWorkout / switchView safely
  const origEnter = window.enterSession;
  if (typeof origEnter === 'function') {
    window.enterSession = function (startIdx, autoStart = true) {
      const res = origEnter.apply(this, [startIdx, autoStart]);
      injectStyle();
      ensureCtrlBar();
      ensureOrb();
      if (autoStart) {
        const wasActive = active;
        active = true;
        if (!wasActive) paused = false;
        sessionDate = selectedDate;
        if (!paused) startClockLoop();
        else stopClockLoop();
        saveState();
      } else if (!active) {
        stopClockLoop();
      }
      updateDisplays();
      return res;
    };
  }

  const origExit = window.exitSession;
  if (typeof origExit === 'function') {
    window.exitSession = function () {
      const res = origExit.apply(this, arguments);
      saveState();
      updateDisplays();
      return res;
    };
  }

  const origFinish = window.finishWorkout;
  if (typeof origFinish === 'function') {
    window.finishWorkout = function () {
      const res = origFinish.apply(this, arguments);
      active = false;
      paused = false;
      sessionDate = null;
      sessionSeconds = 0;
      stopClockLoop();
      saveState();
      updateDisplays();
      return res;
    };
  }

  const origSwitch = window.switchView;
  if (typeof origSwitch === 'function') {
    window.switchView = function () {
      const res = origSwitch.apply(this, arguments);
      updateDisplays();
      return res;
    };
  }

  injectStyle();
  ensureCtrlBar();
  ensureOrb();
  restoreState();
  updateDisplays();
})();
