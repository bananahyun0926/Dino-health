// 집중 운동 일시정지 · 초기화 + 나가도 유지되는 '현재 진행 중인 운동' 미니 바
(() => {
  const STATE_KEY = 'dino_active_session';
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

  function getActiveExerciseName() {
    try {
      const log = getDayLog(sessionDate || selectedDate);
      if (!log || !Array.isArray(log.exercises) || !log.exercises.length) return '';
      const idx = Math.min(sessionExIndex || 0, log.exercises.length - 1);
      return log.exercises[idx].name || '';
    } catch (e) { return ''; }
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
      #dino-mini-session {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: calc(74px + env(safe-area-inset-bottom));
        z-index: 950;
        display: none;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 16px;
        background: var(--card, #fff);
        color: var(--text, #1c1e1c);
        border: 1px solid var(--border, rgba(0,0,0,0.1));
        box-shadow: 0 8px 24px rgba(0,0,0,0.14);
        cursor: pointer;
      }
      #dino-mini-session.show { display: flex; }
      .sm-mini-info {
        flex: 1;
        min-width: 0;
        display: grid;
        gap: 1px;
      }
      .sm-mini-title {
        font-size: 13px;
        font-weight: 800;
        line-height: 1.25;
      }
      .sm-mini-sub {
        font-size: 12px;
        opacity: 0.7;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sm-mini-actions {
        display: inline-flex;
        gap: 6px;
        flex: none;
      }
      .sm-mini-icon {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 0;
        background: var(--fill, #f2f4f2);
        color: var(--text, #1c1e1c);
        font-size: 14px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .sm-mini-icon.danger {
        color: #c62828;
        background: rgba(198,40,40,0.08);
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

  function ensureMiniBar() {
    let mini = document.getElementById('dino-mini-session');
    if (mini) return mini;
    mini = document.createElement('div');
    mini.id = 'dino-mini-session';
    mini.setAttribute('role', 'button');
    mini.setAttribute('aria-label', '현재 진행 중인 운동으로 돌아가기');
    mini.innerHTML = `
      <span class="sm-dot" id="sm-mini-dot"></span>
      <div class="sm-mini-info">
        <div class="sm-mini-title" id="sm-mini-title">현재 진행 중인 운동</div>
        <div class="sm-mini-sub" id="sm-mini-sub">00:00</div>
      </div>
      <div class="sm-mini-actions">
        <button type="button" class="sm-mini-icon" id="sm-mini-pause" aria-label="운동 일시정지 또는 재개">⏸</button>
        <button type="button" class="sm-mini-icon danger" id="sm-mini-reset" aria-label="운동 초기화">↻</button>
      </div>
    `;
    document.body.appendChild(mini);
    mini.onclick = e => {
      if (e.target.closest('button')) return;
      if (sessionDate) selectedDate = sessionDate;
      switchView('session');
      if (typeof renderSession === 'function') renderSession();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    mini.querySelector('#sm-mini-pause').onclick = e => {
      e.stopPropagation();
      togglePause();
    };
    mini.querySelector('#sm-mini-reset').onclick = e => {
      e.stopPropagation();
      resetSession();
    };
    return mini;
  }

  function updateDisplays() {
    const t = typeof formatTimer === 'function' ? formatTimer(sessionSeconds || 0) : '00:00';
    const clock = document.getElementById('sess-clock');
    if (clock && active) {
      clock.textContent = `${paused ? '일시정지' : '운동 중'} · ${t}`;
    }

    const ctrlDot = document.getElementById('sm-ctrl-dot');
    const ctrlLabel = document.getElementById('sm-ctrl-label');
    const btnPause = document.getElementById('sm-btn-pause');
    if (ctrlDot) ctrlDot.classList.toggle('paused', paused);
    if (ctrlLabel) ctrlLabel.textContent = paused ? `일시정지 · ${t}` : `진행 중 · ${t}`;
    if (btnPause) btnPause.textContent = paused ? '계속하기' : '일시정지';

    const mini = ensureMiniBar();
    const showMini = active && (typeof currentView !== 'undefined' && currentView !== 'session');
    mini.classList.toggle('show', !!showMini);
    if (showMini) {
      const mDot = document.getElementById('sm-mini-dot');
      const mTitle = document.getElementById('sm-mini-title');
      const mSub = document.getElementById('sm-mini-sub');
      const mPause = document.getElementById('sm-mini-pause');
      if (mDot) mDot.classList.toggle('paused', paused);
      if (mTitle) mTitle.textContent = paused ? '일시정지된 운동' : '현재 진행 중인 운동';
      const exName = getActiveExerciseName();
      if (mSub) mSub.textContent = exName ? `${exName} · ${t}` : t;
      if (mPause) mPause.textContent = paused ? '▶' : '⏸';
    }
  }

  function togglePause() {
    if (!active) return;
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

  // Wrap startSession / exitSession / finishWorkout / switchView safely
  const origStart = window.startSession;
  if (typeof origStart === 'function') {
    window.startSession = function () {
      const res = origStart.apply(this, arguments);
      active = true;
      paused = false;
      sessionDate = selectedDate;
      injectStyle();
      ensureCtrlBar();
      ensureMiniBar();
      startClockLoop();
      saveState();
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
  ensureMiniBar();
  restoreState();
  updateDisplays();
})();
