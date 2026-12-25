// 미니멀 대표 운동 카탈로그: 같은 동작은 하나로 묶고 미리보기에서 장비(바벨/덤벨/머신/케이블/맨몸)를 선택
(() => {
  const CURATED = [
    // 가슴
    { name: '벤치프레스', part: '가슴', equip: '바벨', sets: 3, weight: 0, reps: 8, variants: [
      { label: '바벨', name: '바벨 벤치프레스', equip: '바벨', reps: 8 },
      { label: '덤벨', name: '덤벨 벤치프레스', equip: '덤벨', reps: 10 },
      { label: '머신', name: '체스트 프레스 머신', equip: '머신', reps: 10 },
      { label: '스미스', name: '스미스 머신 벤치프레스', equip: '머신', reps: 8 }
    ]},
    { name: '인클라인 프레스', part: '가슴', equip: '덤벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '덤벨', name: '인클라인 덤벨 프레스', equip: '덤벨', reps: 10 },
      { label: '바벨', name: '인클라인 바벨 벤치프레스', equip: '바벨', reps: 8 },
      { label: '스미스', name: '스미스 머신 인클라인 프레스', equip: '머신', reps: 8 }
    ]},
    { name: '체스트 플라이', part: '가슴', equip: '케이블', sets: 3, weight: 0, reps: 12, variants: [
      { label: '케이블', name: '케이블 플라이', equip: '케이블', reps: 12 },
      { label: '머신', name: '펙덱 플라이', equip: '머신', reps: 12 },
      { label: '덤벨', name: '덤벨 플라이', equip: '덤벨', reps: 12 }
    ]},
    { name: '푸시업', part: '가슴', equip: '맨몸', sets: 3, weight: 0, reps: 15 },
    { name: '딥스', part: '가슴', equip: '맨몸', sets: 3, weight: 0, reps: 10 },

    // 등
    { name: '랫풀다운', part: '등', equip: '케이블', sets: 3, weight: 0, reps: 10 },
    { name: '로우', part: '등', equip: '케이블', sets: 3, weight: 0, reps: 10, variants: [
      { label: '케이블', name: '시티드 케이블 로우', equip: '케이블', reps: 10 },
      { label: '바벨', name: '바벨 로우', equip: '바벨', reps: 8 },
      { label: '덤벨', name: '원암 덤벨 로우', equip: '덤벨', reps: 10 },
      { label: '티바', name: '티바 로우', equip: '바벨', reps: 10 }
    ]},
    { name: '데드리프트', part: '등', equip: '바벨', sets: 3, weight: 0, reps: 5, variants: [
      { label: '바벨', name: '컨벤셔널 데드리프트', equip: '바벨', reps: 5 },
      { label: '덤벨', name: '덤벨 루마니안 데드리프트', equip: '덤벨', reps: 10 }
    ]},
    { name: '풀업', part: '등', equip: '맨몸', sets: 3, weight: 0, reps: 8 },

    // 하체
    { name: '스쿼트', part: '하체', equip: '바벨', sets: 3, weight: 0, reps: 8, variants: [
      { label: '바벨', name: '바벨 스쿼트', equip: '바벨', reps: 8 },
      { label: '덤벨', name: '고블렛 스쿼트', equip: '덤벨', reps: 12 },
      { label: '맨몸', name: '맨몸 스쿼트', equip: '맨몸', reps: 15 }
    ]},
    { name: '레그 프레스', part: '하체', equip: '머신', sets: 3, weight: 0, reps: 10 },
    { name: '레그 익스텐션', part: '하체', equip: '머신', sets: 3, weight: 0, reps: 12 },
    { name: '레그 컬', part: '하체', equip: '머신', sets: 3, weight: 0, reps: 12 },
    { name: '불가리안 스플릿 스쿼트', part: '하체', equip: '덤벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '덤벨', name: '불가리안 스플릿 스쿼트', equip: '덤벨', reps: 10 },
      { label: '맨몸', name: '맨몸 불가리안 스플릿 스쿼트', equip: '맨몸', reps: 12 }
    ]},
    { name: '힙 쓰러스트', part: '하체', equip: '바벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '바벨', name: '바벨 힙 쓰러스트', equip: '바벨', reps: 10 },
      { label: '맨몸', name: '글루트 브릿지', equip: '맨몸', reps: 15 }
    ]},
    { name: '카프 레이즈', part: '하체', equip: '머신', sets: 3, weight: 0, reps: 15, variants: [
      { label: '머신', name: '스탠딩 카프 레이즈', equip: '머신', reps: 15 },
      { label: '맨몸', name: '맨몸 카프 레이즈', equip: '맨몸', reps: 20 }
    ]},

    // 어깨
    { name: '숄더 프레스', part: '어깨', equip: '덤벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '덤벨', name: '시티드 덤벨 숄더 프레스', equip: '덤벨', reps: 10 },
      { label: '바벨', name: '오버헤드 프레스', equip: '바벨', reps: 8 },
      { label: '머신', name: '숄더 프레스 머신', equip: '머신', reps: 10 }
    ]},
    { name: '사이드 레터럴 레이즈', part: '어깨', equip: '덤벨', sets: 3, weight: 0, reps: 15, variants: [
      { label: '덤벨', name: '사이드 레터럴 레이즈', equip: '덤벨', reps: 15 },
      { label: '케이블', name: '케이블 레터럴 레이즈', equip: '케이블', reps: 15 }
    ]},
    { name: '페이스 풀', part: '어깨', equip: '케이블', sets: 3, weight: 0, reps: 15 },
    { name: '리버스 펙덱 플라이', part: '어깨', equip: '머신', sets: 3, weight: 0, reps: 15 },
    { name: '슈러그', part: '어깨', equip: '덤벨', sets: 3, weight: 0, reps: 12, variants: [
      { label: '덤벨', name: '덤벨 슈러그', equip: '덤벨', reps: 12 },
      { label: '바벨', name: '바벨 슈러그', equip: '바벨', reps: 12 }
    ]},

    // 팔
    { name: '컬', part: '팔', equip: '바벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '바벨', name: '바벨 컬', equip: '바벨', reps: 10 },
      { label: '덤벨', name: '덤벨 컬', equip: '덤벨', reps: 10 },
      { label: '케이블', name: '케이블 컬', equip: '케이블', reps: 12 }
    ]},
    { name: '해머 컬', part: '팔', equip: '덤벨', sets: 3, weight: 0, reps: 12 },
    { name: '프리처 컬', part: '팔', equip: '바벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '바벨', name: '프리처 컬', equip: '바벨', reps: 10 },
      { label: '머신', name: '프리처 컬 머신', equip: '머신', reps: 12 }
    ]},
    { name: '푸시다운', part: '팔', equip: '케이블', sets: 3, weight: 0, reps: 12 },
    { name: '스컬 크러셔', part: '팔', equip: '바벨', sets: 3, weight: 0, reps: 10, variants: [
      { label: '바벨', name: '스컬 크러셔', equip: '바벨', reps: 10 },
      { label: '덤벨', name: '덤벨 오버헤드 익스텐션', equip: '덤벨', reps: 12 }
    ]},
    { name: '삼두 딥스', part: '팔', equip: '맨몸', sets: 3, weight: 0, reps: 10 },

    // 코어
    { name: '크런치', part: '코어', equip: '맨몸', sets: 3, weight: 0, reps: 15, variants: [
      { label: '맨몸', name: '크런치', equip: '맨몸', reps: 15 },
      { label: '케이블', name: '케이블 크런치', equip: '케이블', reps: 15 },
      { label: '머신', name: '앱 크런치 머신', equip: '머신', reps: 15 }
    ]},
    { name: '플랭크', part: '코어', equip: '맨몸', sets: 3, weight: 0, reps: 1 },
    { name: '행잉 레그 레이즈', part: '코어', equip: '맨몸', sets: 3, weight: 0, reps: 12 },
    { name: '러시안 트위스트', part: '코어', equip: '맨몸', sets: 3, weight: 0, reps: 20 },
    { name: '레그 레이즈', part: '코어', equip: '맨몸', sets: 3, weight: 0, reps: 15 }
  ];

  // 기본 목록을 묶음 대표 카탈로그로 교체
  QUICK_EXERCISES.length = 0;
  CURATED.forEach(item => QUICK_EXERCISES.push(item));

  // 영어로 3글자 이상 검색하면 공개 도메인 DB(free-exercise-db)도 검색
  const PART = { chest: '가슴', lats: '등', 'middle back': '등', 'lower back': '등', traps: '등', quadriceps: '하체', hamstrings: '하체', glutes: '하체', calves: '하체', adductors: '하체', abductors: '하체', shoulders: '어깨', biceps: '팔', triceps: '팔', forearms: '팔', abdominals: '코어' };
  const EQUIP = { barbell: '바벨', 'e-z curl bar': '바벨', dumbbell: '덤벨', kettlebells: '덤벨', cable: '케이블', machine: '머신', 'body only': '맨몸' };
  const add = item => { if (!QUICK_EXERCISES.some(q => q.name === item.name)) QUICK_EXERCISES.push(item); };
  const make = (name, part, equip) => ({ name, part, equip, sets: 3, weight: 0, reps: part === '코어' ? 15 : 10 });
  let db;
  document.getElementById('add-search-input').addEventListener('input', async e => {
    const q = e.target.value.trim().toLowerCase();
    if (!/^[a-z][a-z \-]{2,}$/.test(q)) return;
    db = db || fetch('https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json')
      .then(r => { if (!r.ok) throw new Error(); return r.json(); });
    let list;
    try { list = await db; } catch (err) { db = null; return; }
    if (e.target.value.trim().toLowerCase() !== q) return;
    list.filter(x => x.name.toLowerCase().includes(q)).slice(0, 20)
      .forEach(x => add(make(x.name, PART[(x.primaryMuscles || [])[0]] || '전신', EQUIP[x.equipment] || '맨몸')));
    renderAddCatalog();
  });
})();
