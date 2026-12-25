// 운동 특성별 무게 추천 (기존 analyzeProgression을 대체)
(() => {
  // [이름 패턴, 최소회, 최대회, 증량kg, 첫 무게(체중 비율)]  위에서부터 먼저 맞는 규칙 적용
  const RULES = [
    [/플랭크|월 싯|할로우 홀드|엘싯/, 0, 0, 0, 0],
    [/클린|스내치|저크|스러스터|푸시 프레스/, 2, 5, 2.5, 0.25],
    [/레터럴|프론트 레이즈|리어 델트|리버스 펙덱|페이스 풀|킥백|리스트 컬/, 12, 20, 1, 0.05],
    [/레그 컬/, 10, 15, 2.5, 0.25], [/레그 익스텐션/, 10, 15, 5, 0.3],
    [/카프/, 12, 20, 5, 0.4], [/어브덕션|어덕션/, 12, 20, 5, 0.3],
    [/플라이|크로스오버|풀오버|스트레이트 암/, 10, 15, 2.5, 0.1],
    [/컬|푸시다운|익스텐션|스컬/, 8, 15, 2.5, 0.12],
    [/레그 프레스|핵 스쿼트|브이 스쿼트|펜듈럼/, 8, 12, 10, 0.8],
    [/데드리프트|랙 풀/, 3, 6, 5, 0.6],
    [/스쿼트|힙 쓰러스트/, 5, 8, 5, 0.5],
    [/런지|스텝업|불가리안/, 8, 12, 2.5, 0.15],
    [/오버헤드|숄더 프레스|밀리터리|아놀드/, 6, 10, 2.5, 0.2],
    [/벤치프레스|벤치 프레스/, 5, 8, 2.5, 0.4],
    [/로우|풀다운/, 8, 12, 2.5, 0.35],
    [/프레스/, 8, 12, 2.5, 0.3]
  ];
  const half = v => Math.round(v * 2) / 2;

  window.analyzeProgression = function (name, part, motion, excludeDate) {
    const catalog = (typeof getAllCatalogExercises === 'function') ? getAllCatalogExercises() : QUICK_EXERCISES;
    const info = catalog.find(q => q.name === name) || {};
    const inferred = (typeof smartAnalyzeExercise === 'function') ? smartAnalyzeExercise(name) : (typeof guessExercise === 'function' ? guessExercise(name) : {});
    const equip = info.equip || inferred.equip || '머신';
    const assisted = /어시스트/.test(name);
    const rule = RULES.find(r => r[0].test(name));
    let [, min, max, step, ratio] = rule || [null, 8, 12, 2.5, 0.2];
    if (equip === '덤벨') { step = Math.min(step, 2); ratio *= 0.45; } // 한 손 무게
    const out = (badge, headline, reason, recWeight, recReps) =>
      ({ isFirst: false, badge, headline, reason, recWeight, recReps, canApply: recReps !== null });

    if (rule && max === 0) return out('버티기', '자세가 무너지기 전까지 버티기', '시간으로 하는 운동이라 무게 대신 버티는 시간을 늘려요.', null, null);

    let last = null;
    for (const d of getAllLogDates()) {
      if (d === excludeDate) continue;
      const ex = ((getDayLog(d) || {}).exercises || []).find(x => x.name === name);
      const sets = ex ? (ex.sets || []).filter(s => s.done && Number(s.reps) > 0) : [];
      if (sets.length) { last = { d, sets }; break; }
    }
    const bodyweight = equip === '맨몸';
    if (!last) {
      const body = getBodyProfile();
      if (bodyweight) return out('첫 기록', `${min}회부터 시작`, '1~2회 더 할 수 있을 때 멈춰 기준을 잡아요.', 0, min);
      if (!body || !rule || assisted) return out('첫 기록', `${min}~${max}회 되는 가벼운 무게부터`, rule && !assisted ? '체중을 입력하면 시작 무게를 계산해 드려요.' : '이 운동은 기준이 부족해 직접 맞춰 주세요.', null, null);
      let w = Math.round(body.weight * ratio / 2.5) * 2.5;
      if (equip === '바벨') w = Math.max(20, w);
      w = Math.max(2.5, w);
      return out('시작 무게', `${w}kg × ${min}회로 시작`, `체중과 운동 특성으로 잡은 보수적인 추정치예요. 무거우면 바로 낮추세요.${equip === '덤벨' ? ' 덤벨은 한 손 기준이에요.' : ''}`, w, min);
    }

    const weights = last.sets.map(s => Number(s.weight) || 0);
    const w = assisted ? Math.min(...weights) : Math.max(...weights);
    const reps = Math.min(...last.sets.filter(s => (Number(s.weight) || 0) === w).map(s => Number(s.reps)));
    const days = Math.round((Date.now() - new Date(last.d + 'T00:00:00')) / 86400000);
    const was = `지난 ${shortDate(last.d)} ${w ? w + 'kg' : '맨몸'} 최소 ${reps}회.`;
    if (bodyweight || w === 0) return out('+1회', `세트당 ${reps + 1}회 도전`, was, 0, reps + 1);
    if (days > 21 && !assisted) return out('복귀', `${half(w * 0.9)}kg × ${min}회`, `${was} 3주 넘게 쉬어서 약 10% 낮춰 시작해요.`, half(w * 0.9), min);
    if (reps >= max) {
      const next = half(assisted ? Math.max(0, w - step) : w + step);
      return out(assisted ? '보조 줄이기' : `+${step}kg`, `${next}kg × ${min}회`, `${was} 목표 상한 ${max}회를 채웠어요.${assisted ? ' 보조 무게는 줄일수록 어려워져요.' : ''}`, next, min);
    }
    if (reps < min - 1) {
      const next = half(assisted ? w + step : Math.max(0, w - step));
      return out('무게 조절', `${next}kg × ${min}회`, `${was} 목표 ${min}~${max}회보다 적어 부담을 낮춰요.`, next, min);
    }
    return out('+1회', `${w}kg × ${Math.min(max, reps + 1)}회 도전`, `${was} 목표는 ${min}~${max}회예요.`, w, Math.min(max, reps + 1));
  };
})();
