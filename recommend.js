// 운동별 기구 단위 · 원판 계산 · 본세트 분리 · 피로도 보정 코치 엔진 (오프라인 · 무료)
(() => {
  // [이름 패턴, 최소회, 최대회, 기본 증량kg, 첫 무게(체중비), 핵심 코칭 팁]
  const RULES = [
    [/플랭크|월 ?싯|할로우 ?홀드|엘 ?싯|데드행/, 0, 0, 0, 0, '허리가 꺾이지 않고 호흡이 유지되는 시간까지 버티세요.'],
    [/클린|스내치|저크|스러스터|푸시 ?프레스/, 2, 5, 5, 0.30, '폭발적으로 밀어 올리고 자세가 흔들리면 바로 멈추세요.'],
    [/데드리프트|랙 ?풀/, 3, 6, 5, 0.60, '바를 정강이에 바짝 붙여 허리가 아닌 둔근·햄스트링으로 밀어 올리세요.'],
    [/불가리안|스플릿 ?스쿼트|런지|스텝업/, 8, 12, 2, 0.16, '앞발 뒤꿈치로 지면을 밀어 올리며 무릎이 안쪽으로 모이지 않게 하세요.'],
    [/힙 ?쓰러스트|글루트 ?브릿지/, 8, 12, 5, 0.50, '맨 위에서 허리를 꺾지 말고 엉덩이만 1초 강하게 조이세요.'],
    [/스쿼트/, 5, 8, 5, 0.50, '발바닥 전체로 지면을 밀고 복압을 잡은 채 대퇴가 수평 이하까지 내려가세요.'],
    [/레그 ?프레스|핵 ?스쿼트|브이 ?스쿼트|펜듈럼/, 8, 12, 10, 0.85, '무릎을 다 펴 잠그지 말고, 허리가 패드에서 뜨기 직전까지만 내리세요.'],
    [/루마니안|RDL|스티프/i, 8, 12, 5, 0.45, '무릎을 살짝 고정하고 엉덩이를 뒤로 빼 햄스트링 이완에 집중하세요.'],
    [/레그 ?컬/, 10, 15, 5, 0.28, '반동 없이 끝까지 당겨 1초 멈추고 천천히 펴세요.'],
    [/레그 ?익스텐션/, 10, 15, 5, 0.32, '허벅지 앞 힘으로 끝까지 펴고 내릴 때 2초 버티세요.'],
    [/카프 ?레이즈|카프/, 12, 20, 5, 0.40, '발목을 끝까지 늘려 1초 멈춘 뒤 강하게 까치발을 드세요.'],
    [/어브덕션|어덕션|이너|아웃타이/, 12, 20, 5, 0.32, '상체를 고정하고 엉덩이·안쪽 허벅지 긴장을 놓지 마세요.'],
    [/인클라인.*벤치|인클라인.*프레스/, 6, 10, 5, 0.32, '등받이 30~45도에서 윗가슴으로 천천히 내리고 수직으로 미세요.'],
    [/디클라인.*프레스|체스트 ?프레스|벤치 ?프레스|벤치프레스/, 5, 8, 5, 0.40, '견갑을 모으고 내려 팔꿈치를 45도 안팎으로 유지하세요.'],
    [/플라이|크로스오버|펙덱|체스트 ?플라이/, 10, 15, 5, 0.14, '팔꿈치 각도를 고정한 채 가슴이 벌어지는 느낌으로 천천히 여세요.'],
    [/리버스 ?펙덱|리어 ?델트|페이스 ?풀/, 12, 20, 2.5, 0.08, '승모근을 내리고 어깨 뒤쪽으로 당겨 1초 멈추세요.'],
    [/오버헤드|숄더 ?프레스|밀리터리|아놀드|OHP/i, 6, 10, 5, 0.24, '복근·엉덩이에 힘을 줘 허리가 꺾이지 않게 귀 옆으로 수직 밀어 올리세요.'],
    [/사레레|레터럴 ?레이즈|사이드 ?레터럴|프론트 ?레이즈/, 12, 20, 2, 0.07, '승모근에 힘 빼고 어깨로 옆으로 멀리 던진다는 느낌으로 드세요.'],
    [/슈러그/, 10, 15, 5, 0.40, '어깨를 돌리지 말고 수직으로 으쓱 올렸다가 1초 멈추세요.'],
    [/바벨 ?로우|티바 ?로우|펜들레이|덤벨 ?로우|시티드 ?로우|케이블 ?로우|로우/, 8, 12, 5, 0.38, '팔이 아니라 팔꿈치를 뒤·아래로 찍는 느낌으로 광배를 조이세요.'],
    [/암 ?풀다운|스트레이트 ?암|풀오버/, 10, 15, 5, 0.22, '팔꿈치를 살짝 고정하고 광배근으로 바를 허벅지까지 쓸어내리세요.'],
    [/랫 ?풀다운|풀다운/, 8, 12, 5, 0.42, '가슴을 살짝 열고 팔꿈치를 옆구리 아래로 끌어내리세요.'],
    [/풀업|턱걸이|친업/, 6, 12, 2.5, 0, '반동 없이 가슴 상단이 바에 닿는 느낌으로 당기고 끝까지 천천히 내려오세요.'],
    [/해머 ?컬|프리처 ?컬|바벨 ?컬|덤벨 ?컬|케이블 ?컬|이지바.*컬|이두 ?컬|컬/, 8, 15, 2.5, 0.16, '팔꿈치를 옆구리에 고정해 상체 반동 없이 이두로 감아올리세요.'],
    [/트라이셉|푸시다운|스컬 ?크러셔|오버헤드 ?익스텐션|킥백|삼두/, 10, 15, 2.5, 0.18, '팔꿈치가 흔들리지 않게 고정하고 마지막에 삼두를 1초 조이세요.'],
    [/케이블 ?크런치|크런치|레그 ?레이즈|행잉.*레이즈|러시안 ?트위스트/, 12, 20, 2.5, 0.15, '허리 반동이 아니라 갈비뼈를 골반 쪽으로 말아 복근을 조이세요.'],
    [/프레스/, 8, 12, 5, 0.30, '내릴 때 2초 통제하고 밀 때 호흡을 내쉬며 안정적으로 미세요.']
  ];

  // 장비별 현실 단위 반올림
  function snapWeight(raw, equip, name, isLightIso) {
    if (equip === '맨몸') return 0;
    const isEz = /이지바|EZ/i.test(name);
    const isSmith = /스미스/.test(name);
    if (equip === '덤벨') {
      // 한국 헬스장 덤벨 현실 단위: 한 손 짝수 kg (2, 4, 6, ...)
      const step = 2;
      return Math.max(2, Math.round(raw / step) * step);
    }
    if (equip === '바벨') {
      if (isEz) return Math.max(10, Math.round(raw / 5) * 5);
      // 올림픽 바 20kg + 양쪽 2.5kg 이상 = 5kg 단위 (37.5kg 같은 비현실적 숫자 방지)
      return Math.max(20, Math.round(raw / 5) * 5);
    }
    if (isSmith) return Math.max(10, Math.round(raw / 5) * 5);
    // 머신 / 케이블 핀 스택: 기본 5kg 단위, 고립/어깨 레이즈 등은 2.5kg 허용
    const step = isLightIso ? 2.5 : 5;
    return Math.max(step, Math.round(raw / step) * step);
  }

  // 바벨 / EZ바 원판 조합 텍스트 (한쪽 기준)
  function plateHint(totalW, equip, name) {
    if (equip !== '바벨') return '';
    const isEz = /이지바|EZ/i.test(name);
    const isSmith = /스미스/.test(name);
    if (isSmith) return '스미스 바 무게는 기구마다 달라 양쪽 원판 기준으로 맞춰 주세요.';
    const bar = isEz ? 10 : 20;
    const barLabel = isEz ? 'EZ바 10kg' : '빈 바 20kg';
    if (totalW <= bar) return ` (${barLabel}만 사용)`;
    let perSide = (totalW - bar) / 2;
    const plates = [];
    for (const p of [20, 15, 10, 5, 2.5, 1.25]) {
      while (perSide >= p - 0.01) {
        plates.push(p);
        perSide -= p;
      }
    }
    if (!plates.length) return '';
    return ` (${barLabel} + 양쪽 ${plates.join('·')}kg)`;
  }

  // 워밍업 세트 제거: 최고 중량의 70% 이상만 본세트로 인정
  function extractWorkingSets(sets) {
    if (!sets.length) return [];
    const maxW = Math.max(...sets.map(s => Number(s.weight) || 0));
    if (maxW <= 0) return sets;
    const working = sets.filter(s => (Number(s.weight) || 0) >= maxW * 0.7);
    return working.length ? working : sets;
  }

  // 당일 루틴에서 현재 종목보다 앞에 같은 부위 복합 운동이 있는지 확인 (누적 피로 보정)
  function hasPriorFatigue(name, part, todayDate) {
    if (!todayDate || typeof getDayLog !== 'function') return null;
    const log = getDayLog(todayDate);
    if (!log || !Array.isArray(log.exercises)) return null;
    const idx = log.exercises.findIndex(x => x.name === name);
    if (idx <= 0) return null;
    const prior = log.exercises.slice(0, idx);
    const isCompound = exName => /스쿼트|데드리프트|벤치 ?프레스|오버헤드|OHP|밀리터리|바벨 ?로우|티바 ?로우|풀업|턱걸이|레그 ?프레스/i.test(exName);
    const match = prior.find(ex => ex.part === part && isCompound(ex.name));
    return match ? match.name : null;
  }

  // Epley 추정 1RM (10회 이하에서만 신뢰도 높음)
  function est1RM(w, r) {
    if (!w || !r || r <= 0) return 0;
    if (r === 1) return w;
    return Math.round(w * (1 + Math.min(r, 15) / 30));
  }

  window.analyzeProgression = function (name, part, motion, excludeDate) {
    const catalog = (typeof getAllCatalogExercises === 'function') ? getAllCatalogExercises() : QUICK_EXERCISES;
    const info = catalog.find(q => q.name === name) || {};
    const inferred = (typeof smartAnalyzeExercise === 'function') ? smartAnalyzeExercise(name) : {};
    const equip = info.equip || inferred.equip || '머신';
    const assisted = /어시스트/.test(name);
    const isEz = /이지바|EZ/i.test(name);
    const isLightIso = /레터럴|프론트 레이즈|리어 델트|리버스 펙덱|페이스 풀|킥백|컬|푸시다운|익스텐션|스컬/.test(name);
    const rule = RULES.find(r => r[0].test(name));
    let [, min, max, step, ratio, cue] = rule || [null, 8, 12, 5, 0.22, '반동을 줄이고 목표 부위 자극을 느끼며 일정한 템포로 수행하세요.'];

    // 장비별 증량 폭 및 첫 무게 비율 보정
    if (equip === '덤벨') {
      step = 2; // 한 손 덤벨 2kg 단위
      ratio *= 0.45; // 양손 합산 → 한 손 기준
    } else if (equip === '바벨' && !isEz) {
      step = Math.max(step, 5); // 올림픽 바 양쪽 2.5kg 이상 → +5kg 단위
    } else if (equip === '머신' || equip === '케이블') {
      step = isLightIso ? 2.5 : Math.max(step, 5);
    }

    const equipNote = equip === '덤벨' ? ' (한 손 기준)' : '';
    const out = (badge, headline, reason, recWeight, recReps) =>
      ({ isFirst: false, badge, headline, reason, recWeight, recReps, canApply: recReps !== null });

    if (rule && max === 0) {
      return out('버티기', '자세 유지되는 한계까지 버티기', `${cue}`, null, null);
    }

    let last = null;
    for (const d of getAllLogDates()) {
      if (d === excludeDate) continue;
      const ex = ((getDayLog(d) || {}).exercises || []).find(x => x.name === name);
      const sets = ex ? (ex.sets || []).filter(s => s.done && Number(s.reps) > 0) : [];
      if (sets.length) { last = { d, sets }; break; }
    }

    const bodyweight = equip === '맨몸';
    const fatigueBy = hasPriorFatigue(name, part, excludeDate);

    // ── 첫 기록: 체격 + 기구 실제 단위 + 원판 조합 계산 ──
    if (!last) {
      const body = getBodyProfile();
      if (bodyweight) {
        return out('첫 기록', `맨몸 ${min}회부터 시작`, `여유 1~2회 남길 때 멈춰 기준을 잡아요. ${cue}`, 0, min);
      }
      if (!body || !rule || assisted) {
        return out(
          '첫 기록',
          `${min}~${max}회 가능한 가벼운 무게`,
          (rule && !assisted ? '체중을 입력하면 기구 단위에 맞춰 첫 무게를 계산해요. ' : '') + cue,
          null,
          null
        );
      }
      let raw = body.weight * ratio;
      if (fatigueBy) raw *= 0.90; // 앞 복합운동 피로 반영
      const w = snapWeight(raw, equip, name, isLightIso);
      const plates = plateHint(w, equip, name);
      const fatTxt = fatigueBy ? ` 앞서 ${fatigueBy} 피로를 감안해 10% 낮췄어요.` : '';
      return out(
        '시작 무게',
        `${w}kg × ${min}회${equipNote}`,
        `체중 ${body.weight}kg 기준 현실 단위${plates}로 잡은 첫 무게예요.${fatTxt} ${cue}`,
        w,
        min
      );
    }

    // ── 지난 기록 있음: 워밍업 제외 본세트만 추출 ──
    const allSets = last.sets;
    const workSets = extractWorkingSets(allSets);
    const warmSkipped = allSets.length - workSets.length;
    const weights = workSets.map(s => Number(s.weight) || 0);
    const w = assisted ? Math.min(...weights) : Math.max(...weights);
    const topSets = workSets.filter(s => (Number(s.weight) || 0) === w);
    const reps = Math.min(...topSets.map(s => Number(s.reps)));
    const avgReps = Math.round(topSets.reduce((a, s) => a + Number(s.reps), 0) / topSets.length);
    const rm = w > 0 ? est1RM(w, reps) : 0;
    const days = Math.round((Date.now() - new Date(last.d + 'T00:00:00')) / 86400000);

    const warmTxt = warmSkipped > 0 ? `(워밍업 ${warmSkipped}세트 제외) ` : '';
    const rmTxt = rm > 0 && !assisted ? ` · 추정 1RM 약 ${rm}kg` : '';
    const was = `지난 ${shortDate(last.d)} ${warmTxt}본세트 ${w ? w + 'kg' : '맨몸'} 평균 ${avgReps}회(최소 ${reps}회)${rmTxt}.`;

    if (bodyweight || w === 0) {
      return out('+1회', `세트당 ${reps + 1}회 도전`, `${was} ${cue}`, 0, reps + 1);
    }

    // 3주 이상 휴식: 디로딩 10% (기구 현실 단위 스냅)
    if (days > 21 && !assisted) {
      const deload = snapWeight(w * 0.9, equip, name, isLightIso);
      return out('복귀', `${deload}kg × ${min}회${equipNote}`, `${was} 3주 넘게 쉬어 약 10% 낮춰 관절·자세부터 복구해요.${plateHint(deload, equip, name)} ${cue}`, deload, min);
    }

    // 목표 상한 도달 → 기구 실제 단위만큼 증량
    if (reps >= max) {
      const rawNext = assisted ? Math.max(0, w - step) : w + step;
      const next = snapWeight(rawNext, equip, name, isLightIso);
      if (fatigueBy && !assisted) {
        return out('유지 추천', `${w}kg × ${max}회${equipNote}`, `${was} 목표를 채웠지만 오늘 앞서 ${fatigueBy}를 해서 무리한 증량 대신 자세를 다지는 걸 권해요. ${cue}`, w, max);
      }
      return out(
        assisted ? '보조 줄이기' : `+${Math.abs(next - w) || step}kg`,
        `${next}kg × ${min}회${equipNote}`,
        `${was} 본세트 모두 ${max}회를 채워 다음 단계로 올려요.${plateHint(next, equip, name)} ${cue}`,
        next,
        min
      );
    }

    // 목표 하한 미달 → 부담 완화
    if (reps < min - 1) {
      const next = snapWeight(assisted ? w + step : Math.max(0, w - step), equip, name, isLightIso);
      return out(
        '무게 조절',
        `${next}kg × ${min}회${equipNote}`,
        `${was} 목표 ${min}~${max}회보다 부족해 자극이 무너지지 않게 한 단계 낮춰요.${plateHint(next, equip, name)} ${cue}`,
        next,
        min
      );
    }

    // 진행 중: 이중 점진(같은 무게로 +1회)
    const targetReps = Math.min(max, reps + 1);
    return out(
      '+1회',
      `${w}kg × ${targetReps}회${equipNote}`,
      `${was} ${max}회까지 채우면 ${assisted ? '보조를 줄일' : '무게를 올릴'} 타이밍이에요.${plateHint(w, equip, name)} ${cue}`,
      w,
      targetReps
    );
  };
})();
