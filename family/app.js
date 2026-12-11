/* ==========================================================================
   우리 집 · 가족 대시보드 — 레트로 게임 + 화이트 카드
   - 화면 6개: 대시보드 · 아이별 · 스티커 · 할 일 · 정리 · 여행
   - 저장: localStorage 항목별 키(jf_...), 하루 경계는 새벽 4시
   ========================================================================== */
(function () {
  'use strict';

  window.__jfErr = [];
  window.addEventListener('error', function (e) {
    try { window.__jfErr.push(String((e && e.message) || e)); } catch (x) {}
  });

  /* 아주 밤에 낮 화면을 확인해 볼 때만 쓰는 미리보기 주소 (…?preview=day) */
  var PREVIEW_DAY = /(^|[?&])preview=day(&|$)/.test(location.search);

  /* ---------------------------------------------------------------- utils */
  function $(id) { return document.getElementById(id); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) {
    var p = String(s || '').split('-');
    return new Date(+p[0] || 1970, (+p[1] || 1) - 1, +p[2] || 1);
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dayKey() { return ymd(new Date(Date.now() - 4 * 3600 * 1000)); }
  function diffDays(from, to) { return Math.round((startOfDay(to) - startOfDay(from)) / 86400000); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function labelDate(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function labelMD(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '.' + pad2(d.getDate()); }

  /* ---------------------------------------------------------------- storage */
  var K = {
    events: 'jf_events',
    todos: 'jf_todos',
    stickers: 'jf_stickers',
    birth: 'jf_birthdays',
    pack: 'jf_pack',
    note: 'jf_note',
    ui: 'jf_ui',
    timer: 'jf_timer',
    cleanDay: 'jf_clean_day',
    school: 'jf_school',
    adult: 'jf_adult',
    weather: 'jf_weather',
    ysRoutine: 'jf_ys_routine'
  };
  function load(k, fb) {
    try { var r = localStorage.getItem(k); return r == null ? fb : JSON.parse(r); }
    catch (e) { return fb; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------------------------------------------------------------- data */
  var WHO = ['엄마', '아빠', '윤서', '윤슬', '공통', '장보기'];
  var KIDS = [
    { key: 'yoonseo', name: '윤서', emoji: '👧', cls: 'k1', year: 2020 },
    { key: 'yunseul', name: '윤슬', emoji: '👶', cls: 'k2', year: 2025 }
  ];
  var LEVEL_STEP = 10;

  var SEED_EVENTS = [
    { id: 'ev1', date: '2026-12-15', endDate: '', time: '', title: '윤서 천사들의합창제', who: '윤서' },
    { id: 'ev2', date: '2026-12-16', endDate: '', time: '', title: '윤서 영화 《헥스》', who: '윤서' },
    { id: 'ev3', date: '2026-12-17', endDate: '', time: '10:00', title: '윤슬 소아과 접종', who: '윤슬' },
    { id: 'ev4', date: '2026-12-23', endDate: '', time: '14:00', title: '윤서 초1 예비소집일', who: '윤서' },
    { id: 'ev5', date: '2026-12-28', endDate: '2026-12-29', time: '', title: '가평 가족여행', who: '가족' },
    { id: 'ev6', date: '2027-02-24', endDate: '', time: '', title: '다낭 가족여행', who: '가족' }
  ];
  var SEED_TODOS = [
    { who: '엄마', text: '분리수거 내놓기' },
    { who: '아빠', text: '우유·사과 사 오기' },
    { who: '윤서', text: '기탄 한 장 풀기' },
    { who: '윤슬', text: '기저귀 갈아 주기' },
    { who: '공통', text: '세탁기 돌리기' },
    { who: '공통', text: '식물 물 주기' }
  ];
  var SEED_PACK = [
    { cat: '필수', label: '비상약' },
    { cat: '필수', label: '여권·신분증' },
    { cat: '아이', label: '여벌 옷' },
    { cat: '아이', label: '물티슈' },
    { cat: '아이', label: '아이 간식' },
    { cat: '바다', label: '수영복' },
    { cat: '기타', label: '충전기' },
    { cat: '기타', label: '선크림' }
  ];
  var MISSIONS = [
    { id: 'wash', emoji: '🪥', label: '세수·양치' },
    { id: 'cloth', emoji: '👕', label: '옷 입기' },
    { id: 'eat', emoji: '🥣', label: '아침 먹기' },
    { id: 'bag', emoji: '🎒', label: '가방 챙기기' }
  ];
  var TRIPS = [
    { cls: '', name: '가평 가족여행', start: '2026-12-28', end: '2026-12-29', tags: ['🚗 차로 이동', '👧👶 아이 둘', '🌲 숲 산책'] },
    { cls: 't2', name: '다낭 가족여행', start: '2027-02-24', end: '', tags: ['✈️ 비행기', '👨‍👩‍👧‍👦 대가족', '🏖️ 수영복'] }
  ];
  var TIPS = [
    '정리는 시작이 반이에요. 바닥에 있는 것부터 주워 볼까요?',
    '한 번에 한 종류만! 블록은 블록끼리 모아요.',
    '내 물건은 내가 제자리에. 인형은 침대 친구 집으로!',
    '바구니 하나를 들고 한 바퀴 돌면 금방 끝나요.',
    '책은 책장에, 색연필은 통에 쏙. 모양 맞추기 놀이예요.',
    '정리하다가 나온 휴지는 버리고, 옷은 세탁 바구니로!',
    '엄마 아빠도 같이 해요. 노래 한 곡 틀고 같이 움직여요.',
    '서랍은 열면 닫기! 마지막 한 번만 확인해요.',
    '정리 끝나면 5분 자유시간! 먼저 끝내고 놀아요.',
    '큰 것부터 치우면 빨라요. 이불 → 쿠션 → 장난감 순서!',
    '바닥에 떨어진 작은 것은 주인을 찾아 줘요.',
    '오늘은 어제보다 하나만 더 치워 보자. 그거면 충분해요!'
  ];

  /* ---------------------------------------------------------------- seed */
  function seedData() {
    var ev = load(K.events, null);
    if (!Array.isArray(ev)) {
      ev = SEED_EVENTS.map(function (e) { return Object.assign({}, e); });
      save(K.events, ev);
    }

    var td = load(K.todos, null);
    if (!Array.isArray(td)) {
      td = SEED_TODOS.map(function (t) { return { id: uid('td'), who: t.who, text: t.text, done: false, doneDay: '' }; });
      save(K.todos, td);
    }

    var st = load(K.stickers, null);
    if (!st || typeof st !== 'object' || !st.yoonseo || !st.yunseul) {
      var oldCount = load('fam.v1.stickers', 0);
      var n = (typeof oldCount === 'number' && oldCount > 0) ? Math.floor(oldCount) : 0;
      st = { yoonseo: { total: n, history: [] }, yunseul: { total: 0, history: [] } };
      save(K.stickers, st);
    }

    var bd = load(K.birth, null);
    if (!bd || typeof bd !== 'object') {
      bd = { yoonseo: { year: 2020, md: '' }, yunseul: { year: 2025, md: '08-29' } };
      save(K.birth, bd);
    }

    var pk = load(K.pack, null);
    if (!Array.isArray(pk)) {
      pk = SEED_PACK.map(function (p) { return { id: uid('pk'), cat: p.cat, label: p.label, done: false }; });
      save(K.pack, pk);
    }

    var ui = load(K.ui, null);
    if (!ui || typeof ui !== 'object') { ui = { sound: true, kind: false, schoolMute: false }; save(K.ui, ui); }

    var school = load(K.school, null);
    if (!school || typeof school !== 'object' || !Array.isArray(school.done)) { school = { day: dayKey(), done: [] }; save(K.school, school); }

    var clean = load(K.cleanDay, null);
    if (!clean || typeof clean !== 'object') { clean = { day: '', who: '' }; save(K.cleanDay, clean); }

    var timer = load(K.timer, null);
    if (!timer || typeof timer !== 'object') { timer = { end: 0, dur: 0 }; save(K.timer, timer); }

    var adult = load(K.adult, null);
    if (!adult || typeof adult !== 'object') { adult = { until: 0 }; save(K.adult, adult); }

    var yr = load(K.ysRoutine, null);
    if (!yr || typeof yr !== 'object' || !Array.isArray(yr.done)) {
      yr = { day: dayKey(), done: [], rewarded: false, supplies: [] };
      save(K.ysRoutine, yr);
    }
  }

  var S = {
    events: [],
    todos: [],
    stickers: null,
    birth: null,
    pack: [],
    note: '',
    ui: { sound: true, kind: false, schoolMute: false },
    timer: { end: 0, dur: 0 },
    cleanDay: { day: '', who: '' },
    school: { day: '', done: [] },
    adult: { until: 0 },
    ysRoutine: { day: '', done: [], rewarded: false, supplies: [] },
    day: '',
    tab: 'home',
    picked: '',
    cal: { y: 2026, m: 11 },
    todoFilter: '전체',
    tipIndex: 0,
    peekUntil: 0,
    nightForce: false,
    schoolTest: false,
    musicOn: false
  };

  function loadState() {
    seedData();
    S.events = load(K.events, []).filter(function (e) { return e && e.date && e.title; });
    S.todos = load(K.todos, []).filter(function (t) { return t && t.text; });
    S.stickers = load(K.stickers, { yoonseo: { total: 0, history: [] }, yunseul: { total: 0, history: [] } });
    S.birth = load(K.birth, { yoonseo: { year: 2020, md: '' }, yunseul: { year: 2025, md: '08-29' } });
    S.pack = load(K.pack, []);
    S.note = load(K.note, '');
    S.ui = load(K.ui, { sound: true, kind: false, schoolMute: false });
    S.timer = load(K.timer, { end: 0, dur: 0 });
    S.cleanDay = load(K.cleanDay, { day: '', who: '' });
    S.school = load(K.school, { day: dayKey(), done: [] });
    S.adult = load(K.adult, { until: 0 });
    S.ysRoutine = load(K.ysRoutine, { day: dayKey(), done: [], rewarded: false, supplies: [] });
    if (!Array.isArray(S.ysRoutine.supplies)) S.ysRoutine.supplies = [];
    S.day = dayKey();
    var now = new Date();
    S.picked = ymd(now);
    S.cal = { y: now.getFullYear(), m: now.getMonth() };
    dailyReset(true);
  }

  /* ---------------------------------------------------------------- sound */
  var AC = null;
  function ac() {
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AC = new C();
      }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function tone(freq, startIn, dur, type, vol) {
    var a = ac(); if (!a) return;
    try {
      var t0 = a.currentTime + (startIn || 0);
      var o = a.createOscillator();
      var g = a.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function sfx(name) {
    if (!S.ui.sound) return;
    if (name === 'star') { tone(1046, 0, 0.09, 'square', 0.05); tone(1318, 0.07, 0.1, 'square', 0.045); }
    else if (name === 'level') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i * 0.09, 0.16, 'square', 0.05); }); }
    else if (name === 'chime') { [784, 988, 1174, 1568].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.06); }); }
    else if (name === 'tap') { tone(660, 0, 0.05, 'square', 0.03); }
  }

  var voiceKR = null;
  function pickVoice() {
    if (voiceKR) return voiceKR;
    try {
      var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      for (var i = 0; i < vs.length; i++) {
        if ((vs[i].lang || '').toLowerCase().indexOf('ko') === 0) { voiceKR = vs[i]; break; }
      }
    } catch (e) {}
    return voiceKR;
  }
  function speak(text) {
    if (!S.ui.sound || S.ui.schoolMute) return;
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.95;
      u.pitch = 1.15;
      var v = pickVoice();
      if (v) u.voice = v;
      setTimeout(function () { try { speechSynthesis.speak(u); } catch (e) {} }, 110);
    } catch (e) {}
  }
  function praise() {
    var lines = [
      '우와, 정말 잘했어! 같이 하니까 금방이지?',
      '멋지다! 오늘도 스스로 잘 챙겼어.',
      '최고야! 출발 준비 완료!',
      '잘했어, 엄마 아빠가 많이 칭찬해.'
    ];
    speak(lines[Math.floor(Math.random() * lines.length)]);
  }

  /* ---------------------------------------------------------------- clock */
  var PXD = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100']
  };
  var pxCells = [];
  var pxVals = ['', '', '', '', '', ''];
  function buildClock() {
    var host = $('pxClock');
    host.innerHTML = '';
    pxCells = [];
    var groups = [{ n: 2, cls: '' }, { n: 2, cls: '' }, { n: 2, cls: 'sec' }];
    groups.forEach(function (g, gi) {
      if (gi > 0) {
        var col = document.createElement('span');
        col.className = 'pxColon';
        col.innerHTML = '<i></i><i></i>';
        host.appendChild(col);
      }
      var wrap = document.createElement('div');
      wrap.className = 'pxGroup ' + g.cls;
      for (var k = 0; k < g.n; k++) {
        var d = document.createElement('div');
        d.className = 'pxDigit';
        var cells = [];
        for (var c = 0; c < 35; c++) { var cell = document.createElement('i'); d.appendChild(cell); cells.push(cell); }
        wrap.appendChild(d);
        pxCells.push(cells);
      }
      host.appendChild(wrap);
    });
  }
  function drawClock() {
    var n = new Date();
    var str = pad2(n.getHours()) + pad2(n.getMinutes()) + pad2(n.getSeconds());
    for (var i = 0; i < 6; i++) {
      var ch = str.charAt(i);
      if (pxVals[i] === ch) continue;
      pxVals[i] = ch;
      var pat = PXD[ch] || PXD['0'];
      var cells = pxCells[i];
      if (!cells) continue;
      for (var r = 0; r < 7; r++) {
        for (var c = 0; c < 5; c++) {
          cells[r * 5 + c].classList.toggle('on', pat[r].charAt(c) === '1');
        }
      }
    }
    var d = new Date();
    $('dateChip').textContent = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DOW[d.getDay()] + '요일';
    $('nightClock').textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    $('slClock').textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /* ---------------------------------------------------------------- weather */
  var WMO = {
    0: ['☀️', '맑음'], 1: ['🌤️', '대체로 맑음'], 2: ['⛅', '구름 조금'], 3: ['☁️', '흐림'],
    45: ['🌫️', '안개'], 48: ['🌫️', '짙은 안개'],
    51: ['🌦️', '약한 이슬비'], 53: ['🌦️', '이슬비'], 55: ['🌧️', '진한 이슬비'],
    56: ['🌧️', '어는 이슬비'], 57: ['🌧️', '어는 이슬비'],
    61: ['🌧️', '약한 비'], 63: ['🌧️', '비'], 65: ['🌧️', '강한 비'],
    66: ['🌧️', '어는 비'], 67: ['🌧️', '어는 비'],
    71: ['🌨️', '약한 눈'], 73: ['🌨️', '눈'], 75: ['❄️', '많은 눈'], 77: ['❄️', '눈 알갱이'],
    80: ['🌦️', '약한 소나기'], 81: ['🌧️', '소나기'], 82: ['⛈️', '강한 소나기'],
    85: ['🌨️', '눈 소나기'], 86: ['❄️', '많은 눈 소나기'],
    95: ['⛈️', '천둥번개'], 96: ['⛈️', '천둥번개·우박'], 99: ['⛈️', '강한 천둥번개']
  };
  function wxInfo(code) {
    if (WMO[code]) return WMO[code];
    if (code >= 95) return ['⛈️', '천둥번개'];
    if (code >= 80) return ['🌧️', '소나기'];
    if (code >= 71) return ['❄️', '눈'];
    if (code >= 61) return ['🌧️', '비'];
    if (code >= 51) return ['🌦️', '이슬비'];
    if (code >= 45) return ['🌫️', '안개'];
    if (code >= 1) return ['🌤️', '구름'];
    return ['☀️', '맑음'];
  }
  function pmGrade(kind, v) {
    if (typeof v !== 'number' || isNaN(v)) return null;
    if (kind === 'pm10') {
      if (v <= 30) return { g: '좋음', c: 'good' };
      if (v <= 80) return { g: '보통', c: 'normal' };
      if (v <= 150) return { g: '나쁨', c: 'bad' };
      return { g: '매우나쁨', c: 'worst' };
    }
    if (v <= 15) return { g: '좋음', c: 'good' };
    if (v <= 35) return { g: '보통', c: 'normal' };
    if (v <= 75) return { g: '나쁨', c: 'bad' };
    return { g: '매우나쁨', c: 'worst' };
  }
  function setBadge(el, label, kind, v) {
    var gr = pmGrade(kind, v);
    el.className = 'airBadge ' + (gr ? gr.c : 'normal');
    el.innerHTML = label + ' <b>' + (gr ? gr.g : '–') + '</b> ' + (typeof v === 'number' ? Math.round(v) : '–');
  }
  function outingTip(w) {
    var pm = Math.max(
      (pmGrade('pm10', w.pm10) ? ['좋음', '보통', '나쁨', '매우나쁨'].indexOf(pmGrade('pm10', w.pm10).g) : -1),
      (pmGrade('pm25', w.pm25) ? ['좋음', '보통', '나쁨', '매우나쁨'].indexOf(pmGrade('pm25', w.pm25).g) : -1)
    );
    if (pm >= 2) return '😷 공기가 ' + (pm === 3 ? '매우 나빠요' : '나빠요') + '. 마스크 챙기고 실외는 짧게!';
    var c = w.code;
    if (c >= 95) return '⛈️ 천둥번개 소식! 실내에서 놀고 우산은 꼭 챙겨요.';
    if (c >= 71 && c <= 86) return '❄️ 눈이 와요. 미끄러지지 않게 따뜻하게 입고 나가요.';
    if (c >= 51 && c <= 67 || c >= 80 && c <= 82) return '☔ 비 소식이 있어요. 우산과 여분 양말을 챙겨요.';
    if (c >= 45) return '🌫️ 안개가 짙어요. 차 조심, 아이 손 꼭 잡아요.';
    if (typeof w.t === 'number' && w.t <= 0) return '🧣 영하예요. 목도리·장갑 꼭 챙겨요!';
    if (typeof w.t === 'number' && w.t <= 8) return '🧥 쌀쌀해요. 겉옷 한 겹 더 입혀요.';
    if (typeof w.t === 'number' && w.t >= 30) return '💧 더워요. 물 자주 마시고 한낮 외출은 피해요.';
    if (c <= 1) return '🌞 맑고 공기도 괜찮아요. 산책하기 딱 좋아요!';
    return '🙂 무난한 날씨예요. 가벼운 겉옷이면 충분해요.';
  }
  function renderWeather(w, stale) {
    if (!w) return;
    var info = wxInfo(w.code);
    $('wxIcon').textContent = info[0];
    $('wxTemp').textContent = (typeof w.t === 'number') ? w.t : '–';
    $('wxDesc').textContent = info[1] + (stale ? ' · 이전 값' : '');
    $('wxAt').textContent = w.at ? (pad2(new Date(w.at).getHours()) + ':' + pad2(new Date(w.at).getMinutes()) + ' 기준') : '';

    setBadge($('pm10Badge'), '미세먼지', 'pm10', w.pm10);
    setBadge($('pm25Badge'), '초미세먼지', 'pm25', w.pm25);

    var hours = w.hours || [];
    $('wxHours').innerHTML = hours.map(function (h) {
      var ic = wxInfo(h.code)[0];
      var pop = (typeof h.pop === 'number' && h.pop > 0) ? '<em>' + h.pop + '%</em>' : '';
      return '<div class="wxHour"><b>' + pad2(h.h) + '시</b><i>' + ic + '</i><span>' + h.t + '°' + pop + '</span></div>';
    }).join('') || '<div class="wxHour" style="grid-column:1/-1"><b>예보</b><span>불러오는 중</span></div>';

    $('wxTip').textContent = outingTip(w);
    save(K.weather, w);
  }
  var wxBusy = false;
  function fetchWeather() {
    if (wxBusy) return;
    wxBusy = true;
    var lat = 37.386, lon = 126.979;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code,precipitation_probability' +
      '&timezone=Asia%2FSeoul&forecast_days=2';
    var air = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat + '&longitude=' + lon +
      '&current=pm10,pm2_5&timezone=Asia%2FSeoul';

    function get(u) {
      var ctrl = null, to = null;
      try {
        if (window.AbortController) { ctrl = new AbortController(); to = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 9000); }
      } catch (e) {}
      return fetch(u, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { if (to) clearTimeout(to); return j; }, function (e) { if (to) clearTimeout(to); throw e; });
    }

    Promise.all([get(url), get(air).catch(function () { return null; })]).then(function (res) {
      var f = res[0], a = res[1];
      var c = f.current || {};
      var h = f.hourly || {};
      if (typeof c.temperature_2m !== 'number') throw new Error('no data');
      var now = new Date();
      var today = ymd(now);
      var hours = [];
      [8, 12, 16, 20].forEach(function (hh) {
        var want = today + 'T' + pad2(hh) + ':00';
        var idx = (h.time || []).indexOf(want);
        if (idx < 0) return;
        var t = h.temperature_2m ? Math.round(h.temperature_2m[idx]) : null;
        if (t === null) return;
        hours.push({ h: hh, t: t, code: (h.weather_code ? h.weather_code[idx] : 0) | 0, pop: h.precipitation_probability ? Math.round(h.precipitation_probability[idx] || 0) : 0 });
      });
      var w = {
        t: Math.round(c.temperature_2m),
        code: c.weather_code | 0,
        pm10: a && a.current ? a.current.pm10 : null,
        pm25: a && a.current ? a.current.pm2_5 : null,
        hours: hours,
        at: Date.now()
      };
      renderWeather(w, false);
    }).catch(function () {
      var cached = load(K.weather, null);
      if (cached) renderWeather(cached, true);
      else {
        $('wxDesc').textContent = '날씨를 불러오지 못했어요';
        $('wxAt').textContent = '잠시 뒤 다시 시도할게요';
      }
    }).then(function () { wxBusy = false; });
  }

  /* ---------------------------------------------------------------- events */
  function eventEnd(e) { return (e.endDate && e.endDate > e.date) ? e.endDate : e.date; }
  function eventsOn(ds) {
    return S.events.filter(function (e) { return e.date <= ds && eventEnd(e) >= ds; })
      .sort(function (a, b) { return (a.time || '99:99').localeCompare(b.time || '99:99') || a.title.localeCompare(b.title); });
  }
  function sortEvents(list) {
    return list.slice().sort(function (a, b) { return (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')); });
  }
  function renderCalendar() {
    var y = S.cal.y, m = S.cal.m;
    $('calTitle').textContent = y + '년 ' + (m + 1) + '월';
    var dows = $('calDows');
    if (!dows.childNodes.length) {
      dows.innerHTML = DOW.map(function (d) { return '<span>' + d + '</span>'; }).join('');
    }
    var grid = $('calGrid');
    grid.innerHTML = '';
    var firstDow = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var today = ymd(new Date());
    for (var i = 0; i < firstDow; i++) {
      var blank = document.createElement('div');
      blank.className = 'calBlank';
      grid.appendChild(blank);
    }
    for (var d = 1; d <= days; d++) {
      var ds = y + '-' + pad2(m + 1) + '-' + pad2(d);
      var dow = new Date(y, m, d).getDay();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calCell' + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
      if (ds === today) btn.classList.add('today');
      if (ds === S.picked) btn.classList.add('picked');
      btn.setAttribute('data-act', 'pickDay');
      btn.setAttribute('data-date', ds);
      btn.setAttribute('aria-label', (m + 1) + '월 ' + d + '일 일정 보기');
      var evs = eventsOn(ds);
      var whos = [];
      evs.forEach(function (e) { if (whos.indexOf(e.who) < 0) whos.push(e.who); });
      var dots = whos.slice(0, 4).map(function (w) { return '<span class="dot ' + esc(w) + '"></span>'; }).join('');
      btn.innerHTML = '<span class="num">' + d + '</span><span class="calDots">' + dots + '</span>';
      grid.appendChild(btn);
    }
    $('calLegend').innerHTML = ['윤서', '윤슬', '엄마', '아빠', '가족'].map(function (w) {
      return '<span><i class="dot ' + w + '"></i>' + w + '</span>';
    }).join('');

    var list = eventsOn(S.picked);
    var isToday = S.picked === today;
    $('dayTitle').textContent = (isToday ? '오늘 · ' : '') + labelDate(S.picked);
    $('dayList').innerHTML = list.length ? list.map(function (e) {
      var t = e.time ? '<span class="t">' + e.time + '</span>' : '';
      var multi = (e.endDate && e.endDate > e.date) ? ' <span class="t">~' + labelMD(e.endDate) + '</span>' : '';
      return '<li><span class="dot ' + esc(e.who) + '"></span>' + t +
        '<span class="title">' + esc(e.title) + '</span>' + multi +
        '<span class="who">' + esc(e.who) + '</span>' +
        '<button type="button" class="del" data-act="delEvent" data-id="' + esc(e.id) + '" aria-label="일정 지우기">✕</button></li>';
    }).join('') : '<li class="empty">이 날은 일정이 없어요.</li>';
  }

  function renderSchedule() {
    var today = ymd(new Date());
    var tmr = ymd(new Date(Date.now() + 86400000));
    function row(e) {
      var multi = (e.endDate && e.endDate > e.date) ? '<span class="multi">여행</span>' : '';
      return '<li><span class="dot ' + esc(e.who) + '"></span>' +
        (e.time ? '<span class="time">' + e.time + '</span>' : '') +
        '<span class="title">' + esc(e.title) + '</span>' + multi + '</li>';
    }
    var a = eventsOn(today), b = eventsOn(tmr);
    $('todayList').innerHTML = a.length ? a.map(row).join('') : '<li class="empty">오늘은 일정이 없어요. 여유로운 하루!</li>';
    $('tmrList').innerHTML = b.length ? b.map(row).join('') : '<li class="empty">내일은 일정이 없어요.</li>';
  }

  /* ---------------------------------------------------------------- todos */
  function renderTodoChips() {
    var host = $('todoChips');
    var list = ['전체'].concat(WHO);
    host.innerHTML = list.map(function (w) {
      return '<button type="button" class="whoChip' + (S.todoFilter === w ? ' on' : '') + '" data-act="todoFilter" data-who="' + w + '">' + w + '</button>';
    }).join('');
  }
  function todoRow(t) {
    return '<li class="' + (t.done ? 'done' : '') + '">' +
      '<input type="checkbox" data-todo="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + ' aria-label="' + esc(t.text) + ' 완료">' +
      '<span class="txt">' + esc(t.text) + '</span>' +
      '<span class="whoTag ' + esc(t.who) + '">' + esc(t.who) + '</span>' +
      '<button type="button" class="del" data-act="delTodo" data-id="' + esc(t.id) + '" aria-label="지우기">✕</button></li>';
  }
  function renderTodos() {
    renderTodoChips();
    var list = S.todos.filter(function (t) { return S.todoFilter === '전체' || t.who === S.todoFilter; });
    list = list.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return WHO.indexOf(a.who) - WHO.indexOf(b.who);
    });
    $('todoList').innerHTML = list.length ? list.map(todoRow).join('') : '<li class="empty">할 일이 없어요. 하나 추가해 볼까요?</li>';
    var done = S.todos.filter(function (t) { return t.done; }).length;
    $('todoCount').textContent = done + ' / ' + S.todos.length;
    $('todoCount2').textContent = done + ' / ' + S.todos.length;
    renderTodoGroups();
  }
  function renderTodoGroups() {
    var host = $('todoGroups');
    if (!host) return;
    host.innerHTML = WHO.map(function (w) {
      var list = S.todos.filter(function (t) { return t.who === w; });
      if (!list.length) return '';
      var done = list.filter(function (t) { return t.done; }).length;
      return '<div class="todoGroup"><h3>' + w + ' <span class="cnt">' + done + '/' + list.length + '</span></h3><ul>' +
        list.map(function (t) {
          return '<li class="' + (t.done ? 'done' : '') + '">' +
            '<input type="checkbox" data-todo="' + esc(t.id) + '"' + (t.done ? ' checked' : '') + '>' +
            '<span class="txt">' + esc(t.text) + '</span>' +
            '<button type="button" class="del" data-act="delTodo" data-id="' + esc(t.id) + '">✕</button></li>';
        }).join('') + '</ul></div>';
    }).join('') || '<p class="empty">할 일이 없어요.</p>';
  }

  /* ---------------------------------------------------------------- levels */
  function levelOf(total) { return Math.floor(Math.max(0, total) / LEVEL_STEP) + 1; }
  function xpPct(total) { return (Math.max(0, total) % LEVEL_STEP) / LEVEL_STEP * 100; }
  /* ---------------------------------------------------------------- yoonseo routine */
  function ysItemsForToday() {
    var d = parseYmd(dayKey());
    var dow = d.getDay();
    var list = [];
    if (dow === 1 || dow === 2) {
      list.push({ id: 'gitan', emoji: '📚', label: '기탄 방문 학습', tag: '월·화', tagCls: 'gitan' });
    }
    list.push({ id: 'hangul', emoji: '✏️', label: '한글 공부하기', tag: '매일', tagCls: 'daily' });
    list.push({ id: 'math', emoji: '🔢', label: '수학 공부하기', tag: '매일', tagCls: 'daily' });
    list.push({ id: 'sink', emoji: '🥢', label: '수저통·물통 싱크대에 내놓기', tag: '하원 후', tagCls: 'home' });
    if (dow !== 0) {
      list.push({
        id: 'ebs',
        emoji: '📺',
        label: '덩이랑 쾡이랑 한국사 보기',
        sub: dow === 6 ? 'EBS 2TV 12:15 · 1TV 17:50 (토 종합)' : 'EBS 1TV 18:40 · 2TV 20:30',
        tag: '월~토',
        tagCls: 'tv'
      });
    }
    (S.ysRoutine.supplies || []).forEach(function (sp) {
      list.push({ id: sp.id, emoji: '🎒', label: sp.text, tag: '준비물', tagCls: 'supply', isSupply: true });
    });
    return list;
  }
  function ysIsDone(item) {
    if (item.isSupply) {
      var sp = (S.ysRoutine.supplies || []).filter(function (x) { return x.id === item.id; })[0];
      return !!(sp && sp.done);
    }
    return (S.ysRoutine.done || []).indexOf(item.id) !== -1;
  }
  function renderYoonseoRoutine() {
    var listEl = $('ysList');
    if (!listEl) return;
    var d = parseYmd(dayKey());
    var dow = d.getDay();
    var isGitanDay = (dow === 1 || dow === 2);
    $('ysChips').innerHTML =
      '<span class="rChip' + (isGitanDay ? ' on' : '') + '">📚 월·화 기탄' + (isGitanDay ? ' (오늘!)' : '') + '</span>' +
      '<span class="rChip on">✏️🔢 매일 한글·수학</span>' +
      '<span class="rChip">🥢 하원 후 수저통·물통</span>' +
      '<span class="rChip' + (dow !== 0 ? ' on' : '') + '">📺 월~토 덩이랑 쾡이랑</span>';

    var items = ysItemsForToday();
    var doneCnt = 0;
    listEl.innerHTML = items.map(function (it) {
      var ok = ysIsDone(it);
      if (ok) doneCnt++;
      return '<li class="routineItem' + (ok ? ' done' : '') + '">' +
        '<label>' +
        '<input type="checkbox" data-ysr="' + esc(it.id) + '"' + (ok ? ' checked' : '') + '>' +
        '<span class="rEmoji" aria-hidden="true">' + it.emoji + '</span>' +
        '<span class="rText">' + esc(it.label) + (it.sub ? '<span class="rSub">' + esc(it.sub) + '</span>' : '') + '</span>' +
        '<span class="rBadge ' + it.tagCls + '">' + esc(it.tag) + '</span>' +
        '</label>' +
        (it.isSupply ? '<button type="button" class="delBtn" data-act="delYsSupply" data-id="' + esc(it.id) + '" aria-label="지우기">×</button>' : '') +
        '</li>';
    }).join('');

    var total = items.length;
    $('ysCount').textContent = doneCnt + ' / ' + total;
    $('ysBar').style.width = (total ? (doneCnt / total * 100) : 0) + '%';

    var btn = $('ysRewardBtn');
    if (btn) {
      if (total > 0 && doneCnt === total && !S.ysRoutine.rewarded) {
        btn.hidden = false;
      } else {
        btn.hidden = true;
      }
    }
  }

  function kidData(key) {
    for (var i = 0; i < KIDS.length; i++) if (KIDS[i].key === key) return KIDS[i];
    return KIDS[0];
  }
  function nextBirthday(md) {
    if (!md) return null;
    var p = md.split('-');
    var m = +p[0], d = +p[1];
    if (!m || !d) return null;
    var today = startOfDay(new Date());
    var t = new Date(today.getFullYear(), m - 1, d);
    if (t < today) t = new Date(today.getFullYear() + 1, m - 1, d);
    return { days: diffDays(today, t), date: t };
  }
  function bdayChip(key) {
    var b = S.birth[key] || {};
    var nb = nextBirthday(b.md);
    if (!nb) return '<span class="kidBday">🎂 생일 넣기</span>';
    return '<span class="kidBday">🎂 ' + (nb.days === 0 ? '오늘!' : 'D-' + nb.days) + '</span>';
  }
  function renderLevels() {
    $('levelKids').innerHTML = KIDS.map(function (k) {
      var st = S.stickers[k.key] || { total: 0 };
      var lv = levelOf(st.total);
      return '<div class="kidCard ' + k.cls + '">' +
        '<div class="kidTop">' +
        '<div class="kidAvatar">' + k.emoji + '</div>' +
        '<div><div class="kidName">' + k.name + '</div><div class="kidLv">Lv.' + lv + '</div></div>' +
        '<button type="button" class="kidPlus" data-act="give" data-kid="' + k.key + '" data-delta="1" aria-label="' + k.name + ' 스티커 주기">+</button>' +
        '</div>' +
        '<div class="kidXp"><i style="width:' + xpPct(st.total).toFixed(0) + '%"></i></div>' +
        '<div class="kidMeta"><span>⭐ <b>' + st.total + '</b>장</span>' + bdayChip(k.key) + '</div>' +
        '</div>';
    }).join('');
  }
  function historyList(key) {
    var st = S.stickers[key] || { history: [] };
    var h = (st.history || []).slice(0, 5);
    if (!h.length) return '<ul class="historyList"><li>아직 레벨업 기록이 없어요.</li></ul>';
    return '<ul class="historyList">' + h.map(function (x) {
      return '<li>Lv.' + x.level + ' 달성 <span>' + (x.day ? x.day.slice(5).replace('-', '.') : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function renderKids() {
    $('kidsGrid').innerHTML = KIDS.map(function (k) {
      var st = S.stickers[k.key] || { total: 0 };
      var lv = levelOf(st.total);
      var remain = LEVEL_STEP - (st.total % LEVEL_STEP);
      var b = S.birth[k.key] || {};
      var nb = nextBirthday(b.md);
      var bText = b.md ? ((+b.md.split('-')[0]) + '월 ' + (+b.md.split('-')[1]) + '일' + (nb ? ' · D-' + nb.days : '')) : '생일을 넣어 주세요';
      return '<section class="card kidBig">' +
        '<div class="kidBigHead"><div class="kidBigAvatar">' + k.emoji + '</div>' +
        '<div><div class="kidBigName">' + k.name + '</div>' +
        '<div class="kidBigSub">Lv.' + lv + ' · 다음 레벨까지 ' + remain + '장</div></div></div>' +
        '<div class="kidBigStat">' +
        '<div class="statPill">누적 스티커<b>' + st.total + '장</b></div>' +
        '<div class="statPill">레벨<b>Lv.' + lv + '</b></div>' +
        '<div class="statPill">생일<b>' + esc(b.year) + '년생 · ' + esc(bText) + '</b></div>' +
        '</div>' +
        '<div class="kidBigBar"><div class="kidXp"><i style="width:' + xpPct(st.total).toFixed(0) + '%"></i></div></div>' +
        '<div class="kidBigActs">' +
        '<button type="button" class="btnSm solid" data-act="give" data-kid="' + k.key + '" data-delta="1">⭐ 스티커 한 장</button>' +
        '<button type="button" class="btnSm ghost" data-act="give" data-kid="' + k.key + '" data-delta="-1">한 장 회수</button>' +
        '</div>' +
        '<div class="historyTitle">레벨 성장 기록</div>' + historyList(k.key) +
        '</section>';
    }).join('');
    renderBdayRows();
    renderSchool();
  }
  function renderBdayRows() {
    var host = $('bdayRows');
    if (!host) return;
    host.innerHTML = KIDS.map(function (k) {
      var b = S.birth[k.key] || { year: k.year, md: '' };
      var mm = b.md ? String(+b.md.split('-')[0]) : '';
      var dd = b.md ? String(+b.md.split('-')[1]) : '';
      var nb = nextBirthday(b.md);
      return '<div class="bdayRow"><b>' + k.name + '</b> <span class="bdayNote">' + b.year + '년생</span>' +
        '<div class="bdayInputs">' +
        '<input type="number" min="1" max="12" placeholder="월" value="' + mm + '" data-bkid="' + k.key + '" data-part="m" aria-label="' + k.name + ' 생일 월">월' +
        '<input type="number" min="1" max="31" placeholder="일" value="' + dd + '" data-bkid="' + k.key + '" data-part="d" aria-label="' + k.name + ' 생일 일">일' +
        '</div>' +
        '<div class="bdayNote">' + (b.md ? '🎂 ' + (+b.md.split('-')[0]) + '월 ' + (+b.md.split('-')[1]) + '일' + (nb ? ' · D-' + nb.days : '') : '🎂 생일을 넣으면 D-day가 떠요') + '</div>' +
        '</div>';
    }).join('');
  }
  function giveSticker(key, delta) {
    var st = S.stickers[key];
    if (!st) return;
    var before = levelOf(st.total);
    st.total = Math.max(0, (st.total || 0) + delta);
    var after = levelOf(st.total);
    st.history = st.history || [];
    if (delta > 0 && after > before) {
      st.history.unshift({ day: dayKey(), level: after, total: st.total });
      st.history = st.history.slice(0, 12);
      showLevelUp(key, after);
      sfx('level');
    } else if (delta > 0) {
      sfx('star');
    }
    save(K.stickers, S.stickers);
    renderLevels();
    renderKids();
    renderStickers();
    renderCleanToday();
    if (delta > 0) toast(kidData(key).name + '에게 ⭐ 한 장!');
    else toast(kidData(key).name + ' 스티커 한 장을 회수했어요');
  }
  var levelTimer = null;
  function showLevelUp(key, lv) {
    $('lvSub').textContent = kidData(key).name + '가 Lv.' + lv + '이 되었어요!';
    $('levelOverlay').hidden = false;
    if (levelTimer) clearTimeout(levelTimer);
    levelTimer = setTimeout(function () { $('levelOverlay').hidden = true; }, 2600);
  }

  /* ---------------------------------------------------------------- dday */
  function renderDday() {
    var today = startOfDay(new Date());
    var items = [];
    S.events.forEach(function (e) {
      var end = parseYmd(eventEnd(e));
      if (end < today) return;
      var start = parseYmd(e.date);
      var from = start < today ? today : start;
      items.push({ sort: from, days: diffDays(today, from), title: e.title, who: e.who, kind: 'ev' });
    });
    KIDS.forEach(function (k) {
      var b = S.birth[k.key] || {};
      var nb = nextBirthday(b.md);
      if (nb) items.push({ sort: nb.date, days: nb.days, title: k.name + ' 생일', who: k.name, kind: 'bday' });
    });
    items.sort(function (a, b) { return a.sort - b.sort; });
    items = items.slice(0, 6);
    $('ddayList').innerHTML = items.length ? items.map(function (it) {
      var label = it.days === 0 ? 'D-DAY' : 'D-' + it.days;
      var cls = 'dday' + (it.kind === 'bday' ? ' bday' : (it.days <= 7 ? ' soon' : ''));
      return '<li><span class="dot ' + esc(it.who) + '"></span><span class="' + cls + '">' + label + '</span>' +
        '<span class="dtitle">' + esc(it.title) + '</span><span class="ddate">' + labelMD(ymd(it.sort)) + '</span></li>';
    }).join('') : '<li class="empty">다가오는 날이 없어요.</li>';
  }

  /* ---------------------------------------------------------------- pack */
  function packRow(p, withDel) {
    return '<li class="' + (p.done ? 'done' : '') + '"><label><input type="checkbox" data-pack="' + esc(p.id) + '"' + (p.done ? ' checked' : '') + '><span>' + esc(p.label) + '</span></label>' +
      (withDel ? '<button type="button" class="del" data-act="delPack" data-id="' + esc(p.id) + '" aria-label="지우기">✕</button>' : '') + '</li>';
  }
  function renderPack() {
    var done = S.pack.filter(function (p) { return p.done; }).length;
    var total = S.pack.length;
    $('packCount').textContent = '챙김 ' + done + ' / ' + total;
    $('packCount2').textContent = '챙김 ' + done + ' / ' + total;
    var pct = total ? (done / total * 100) : 0;
    $('packBar').style.width = pct + '%';
    $('packBar2').style.width = pct + '%';
    $('packMini').innerHTML = S.pack.slice(0, 5).map(function (p) { return packRow(p, false); }).join('') || '<li class="empty">준비물이 없어요.</li>';
    var cats = ['필수', '아이', '바다', '기타'];
    $('packGroups').innerHTML = cats.map(function (c) {
      var list = S.pack.filter(function (p) { return p.cat === c; });
      if (!list.length) return '';
      var d = list.filter(function (p) { return p.done; }).length;
      return '<div class="packGroup"><h3>' + c + ' <span style="color:#9AA5B5">' + d + '/' + list.length + '</span></h3><ul class="checkList">' +
        list.map(function (p) { return packRow(p, true); }).join('') + '</ul></div>';
    }).join('') || '<p class="empty">준비물을 추가해 보세요.</p>';
  }

  /* ---------------------------------------------------------------- trips */
  function tripDday(t) {
    var today = startOfDay(new Date());
    var s = parseYmd(t.start), e = t.end ? parseYmd(t.end) : s;
    if (e < today) return '다녀왔어요';
    if (s <= today && today <= e) return '여행 중!';
    return 'D-' + diffDays(today, s);
  }
  function renderTrips() {
    var done = S.pack.filter(function (p) { return p.done; }).length;
    $('tripCards').innerHTML = TRIPS.map(function (t) {
      var s = parseYmd(t.start);
      var dateText = s.getFullYear() + '.' + pad2(s.getMonth() + 1) + '.' + pad2(s.getDate());
      if (t.end) {
        var e = parseYmd(t.end);
        dateText += ' ~ ' + (e.getMonth() === s.getMonth() ? pad2(e.getDate()) : (pad2(e.getMonth() + 1) + '.' + pad2(e.getDate())));
        dateText += ' · ' + (diffDays(s, e) + 1) + '일';
      } else {
        dateText += ' 출발';
      }
      return '<section class="card tripCard ' + t.cls + '">' +
        '<div class="tripTop"><div><div class="tripName">' + esc(t.name) + '</div><div class="tripDate">' + dateText + '</div></div>' +
        '<div class="tripDday">' + tripDday(t) + '</div></div>' +
        '<div class="tripNotes">' + t.tags.map(function (x) { return '<span class="tripTag">' + esc(x) + '</span>'; }).join('') +
        '<span class="tripTag">🧳 준비물 ' + done + '/' + S.pack.length + '</span></div></section>';
    }).join('');
  }

  /* ---------------------------------------------------------------- stickers tab */
  function renderStickers() {
    $('stickerGrid').innerHTML = KIDS.map(function (k) {
      var st = S.stickers[k.key] || { total: 0 };
      var lv = levelOf(st.total);
      var cells = '';
      for (var i = 0; i < 32; i++) {
        cells += '<div class="stCell' + (i < st.total ? ' on' : '') + '">' + (i < st.total ? '⭐' : '') + '</div>';
      }
      var remain = LEVEL_STEP - (st.total % LEVEL_STEP);
      return '<section class="card stickerPanel">' +
        '<header class="cardHead"><h2><span>' + k.emoji + '</span> ' + k.name + ' 스티커판</h2><span class="countPill">Lv.' + lv + '</span></header>' +
        '<div class="stBoard">' + cells + '</div>' +
        '<div class="stBig"><b>' + st.total + '</b><span>장 모았어요 · 다음 레벨까지 ' + remain + '장</span></div>' +
        '<div class="stActs">' +
        '<button type="button" class="btnSm solid" data-act="give" data-kid="' + k.key + '" data-delta="1">+ 스티커</button>' +
        '<button type="button" class="btnSm ghost" data-act="give" data-kid="' + k.key + '" data-delta="-1">− 한 장</button>' +
        '</div>' +
        '<div class="historyTitle">레벨 성장 기록</div>' + historyList(k.key) +
        '</section>';
    }).join('');
    renderCleanToday();
  }
  function renderCleanToday() {
    var el = $('cleanTodayText');
    if (!el) return;
    if (S.cleanDay.day === dayKey()) {
      el.innerHTML = '오늘은 <b>' + esc(kidData(S.cleanDay.who).name) + '</b>에게 정리 스티커를 줬어요. ⭐ 내일 새벽 4시에 새로 시작해요.';
    } else {
      el.textContent = '아직 오늘 정리 스티커를 주지 않았어요. 정리 탭에서 타이머를 돌려 보세요!';
    }
  }

  /* ---------------------------------------------------------------- school */
  function schoolInfo() {
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    var weekday = now.getDay() >= 1 && now.getDay() <= 5;
    var inWin = weekday && mins >= 480 && mins < 530;
    var pct = inWin ? Math.min(1, Math.max(0, (mins - 480) / 50)) : 0;
    var left = inWin ? Math.max(0, (530 - mins) * 60) : 0;
    return { inWin: inWin, pct: pct, left: left };
  }
  function missionDone(id) { return S.school.done.indexOf(id) >= 0; }
  function doneCount() { return MISSIONS.filter(function (m) { return missionDone(m.id); }).length; }
  function renderSchool() {
    var list = $('schoolList');
    if (list) {
      list.innerHTML = MISSIONS.map(function (m) {
        return '<li class="' + (missionDone(m.id) ? 'done' : '') + '"><label><input type="checkbox" data-mission="' + m.id + '"' + (missionDone(m.id) ? ' checked' : '') + ' aria-label="' + m.label + '"><span class="mEmoji">' + m.emoji + '</span><span class="mLabel">' + m.label + '</span></label></li>';
      }).join('');
    }
    var info = schoolInfo();
    var hint = $('schoolHint');
    if (hint) {
      hint.textContent = info.inWin
        ? '지금 등원 준비 시간이에요! 화면을 덮고 미션을 하나씩 해 봐요.'
        : '지금은 등원 시간이 아니에요. 평일 08:00~08:50에 자동으로 열려요.';
    }
    var bar = $('schoolBar');
    if (bar) bar.style.width = (doneCount() / MISSIONS.length * 100) + '%';
    var mute = $('schoolMute');
    if (mute && mute.checked !== !!S.ui.schoolMute) mute.checked = !!S.ui.schoolMute;
    var kind = $('schoolKind');
    if (kind && kind.checked !== !!S.ui.kind) kind.checked = !!S.ui.kind;
    var slKind = $('slKind');
    if (slKind && slKind.checked !== !!S.ui.kind) slKind.checked = !!S.ui.kind;
  }
  function renderSchoolLock() {
    var info = schoolInfo();
    var done = doneCount();
    var all = done === MISSIONS.length;
    var pct = S.schoolTest ? (done / MISSIONS.length) : info.pct;
    $('slMissions').innerHTML = MISSIONS.map(function (m) {
      return '<li class="' + (missionDone(m.id) ? 'done' : '') + '"><label><input type="checkbox" data-mission="' + m.id + '"' + (missionDone(m.id) ? ' checked' : '') + ' aria-label="' + m.label + '"><span class="mEmoji">' + m.emoji + '</span><span class="mLabel">' + m.label + '</span></label></li>';
    }).join('');
    $('slTitle').textContent = all ? '다 했어! 출발하자!' : (S.ui.kind ? '천천히 해도 괜찮아' : '같이 하자!');
    $('slBar').style.width = (pct * 100).toFixed(1) + '%';
    $('slChick').style.left = (3 + pct * 92).toFixed(1) + '%';
    var leftSec = S.schoolTest ? (all ? 0 : 50 * 60) : info.left;
    $('slLeft').textContent = pad2(Math.floor(leftSec / 60)) + ':' + pad2(Math.floor(leftSec % 60));
    $('slClose').hidden = !S.schoolTest;
  }
  function openSchool(test) {
    S.schoolTest = !!test;
    $('schoolLock').hidden = false;
    document.body.classList.add('lock-on');
    renderSchoolLock();
  }
  function closeSchool() {
    $('schoolLock').hidden = true;
    S.schoolTest = false;
    document.body.classList.remove('lock-on');
  }
  function toggleMission(id, on) {
    var i = S.school.done.indexOf(id);
    if (on && i < 0) S.school.done.push(id);
    if (!on && i >= 0) S.school.done.splice(i, 1);
    save(K.school, S.school);
    renderSchool();
    if (! $('schoolLock').hidden) renderSchoolLock();
    if (on) {
      var m = MISSIONS.filter(function (x) { return x.id === id; })[0];
      if (m) speak(m.label + ' 끝!');
      if (doneCount() === MISSIONS.length) {
        sfx('chime');
        setTimeout(praise, 700);
      }
    }
  }

  /* ---------------------------------------------------------------- timer */
  function fmtClock(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function renderTimer() {
    var face = $('timerFace');
    if (!face) return;
    var now = Date.now();
    var running = S.timer.end > now;
    var left = running ? S.timer.end - now : 0;
    if (!running && !S.timer.end) left = 5 * 60000;
    face.textContent = fmtClock(left);
    var pct = 0;
    if (running && S.timer.dur) pct = Math.max(0, Math.min(100, (1 - left / S.timer.dur) * 100));
    else if (!running && S.timer.end) pct = 100;
    $('timerBar').style.width = pct + '%';
    var btns = document.querySelectorAll('.timeBtn[data-min]');
    for (var i = 0; i < btns.length; i++) {
      var m = +btns[i].getAttribute('data-min');
      btns[i].classList.toggle('on', running && Math.abs(S.timer.dur - m * 60000) < 1500);
    }
    var hint = $('cleanHint');
    if (hint) {
      if (running) hint.textContent = '정리 중! 끝나면 정리 끝 버튼으로 스티커를 받아요.';
      else if (S.timer.end) hint.textContent = '정리 시간이 끝났어요. 정리 끝을 눌러 스티커를 받아요!';
      else hint.textContent = '타이머를 골라 시작해 보세요. 새로고침해도 남은 시간은 그대로예요.';
    }
  }
  function startTimer(min) {
    S.timer = { end: Date.now() + min * 60000, dur: min * 60000 };
    save(K.timer, S.timer);
    renderTimer();
    sfx('tap');
    toast(min + '분 정리 시작!');
  }
  function stopTimer() {
    S.timer = { end: 0, dur: 0 };
    save(K.timer, S.timer);
    renderTimer();
    toast('타이머를 멈췄어요');
  }
  function awardClean() {
    if (S.cleanDay.day === dayKey()) { toast('오늘은 이미 스티커를 줬어요. 내일 다시!'); return; }
    var who = 'yoonseo';
    var r = document.querySelector('input[name="cleanWho"]:checked');
    if (r) who = r.value;
    S.cleanDay = { day: dayKey(), who: who };
    save(K.cleanDay, S.cleanDay);
    giveSticker(who, 1);
    sfx('chime');
    toast(kidData(who).name + '에게 정리 스티커! ⭐');
    renderCleanToday();
  }

  /* ---------------------------------------------------------------- tips */
  function renderTip() {
    var t = TIPS[S.tipIndex % TIPS.length];
    $('cleanTip').textContent = t;
    var dots = '';
    for (var i = 0; i < TIPS.length; i++) dots += '<i class="' + (i === S.tipIndex % TIPS.length ? 'on' : '') + '"></i>';
    $('tipDots').innerHTML = dots;
  }
  function nextTip() {
    S.tipIndex = (S.tipIndex + 1) % TIPS.length;
    renderTip();
  }

  /* ---------------------------------------------------------------- night */
  function isNightTime() {
    var h = new Date().getHours();
    return h >= 22 || h < 7;
  }
  function adultActive() { return S.adult.until > Date.now(); }
  function syncNight() {
    if (PREVIEW_DAY) { $('night').hidden = true; return; }
    var want = (isNightTime() || S.nightForce) && !adultActive();
    var el = $('night');
    if (want && el.hidden) {
      el.hidden = false;
      el.classList.remove('peek');
      S.peekUntil = 0;
    } else if (!want && !el.hidden) {
      el.hidden = true;
      el.classList.remove('peek');
      S.peekUntil = 0;
    }
    document.body.classList.toggle('night-on', !el.hidden);
    if (!el.hidden) {
      if (S.peekUntil && Date.now() > S.peekUntil) {
        S.peekUntil = 0;
        el.classList.remove('peek');
        $('nightHint').textContent = '화면을 누르면 잠깐 시계만 보여요';
      }
    }
  }
  function unlockAdult(minutes) {
    S.adult.until = Date.now() + minutes * 60000;
    save(K.adult, S.adult);
    S.nightForce = false;
    if (!PREVIEW_DAY) $('night').hidden = true;
    $('night').classList.remove('peek');
    if (! $('schoolLock').hidden) closeSchool();
    toast('어른 화면 ' + minutes + '분 열었어요');
    sfx('tap');
  }
  function toggleNightPreview() {
    if (! $('night').hidden) {
      S.nightForce = false;
      unlockAdult(10);
      return;
    }
    S.nightForce = true;
    $('night').hidden = false;
    $('night').classList.remove('peek');
    S.peekUntil = 0;
    toast('밤 화면 미리보기 · 화면을 누르면 시계가 보여요');
  }

  /* ---------------------------------------------------------------- music */
  var MELODY = [72, 76, 79, 76, 81, 79, 76, 74, 72, 76, 79, 84, 83, 79, 76, 74,
    69, 72, 76, 72, 77, 76, 74, 72, 74, 67, 71, 74, 79, 77, 76, 74];
  var BASS = [48, 45, 41, 43, 48, 45, 41, 43];
  var mus = { step: 0, next: 0, timer: null, master: null };
  function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function musicStart() {
    var a = ac();
    if (!a) { toast('이 브라우저에서는 소리를 낼 수 없어요'); return; }
    if (!mus.master) {
      mus.master = a.createGain();
      mus.master.gain.value = 0.9;
      mus.master.connect(a.destination);
    }
    mus.step = 0;
    mus.next = a.currentTime + 0.12;
    mus.master.gain.cancelScheduledValues(a.currentTime);
    mus.master.gain.setTargetAtTime(0.9, a.currentTime, 0.05);
    if (mus.timer) clearInterval(mus.timer);
    mus.timer = setInterval(function () {
      var t = ac().currentTime;
      while (mus.next < t + 0.6) {
        var i = mus.step % MELODY.length;
        var m = MELODY[i];
        if (m) noteAt(midiFreq(m), mus.next, 0.26, 'square', 0.05);
    if (i % 4 === 0) noteAt(midiFreq(BASS[Math.floor(i / 8) % BASS.length]), mus.next, 0.5, 'triangle', 0.06);
        mus.next += 0.3;
        mus.step++;
      }
    }, 120);
    S.musicOn = true;
    updateMusicBtn();
  }
  function noteAt(freq, when, dur, type, vol) {
    var a = ac(); if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g).connect(mus.master || a.destination);
      o.start(when);
      o.stop(when + dur + 0.03);
    } catch (e) {}
  }
  function musicStop() {
    if (mus.timer) { clearInterval(mus.timer); mus.timer = null; }
    if (mus.master && AC) {
      try {
        mus.master.gain.cancelScheduledValues(AC.currentTime);
        mus.master.gain.setTargetAtTime(0.0001, AC.currentTime, 0.08);
      } catch (e) {}
    }
    S.musicOn = false;
    updateMusicBtn();
  }
  function musicToggle() {
    if (S.musicOn) { musicStop(); toast('배경음악을 껐어요'); }
    else { musicStart(); toast('배경음악을 켰어요 🎵'); }
  }
  function updateMusicBtn() {
    var b = $('musicBtn');
    if (!b) return;
    b.classList.toggle('on', S.musicOn);
    b.setAttribute('aria-pressed', S.musicOn ? 'true' : 'false');
    b.innerHTML = S.musicOn ? '⏸ <span>음악 끄기</span>' : '🎵 <span>배경음악</span>';
  }

  /* ---------------------------------------------------------------- render all */
  function renderAll() {
    renderYoonseoRoutine();
    renderCalendar();
    renderSchedule();
    renderTodos();
    renderLevels();
    renderDday();
    renderPack();
    renderTrips();
    renderKids();
    renderStickers();
    renderTimer();
  }

  /* ---------------------------------------------------------------- actions */
  var act = {
    prevMonth: function () { S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } renderCalendar(); },
    nextMonth: function () { S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } renderCalendar(); },
    pickDay: function (el) { S.picked = el.getAttribute('data-date'); renderCalendar(); },
    toggleEvForm: function () {
      var f = $('evForm');
      f.hidden = !f.hidden;
      if (!f.hidden) setTimeout(function () { f.elements.title.focus(); }, 60);
    },
    closeEvForm: function () { var f = $('evForm'); f.hidden = true; f.reset(); },
    delEvent: function (el) {
      var id = el.getAttribute('data-id');
      S.events = S.events.filter(function (e) { return e.id !== id; });
      save(K.events, S.events);
      renderCalendar(); renderSchedule(); renderDday();
      toast('일정을 지웠어요');
    },
    todoFilter: function (el) { S.todoFilter = el.getAttribute('data-who'); renderTodos(); },
    delTodo: function (el) {
      var id = el.getAttribute('data-id');
      S.todos = S.todos.filter(function (t) { return t.id !== id; });
      save(K.todos, S.todos);
      renderTodos();
      toast('할 일을 지웠어요');
    },
    delPack: function (el) {
      var id = el.getAttribute('data-id');
      S.pack = S.pack.filter(function (p) { return p.id !== id; });
      save(K.pack, S.pack);
      renderPack(); renderTrips();
    },
    give: function (el) { giveSticker(el.getAttribute('data-kid'), +el.getAttribute('data-delta')); },
    timerStart: function (el) { startTimer(+el.getAttribute('data-min')); },
    timerStop: stopTimer,
    cleanDone: awardClean,
    schoolPreview: function () { openSchool(true); sfx('tap'); },
    schoolPraise: praise,
    closeLevel: function () { $('levelOverlay').hidden = true; },
    delYsSupply: function (el) {
      var id = el.getAttribute('data-id');
      S.ysRoutine.supplies = (S.ysRoutine.supplies || []).filter(function (x) { return x.id !== id; });
      save(K.ysRoutine, S.ysRoutine);
      renderYoonseoRoutine();
      toast('준비물을 지웠어요');
    },
    ysReward: function () {
      if (S.ysRoutine.rewarded) return;
      S.ysRoutine.rewarded = true;
      save(K.ysRoutine, S.ysRoutine);
      renderYoonseoRoutine();
      giveSticker('yoonseo', 1);
      speak('우와 윤서, 오늘 할 일 다 했구나! 스티커 한 장 줄게!');
    }
  };

  document.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-act],[data-tab]') : null;
    if (!t) return;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (t.hasAttribute('data-tab')) { showTab(t.getAttribute('data-tab')); return; }
    var name = t.getAttribute('data-act');
    if (act[name]) { try { act[name](t); } catch (err) { console.error(err); } }
  }, { passive: false });

  /* 키보드(Enter/Space)로도 같은 버튼이 눌리게 */
  document.addEventListener('click', function (e) {
    if (e.detail !== 0) return;
    var t = e.target && e.target.closest ? e.target.closest('[data-act],[data-tab]') : null;
    if (!t) return;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return;
    if (t.hasAttribute('data-tab')) { showTab(t.getAttribute('data-tab')); return; }
    var name = t.getAttribute('data-act');
    if (act[name]) { try { act[name](t); } catch (err) { console.error(err); } }
  });

  /* change events: 체크박스 · 생일 입력 */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.hasAttribute('data-ysr')) {
      var rid = t.getAttribute('data-ysr');
      var checked = !!t.checked;
      var sp = (S.ysRoutine.supplies || []).filter(function (x) { return x.id === rid; })[0];
      if (sp) {
        sp.done = checked;
      } else {
        var idx = S.ysRoutine.done.indexOf(rid);
        if (checked && idx === -1) S.ysRoutine.done.push(rid);
        if (!checked && idx !== -1) S.ysRoutine.done.splice(idx, 1);
      }
      save(K.ysRoutine, S.ysRoutine);
      renderYoonseoRoutine();
      if (checked) sfx('star');
      return;
    }
    if (t.hasAttribute('data-todo')) {
      var todo = S.todos.filter(function (x) { return x.id === t.getAttribute('data-todo'); })[0];
      if (todo) {
        todo.done = !!t.checked;
        todo.doneDay = todo.done ? dayKey() : '';
        save(K.todos, S.todos);
        renderTodos();
        if (todo.done) sfx('tap');
      }
      return;
    }
    if (t.hasAttribute('data-pack')) {
      var p = S.pack.filter(function (x) { return x.id === t.getAttribute('data-pack'); })[0];
      if (p) { p.done = !!t.checked; save(K.pack, S.pack); renderPack(); renderTrips(); if (p.done) sfx('tap'); }
      return;
    }
    if (t.hasAttribute('data-mission')) { toggleMission(t.getAttribute('data-mission'), !!t.checked); return; }
    if (t.id === 'schoolMute') { S.ui.schoolMute = !!t.checked; save(K.ui, S.ui); return; }
    if (t.id === 'schoolKind' || t.id === 'slKind') {
      S.ui.kind = !!t.checked; save(K.ui, S.ui);
      renderSchool();
      if (! $('schoolLock').hidden) renderSchoolLock();
      return;
    }
    if (t.hasAttribute('data-bkid')) {
      var key = t.getAttribute('data-bkid');
      var row = t.closest('.bdayRow');
      var mi = row.querySelector('[data-part="m"]');
      var di = row.querySelector('[data-part="d"]');
      var m = parseInt(mi.value, 10), d = parseInt(di.value, 10);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        if (!S.birth[key]) S.birth[key] = { year: kidData(key).year, md: '' };
        S.birth[key].md = pad2(m) + '-' + pad2(d);
        save(K.birth, S.birth);
        renderBdayRows(); renderLevels(); renderKids(); renderDday();
        toast(kidData(key).name + ' 생일을 저장했어요');
      }
      return;
    }
  });

  /* forms */
  function bindForms() {
    $('evForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements;
      var title = (f.title.value || '').trim();
      if (!title) return;
      var endDate = f.endDate.value || '';
      if (endDate && endDate < S.picked) endDate = '';
      S.events.push({ id: uid('ev'), date: S.picked, endDate: endDate, time: f.time.value || '', title: title, who: f.who.value || '가족' });
      save(K.events, S.events);
      this.reset();
      this.hidden = true;
      renderCalendar(); renderSchedule(); renderDday();
      toast('일정을 넣었어요');
      sfx('tap');
    });
    $('ysAddForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements;
      var text = (f.text.value || '').trim();
      if (!text) return;
      S.ysRoutine.supplies = S.ysRoutine.supplies || [];
      S.ysRoutine.supplies.push({ id: uid('ys'), text: text, done: false });
      save(K.ysRoutine, S.ysRoutine);
      f.text.value = '';
      renderYoonseoRoutine();
      toast('윤서 준비물을 넣었어요');
      sfx('tap');
    });
    $('todoQuick').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements;
      var text = (f.text.value || '').trim();
      if (!text) return;
      S.todos.push({ id: uid('td'), who: f.who.value, text: text, done: false, doneDay: '' });
      save(K.todos, S.todos);
      f.text.value = '';
      renderTodos();
      sfx('tap');
    });
    $('todoFull').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements;
      var text = (f.text.value || '').trim();
      if (!text) return;
      S.todos.push({ id: uid('td'), who: f.who.value, text: text, done: false, doneDay: '' });
      save(K.todos, S.todos);
      f.text.value = '';
      renderTodos();
      toast('할 일을 넣었어요');
      sfx('tap');
    });
    $('packAdd').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = this.elements;
      var label = (f.label.value || '').trim();
      if (!label) return;
      S.pack.push({ id: uid('pk'), cat: f.cat.value, label: label, done: false });
      save(K.pack, S.pack);
      f.label.value = '';
      renderPack(); renderTrips();
      sfx('tap');
    });
  }

  /* note */
  var noteTimer = null;
  function bindNote() {
    var inp = $('noteInput');
    inp.value = S.note || '';
    inp.addEventListener('input', function () {
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        S.note = inp.value;
        save(K.note, S.note);
        var tag = $('noteSaved');
        tag.hidden = false;
        setTimeout(function () { tag.hidden = true; }, 1600);
      }, 400);
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.blur(); });
  }

  /* hold buttons */
  function bindHold(el, ms, fn) {
    if (!el) return;
    var timer = null;
    function start(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('holding');
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        timer = null;
        el.classList.remove('holding');
        fn();
      }, ms);
    }
    function cancel() {
      if (timer) { clearTimeout(timer); timer = null; }
      el.classList.remove('holding');
    }
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', cancel);
    el.addEventListener('pointerleave', cancel);
    el.addEventListener('pointercancel', cancel);
  }

  /* tabs */
  function showTab(name) {
    S.tab = name;
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === name);
    var panes = document.querySelectorAll('.pane');
    for (var j = 0; j < panes.length; j++) panes[j].hidden = panes[j].getAttribute('data-pane') !== name;
    if (name === 'kids') { renderKids(); }
    if (name === 'stickers') { renderStickers(); }
    if (name === 'todos') { renderTodos(); }
    if (name === 'clean') { renderTimer(); renderTip(); }
    if (name === 'travel') { renderTrips(); renderPack(); }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    sfx('tap');
  }

  /* ---------------------------------------------------------------- daily cycle */
  function dailyReset(silent) {
    var k = dayKey();
    if (S.day === k && !silent) return;
    S.day = k;
    var changed = false;
    S.todos.forEach(function (t) {
      if (t.done && t.doneDay !== k) { t.done = false; t.doneDay = ''; changed = true; }
    });
    if (changed) save(K.todos, S.todos);
    if (S.school.day !== k) { S.school = { day: k, done: [] }; save(K.school, S.school); }
    if (S.ysRoutine.day !== k) {
      S.ysRoutine.day = k;
      S.ysRoutine.done = [];
      S.ysRoutine.rewarded = false;
      S.ysRoutine.supplies = (S.ysRoutine.supplies || []).filter(function (sp) { return !sp.done; });
      save(K.ysRoutine, S.ysRoutine);
      changed = true;
    }
    return changed;
  }

  /* ---------------------------------------------------------------- tick */
  var lastWeather = 0;
  function tick() {
    drawClock();

    if (dailyReset(false)) {
      renderYoonseoRoutine(); renderTodos(); renderSchool();
      if (! $('schoolLock').hidden) renderSchoolLock();
    }

    /* timer */
    var wasRunning = S.timer.end > 0;
    renderTimer();
    if (wasRunning && S.timer.end <= Date.now() && !S.timer.done) {
      S.timer.done = true; save(K.timer, S.timer);
      sfx('chime');
      toast('정리 시간 끝! 정리 끝을 눌러 스티커를 받아요');
    }

    /* night */
    syncNight();

    /* school window */
    if (!S.schoolTest) {
      var info = schoolInfo();
      var want = info.inWin && !adultActive();
      if (want && $('schoolLock').hidden) openSchool(false);
      else if (!want && ! $('schoolLock').hidden) closeSchool();
      if (! $('schoolLock').hidden) renderSchoolLock();
    }

    /* weather */
    if (Date.now() - lastWeather > 30 * 60000) {
      lastWeather = Date.now();
      fetchWeather();
    }
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    loadState();
    buildClock();
    drawClock();
    renderAll();
    renderTip();
    bindForms();
    bindNote();
    updateMusicBtn();
    pickVoice();
    if (window.speechSynthesis) {
      try { speechSynthesis.onvoiceschanged = function () { voiceKR = null; pickVoice(); }; } catch (e) {}
    }

    /* sound toggle */
    $('soundBtn').setAttribute('aria-pressed', S.ui.sound ? 'true' : 'false');
    $('soundBtn').textContent = S.ui.sound ? '🔊' : '🔇';
    $('soundBtn').addEventListener('pointerdown', function (e) {
      e.preventDefault();
      S.ui.sound = !S.ui.sound;
      save(K.ui, S.ui);
      this.setAttribute('aria-pressed', S.ui.sound ? 'true' : 'false');
      this.textContent = S.ui.sound ? '🔊' : '🔇';
      if (!S.ui.sound && S.musicOn) musicStop();
      toast(S.ui.sound ? '소리를 켰어요' : '소리를 껐어요');
    });

    $('nightBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); toggleNightPreview(); });
    $('musicBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); musicToggle(); });

    bindHold($('departBtn'), 3000, function () { unlockAdult(10); });
    bindHold($('adultBtn'), 3000, function () { unlockAdult(10); });

    $('night').addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('#adultBtn')) return;
      S.peekUntil = Date.now() + 30000;
      this.classList.add('peek');
      $('nightHint').textContent = '30초 동안 시계만 보여요';
    });

    $('slClose').addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      closeSchool();
      toast('등원 도우미 미리보기를 닫았어요');
    });

    if (PREVIEW_DAY) {
      var nb = $('nightBtn');
      nb.title = '밤 화면 미리보기 (지금은 낮 화면 미리보기 주소)';
    }

    drawClock();
    tick();
    setInterval(tick, 1000);
    setInterval(nextTip, 12000);
    setTimeout(function () { if (isNightTime() || S.nightForce) syncNight(); }, 100);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
