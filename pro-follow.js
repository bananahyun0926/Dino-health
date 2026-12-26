// 보디빌더 '더 보기' 전용 화면 + 루틴 따라가기/취소
(() => {
  const style = document.createElement('style');
  style.textContent = `
    body.pro-only #view-workout > :not(.pro-host) { display: none !important; }
    body.pro-only .pro-strip { flex-direction: column; overflow: visible; }
    body.pro-only .pro-strip .pro-card { width: 100%; max-width: none; flex: none; }
    .pro-more { min-height: 40px; padding: 0 4px; cursor: pointer; }`;
  document.head.appendChild(style);

  const view = document.getElementById('view-workout');
  let host = document.getElementById('pro-strip');
  while (host.parentElement !== view) host = host.parentElement;
  host.classList.add('pro-host');

  const more = [...host.querySelectorAll('.sec-sub')].find(n => n.textContent.includes('더 보기'));
  if (more) {
    more.classList.add('pro-more');
    more.setAttribute('role', 'button');
    more.tabIndex = 0;
    const toggle = () => {
      const on = document.body.classList.toggle('pro-only');
      more.textContent = on ? '← 돌아가기' : '눌러서 더 보기';
      window.scrollTo(0, 0);
    };
    more.addEventListener('click', toggle);
    more.addEventListener('keydown', e => { if (e.key === 'Enter') toggle(); });
  }

  // 따라가기로 담은 종목 중 아직 한 세트도 안 한 것만 제거
  const removeAdded = id => {
    const log = getDayLog(selectedDate);
    if (!log || !Array.isArray(log.exercises)) return;
    log.exercises = log.exercises.filter(x => x.followedFrom !== id || (x.sets || []).some(s => s.done));
    saveDayLog(selectedDate, log);
  };
  const refresh = () => { renderProStrip(); renderActiveProgramCard(); renderProSheetDay(); renderWorkout(); };

  window.followSelectedPro = function () {
    const prog = PROGRAMS.find(p => p.id === selectedProId);
    if (!prog) return;
    if (activeProgram && activeProgram.id === prog.id) {
      removeAdded(prog.id);
      activeProgram = null;
      localStorage.removeItem('active_program');
      refresh();
      showToast(`${prog.name} 루틴을 취소했어요`);
      return;
    }
    if (activeProgram) removeAdded(activeProgram.id);
    activeProgram = { id: prog.id, dayIndex: selectedProDayIndex };
    saveJSON('active_program', activeProgram);
    const log = getDayLog(selectedDate) || { sourceLabel: prog.name, completed: false, exercises: [] };
    const have = new Set((log.exercises || []).map(x => x.name));
    const added = buildExercisesFromDay(prog.days[selectedProDayIndex])
      .filter(x => !have.has(x.name)).map(x => ({ ...x, followedFrom: prog.id }));
    log.exercises = [...(log.exercises || []), ...added];
    saveDayLog(selectedDate, log);
    closeSheet('sheet-pro');
    document.body.classList.remove('pro-only');
    if (more) more.textContent = '눌러서 더 보기';
    refresh();
    showToast(`내 루틴에 ${added.length}종목을 추가했어요`);
  };

  const original = window.renderProSheetDay;
  window.renderProSheetDay = function () {
    original();
    const on = activeProgram && activeProgram.id === selectedProId;
    document.getElementById('pro-follow-btn').textContent = on ? '따라가기 취소' : '이 루틴 따라가기';
  };
})();
