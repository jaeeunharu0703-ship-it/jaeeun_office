/* 우리 집 · 가족 대시보드 ------------------------------------------------ */
(function () {
  'use strict';

  /* ---------- 저장 키 ---------- */
  var K = {
    events: 'fam.v1.events',
    missions: 'fam.v1.missions',
    done: 'fam.v1.done',
    stickers: 'fam.v1.stickers',
    gallery: 'fam.v1.gallery',
    menu: 'fam.v1.menu',
    ui: 'fam.v1.ui',
    wx: 'fam.v1.wx'
  };

  function load(k, fb) {
    try { var r = localStorage.getItem(k); return r == null ? fb : JSON.parse(r); }
    catch (e) { return fb; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function ensure(k, v) {
    try { if (localStorage.getItem(k) == null) save(k, v); } catch (e) {}
  }
  function el(id) { return document.getElementById(id); }

  /* ---------- 기본값 ---------- */
  var DEFAULT_EVENTS = [
    { id: 'ev1', date: '2026-12-11', endDate: '', time: '11:00', title: '모임', place: '안양' },
    { id: 'ev2', date: '2026-12-15', endDate: '', time: '', title: '윤서 합창제', place: '' },
    { id: 'ev3', date: '2026-12-16', endDate: '', time: '', title: '윤서 영화 《헥스》', place: '' },
    { id: 'ev4', date: '2026-12-17', endDate: '', time: '10:00', title: '윤슬 접종', place: '' },
    { id: 'ev5', date: '2026-12-23', endDate: '', time: '14:00', title: '예비소집일', place: '' },
    { id: 'ev6', date: '2026-12-28', endDate: '2026-12-29', time: '', title: '가족여행', place: '가평' }
  ];
  var DEFAULT_MISSIONS = [
    { id: 'mi1', emoji: '🎒', label: '등원 준비' },
    { id: 'mi2', emoji: '📚', label: '기탄 · 한글 공부' },
    { id: 'mi3', emoji: '🧸', label: '장난감 정리' },
    { id: 'mi4', emoji: '🪥', label: '저녁 먹고 양치' },
    { id: 'mi5', emoji: '🌙', label: '일찍 꿈나라' }
  ];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function defaultArt() { return { id: 'art-home', builtin: true, title: '우리 집', at: 0 }; }

  var NOW = new Date();
  var autoTheme = (NOW.getHours() >= 19 || NOW.getHours() < 7) ? 'night' : 'day';

  /* ---------- 상태 ---------- */
  var state = {
    today: '',
    events: [],
    missions: [],
    done: { date: '', ids: [] },
    stickers: 0,
    gallery: [],
    menu: { breakfast: '', lunch: '', dinner: '' },
    ui: { theme: autoTheme, sound: true },
    artIndex: 0
  };

  (function initState() {
    var ev = load(K.events, null);
    state.events = (Array.isArray(ev) ? ev : clone(DEFAULT_EVENTS)).filter(function (e) { return e && e.date && e.title; });
    ensure(K.events, state.events);

    var ms = load(K.missions, null);
    state.missions = (Array.isArray(ms) ? ms : clone(DEFAULT_MISSIONS)).filter(function (m) { return m && m.label; });
    ensure(K.missions, state.missions);

    var dn = load(K.done, null);
    if (dn && typeof dn === 'object' && Array.isArray(dn.ids)) state.done = dn;

    var st = load(K.stickers, 0);
    state.stickers = (typeof st === 'number' && st >= 0) ? Math.floor(st) : 0;

    var gl = load(K.gallery, null);
    state.gallery = (Array.isArray(gl) ? gl : []).filter(function (a) { return a && (a.builtin || a.src); });
    if (!state.gallery.length || !state.gallery.some(function (a) { return a.builtin; })) {
      state.gallery.unshift(defaultArt());
      ensure(K.gallery, state.gallery);
    }

    var mn = load(K.menu, null);
    if (mn && typeof mn === 'object') {
      state.menu = {
        breakfast: String(mn.breakfast || ''),
        lunch: String(mn.lunch || ''),
        dinner: String(mn.dinner || '')
      };
    }
    ensure(K.menu, state.menu);

    var ui = load(K.ui, null);
    if (ui && typeof ui === 'object') {
      state.ui.theme = ui.theme === 'night' ? 'night' : 'day';
      state.ui.sound = ui.sound !== false;
    }
    ensure(K.ui, state.ui);

    state.today = todayStr();
  })();

  /* ---------- 날짜 ---------- */
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function dayNum(s) {
    var p = String(s).split('-');
    return Date.UTC(+p[0], (+p[1]) - 1, +p[2]) / 86400000;
  }
  function parseYmd(s) {
    var p = String(s).split('-');
    return new Date(+p[0], (+p[1]) - 1, +p[2]);
  }
  function todayStr() { return ymd(new Date()); }
  function monthDay(s) {
    var d = parseYmd(s);
    return (d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + DOW[d.getDay()];
  }

  /* ---------- 소리 ---------- */
  var actx = null;
  function getCtx() {
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
    }
    if (actx.state === 'suspended') { actx.resume(); }
    return actx;
  }
  function tone(freq, when, dur, type, vol) {
    var c = getCtx();
    if (!c) return;
    var t0 = c.currentTime + when;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }
  function sfx(name) {
    if (!state.ui.sound) return;
    try {
      if (name === 'check') {
        tone(784, 0, 0.17, 'triangle', 0.16);
        tone(1046.5, 0.075, 0.2, 'triangle', 0.13);
        tone(1318.5, 0.15, 0.32, 'triangle', 0.1);
      } else if (name === 'uncheck') {
        tone(392, 0, 0.15, 'sine', 0.11);
        tone(311, 0.085, 0.2, 'sine', 0.09);
      } else if (name === 'boop') {
        tone(660, 0, 0.11, 'sine', 0.12);
        tone(990, 0.06, 0.14, 'sine', 0.07);
      } else if (name === 'pop') {
        tone(523.25, 0, 0.1, 'sine', 0.09);
      } else if (name === 'page') {
        tone(880, 0, 0.07, 'sine', 0.06);
        tone(1174.7, 0.05, 0.09, 'sine', 0.05);
      } else if (name === 'level') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, i * 0.11, 0.42, 'triangle', 0.13);
        });
      } else if (name === 'chime') {
        tone(659.25, 0, 0.5, 'sine', 0.08);
        tone(987.77, 0.12, 0.6, 'sine', 0.06);
      }
    } catch (e) {}
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = el('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- 테마 / 소리 버튼 ---------- */
  function applyUI() {
    var root = document.documentElement;
    root.setAttribute('data-theme', state.ui.theme);
    root.style.colorScheme = state.ui.theme === 'night' ? 'dark' : 'light';
    el('themeBtn').textContent = state.ui.theme === 'night' ? '☀️' : '🌙';
    el('themeBtn').setAttribute('aria-pressed', state.ui.theme === 'night' ? 'true' : 'false');
    el('soundBtn').textContent = state.ui.sound ? '🔊' : '🔇';
    el('soundBtn').classList.toggle('off', !state.ui.sound);
    el('soundBtn').setAttribute('aria-pressed', state.ui.sound ? 'true' : 'false');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.ui.theme === 'night' ? '#18130F' : '#FFF7EE');
  }

  /* ---------- 시계 ---------- */
  function tick() {
    var now = new Date();
    el('clockHM').textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    el('clockSec').textContent = pad2(now.getSeconds());
    el('dateLine').innerHTML = (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' +
      DOW[now.getDay()] + '요일 <small>' + now.getFullYear() + '년</small>';

    var t = todayStr();
    if (t !== state.today) {
      state.today = t;
      ensureToday();
      renderSchedule();
      renderMissions(false);
    }
  }

  function ensureToday() {
    var t = todayStr();
    if (!state.done || state.done.date !== t) {
      state.done = { date: t, ids: [] };
      save(K.done, state.done);
    }
  }

  /* ---------- 날씨 ---------- */
  var WX = {
    0: ['☀️', '맑음'], 1: ['🌤️', '대체로 맑음'], 2: ['⛅', '구름 조금'], 3: ['☁️', '흐림'],
    45: ['🌫️', '안개'], 48: ['🌫️', '짙은 안개'],
    51: ['🌦️', '약한 이슬비'], 53: ['🌦️', '이슬비'], 55: ['🌧️', '진한 이슬비'],
    56: ['🌧️', '어는 이슬비'], 57: ['🌧️', '어는 이슬비'],
    61: ['🌦️', '약한 비'], 63: ['🌧️', '비'], 65: ['🌧️', '강한 비'],
    66: ['🌧️', '어는 비'], 67: ['🌧️', '어는 비'],
    71: ['🌨️', '약한 눈'], 73: ['❄️', '눈'], 75: ['❄️', '많은 눈'], 77: ['🌨️', '싸락눈'],
    80: ['🌦️', '약한 소나기'], 81: ['🌧️', '소나기'], 82: ['⛈️', '강한 소나기'],
    85: ['🌨️', '눈 소나기'], 86: ['❄️', '많은 눈 소나기'],
    95: ['⛈️', '천둥번개'], 96: ['⛈️', '천둥번개 · 우박'], 99: ['⛈️', '강한 천둥번개']
  };
  function weatherInfo(code) {
    if (WX[code]) return WX[code];
    if (code >= 95) return ['⛈️', '천둥번개'];
    if (code >= 80) return ['🌧️', '소나기'];
    if (code >= 71) return ['❄️', '눈'];
    if (code >= 61) return ['🌧️', '비'];
    if (code >= 51) return ['🌦️', '이슬비'];
    if (code >= 45) return ['🌫️', '안개'];
    if (code >= 1) return ['🌤️', '구름'];
    return ['☀️', '맑음'];
  }
  function wxClass(code) {
    if (code >= 95) return 'wx-storm';
    if (code >= 71 && code <= 86) return 'wx-snow';
    if (code >= 51) return 'wx-rain';
    if (code >= 2) return 'wx-cloud';
    return 'wx-clear';
  }
  function renderWeather(d, stale) {
    var info = weatherInfo(d.code);
    el('wxIcon').textContent = info[0];
    el('wxTemp').textContent = d.t;
    el('wxDesc').textContent = info[1] + (stale ? ' (이전 값)' : '');
    el('wxMax').textContent = d.max + '°';
    el('wxMin').textContent = d.min + '°';
    if (d.at) {
      var at = new Date(d.at);
      el('wxAt').textContent = pad2(at.getHours()) + ':' + pad2(at.getMinutes()) + ' 기준';
    } else {
      el('wxAt').textContent = '';
    }
    el('clockCard').className = 'card clock ' + wxClass(d.code);

    var host = el('miniDays');
    host.innerHTML = '';
    if (d.days && d.days.length) {
      var names = ['내일', '모레', '글피'];
      d.days.forEach(function (day, i) {
        var box = document.createElement('div');
        box.className = 'miniDay';
        var k = document.createElement('span');
        k.className = 'dK';
        k.textContent = names[i] || '';
        var ic = document.createElement('span');
        ic.className = 'dI';
        ic.textContent = weatherInfo(day.code)[0];
        var t = document.createElement('span');
        t.className = 'dT';
        t.innerHTML = '<b>' + day.max + '°</b> ' + day.min + '°';
        box.appendChild(k);
        box.appendChild(ic);
        box.appendChild(t);
        host.appendChild(box);
      });
      host.hidden = false;
    } else {
      host.hidden = true;
    }
  }
  var wxLast = 0;
  function fetchWeather() {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=37.375&longitude=126.974' +
      '&current=temperature_2m,weather_code' +
      '&daily=temperature_2m_max,temperature_2m_min,weather_code' +
      '&timezone=Asia%2FSeoul';
    var ctrl = null, to = null;
    try {
      if (window.AbortController) {
        ctrl = new AbortController();
        to = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 9000);
      }
    } catch (e) { ctrl = null; }

    fetch(url, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var c = j.current || {}, d = j.daily || {};
        if (typeof c.temperature_2m !== 'number') throw new Error('no data');
        var maxArr = d.temperature_2m_max || [], minArr = d.temperature_2m_min || [], codeArr = d.weather_code || [];
        var days = [];
        for (var i = 1; i <= 3; i++) {
          if (typeof maxArr[i] !== 'number' || typeof minArr[i] !== 'number') break;
          days.push({ code: codeArr[i] | 0, max: Math.round(maxArr[i]), min: Math.round(minArr[i]) });
        }
        var data = {
          t: Math.round(c.temperature_2m),
          code: c.weather_code | 0,
          max: typeof maxArr[0] === 'number' ? Math.round(maxArr[0]) : '–',
          min: typeof minArr[0] === 'number' ? Math.round(minArr[0]) : '–',
          days: days,
          at: Date.now()
        };
        wxLast = Date.now();
        renderWeather(data, false);
        save(K.wx, data);
      })
      .catch(function () {
        var cached = load(K.wx, null);
        if (cached && typeof cached.t === 'number') {
          renderWeather(cached, true);
        } else {
          el('wxIcon').textContent = '🌫️';
          el('wxDesc').textContent = '날씨를 불러오지 못했어요';
          el('wxAt').textContent = '잠시 뒤 다시 시도할게요';
        }
      })
      .then(function () { if (to) clearTimeout(to); });
  }

  /* ---------- 일정 ---------- */
  function evEnd(e) { return (e.endDate && e.endDate > e.date) ? e.endDate : e.date; }
  function evSort(a, b) {
    var da = dayNum(a.date), db = dayNum(b.date);
    if (da !== db) return da - db;
    var ta = a.time || '99:99', tb = b.time || '99:99';
    return ta < tb ? -1 : (ta > tb ? 1 : 0);
  }
  function evDateLabel(e) {
    var d = parseYmd(e.date);
    var s = (d.getMonth() + 1) + '.' + pad2(d.getDate());
    if (e.endDate && e.endDate > e.date) {
      var d2 = parseYmd(e.endDate);
      s += '~' + (d2.getMonth() === d.getMonth() ? pad2(d2.getDate()) : (d2.getMonth() + 1) + '.' + pad2(d2.getDate()));
    }
    return s;
  }

  function renderSchedule() {
    var today = state.today;
    var all = state.events.slice().sort(evSort);
    var todays = all.filter(function (e) { return e.date <= today && evEnd(e) >= today; });
    var upcoming = all.filter(function (e) { return e.date > today; });

    /* 오늘 상자 */
    var box = el('todayBox');
    box.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'todayHead';
    var h1 = document.createElement('span');
    h1.textContent = '오늘';
    var h2 = document.createElement('span');
    h2.className = 'thDate';
    h2.textContent = monthDay(today);
    head.appendChild(h1);
    head.appendChild(h2);
    box.appendChild(head);

    if (!todays.length) {
      var em = document.createElement('div');
      em.className = 'todayEmpty';
      em.textContent = '오늘은 일정이 없어요 ☕';
      box.appendChild(em);
    } else {
      todays.forEach(function (e) {
        var row = document.createElement('div');
        row.className = 'tToday';
        var t = document.createElement('span');
        t.className = 'tT';
        t.textContent = e.title;
        row.appendChild(t);
        var bits = [];
        if (e.time) bits.push(e.time);
        if (e.place) bits.push(e.place);
        if (bits.length) {
          var m = document.createElement('span');
          m.className = 'tM';
          m.textContent = bits.join(' · ');
          row.appendChild(m);
        }
        var tdel = document.createElement('button');
        tdel.type = 'button';
        tdel.className = 'evDel';
        tdel.textContent = '✕';
        tdel.setAttribute('aria-label', e.title + ' 일정 삭제');
        tdel.addEventListener('click', function (ev) {
          ev.stopPropagation();
          removeEvent(e.id);
        });
        row.appendChild(tdel);
        box.appendChild(row);
      });
    }

    /* 다가오는 일정 */
    var list = el('evList');
    list.innerHTML = '';
    var shown = upcoming.slice(0, 8);
    if (!shown.length) {
      var li0 = document.createElement('li');
      li0.className = 'evEmpty';
      li0.textContent = '다가오는 일정이 아직 없어요';
      list.appendChild(li0);
    }
    shown.forEach(function (e) { list.appendChild(evRow(e, today)); });
  }

  function evRow(e, today) {
    var li = document.createElement('li');
    li.className = 'ev';

    var date = document.createElement('div');
    date.className = 'evDate';
    var lbl = evDateLabel(e);
    if (lbl.length > 6) date.className += ' wide';
    var b = document.createElement('b');
    b.textContent = lbl;
    var sp = document.createElement('span');
    sp.textContent = DOW[parseYmd(e.date).getDay()];
    date.appendChild(b);
    date.appendChild(sp);

    var main = document.createElement('div');
    main.className = 'evMain';
    var t = document.createElement('div');
    t.className = 'evTitle';
    t.textContent = e.title;
    main.appendChild(t);
    var bits = [];
    if (e.time) bits.push(e.time);
    if (e.place) bits.push(e.place);
    if (bits.length) {
      var mt = document.createElement('div');
      mt.className = 'evMeta';
      mt.textContent = bits.join(' · ');
      main.appendChild(mt);
    }

    var base = today || state.today;
    var dd = dayNum(e.date) - dayNum(base);
    var badge = document.createElement('div');
    badge.className = 'evDday' + (dd > 0 && dd <= 7 ? ' soon' : '');
    badge.textContent = dd > 0 ? 'D-' + dd : (dd === 0 ? '오늘' : 'D+' + (-dd));

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'evDel';
    del.textContent = '✕';
    del.setAttribute('aria-label', e.title + ' 일정 삭제');
    del.addEventListener('click', function (ev) {
      ev.stopPropagation();
      removeEvent(e.id);
    });

    li.appendChild(date);
    li.appendChild(main);
    li.appendChild(badge);
    li.appendChild(del);
    return li;
  }

  function removeEvent(id) {
    var e = state.events.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    if (!confirm('“' + e.title + '” 일정을 지울까요?')) return;
    state.events = state.events.filter(function (x) { return x.id !== id; });
    save(K.events, state.events);
    renderSchedule();
    sfx('pop');
  }

  function openEvForm() {
    var f = el('evForm');
    f.hidden = false;
    f.querySelector('[name="title"]').value = '';
    f.querySelector('[name="date"]').value = state.today;
    f.querySelector('[name="endDate"]').value = '';
    f.querySelector('[name="time"]').value = '';
    f.querySelector('[name="place"]').value = '';
    setTimeout(function () {
      try { f.querySelector('[name="title"]').focus(); } catch (e) {}
    }, 80);
  }

  function submitEv(ev) {
    ev.preventDefault();
    var f = el('evForm');
    var title = (f.querySelector('[name="title"]').value || '').trim();
    var date = f.querySelector('[name="date"]').value;
    var end = f.querySelector('[name="endDate"]').value;
    var time = f.querySelector('[name="time"]').value;
    var place = (f.querySelector('[name="place"]').value || '').trim();
    if (!title) { toast('일정 이름을 적어 주세요'); return; }
    if (!date) { toast('날짜를 골라 주세요'); return; }
    if (end && end < date) { var tmp = date; date = end; end = tmp; }
    state.events.push({
      id: 'ev' + Date.now(),
      date: date,
      endDate: (end && end > date) ? end : '',
      time: time || '',
      title: title.slice(0, 30),
      place: place.slice(0, 14)
    });
    save(K.events, state.events);
    f.hidden = true;
    renderSchedule();
    sfx('pop');
    toast('일정을 더했어요');
  }

  /* ---------- 미션 ---------- */
  var bumpTimer = null;
  var happyTimers = [];
  function doneIds() {
    ensureToday();
    var ids = state.done.ids;
    var alive = {};
    state.missions.forEach(function (m) { alive[m.id] = 1; });
    var clean = ids.filter(function (id) { return alive[id]; });
    if (clean.length !== ids.length) {
      state.done.ids = clean;
      save(K.done, state.done);
    }
    return state.done.ids;
  }
  function renderMissions(stampId) {
    var ids = doneIds();
    var list = el('missionList');
    list.innerHTML = '';
    state.missions.forEach(function (m) {
      var on = ids.indexOf(m.id) >= 0;
      var li = document.createElement('li');
      li.className = 'mi' + (on ? ' on' : '') + (stampId && stampId === m.id ? ' stamp' : '');
      li.setAttribute('role', 'button');
      li.setAttribute('tabindex', '0');
      li.setAttribute('aria-pressed', on ? 'true' : 'false');

      var e = document.createElement('span');
      e.className = 'miE';
      e.textContent = m.emoji || '⭐';
      var t = document.createElement('span');
      t.className = 'miT';
      t.textContent = m.label;
      var c = document.createElement('span');
      c.className = 'miC';
      c.textContent = on ? '✓' : '';

      li.appendChild(e);
      li.appendChild(t);
      li.appendChild(c);
      li.addEventListener('click', function () { toggleMission(m.id); });
      li.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleMission(m.id); }
      });
      list.appendChild(li);
    });
    renderDog();
  }

  function renderDog() {
    var ids = doneIds();
    el('dogLv').textContent = 'Lv.' + (Math.floor(state.stickers / 10) + 1);
    el('missionProg').textContent = ids.length + ' / ' + state.missions.length;
    el('stickerNum').textContent = state.stickers;
  }

  function toggleMission(id) {
    ensureToday();
    var ids = state.done.ids;
    var idx = ids.indexOf(id);
    var before = Math.floor(state.stickers / 10);
    var checked = false;

    if (idx >= 0) {
      ids.splice(idx, 1);
      state.stickers = Math.max(0, state.stickers - 1);
      sfx('uncheck');
    } else {
      ids.push(id);
      state.stickers += 1;
      checked = true;
      sfx('check');
      bumpSticker();
      dogHappy(false);
      var after = Math.floor(state.stickers / 10);
      if (state.stickers > 0 && after > before) {
        setTimeout(function () { showLevelUp(after + 1); }, 620);
      }
    }

    save(K.done, state.done);
    save(K.stickers, state.stickers);
    renderMissions(checked ? id : null);

    if (checked && state.missions.length > 0 && ids.length === state.missions.length) {
      setTimeout(function () {
        dogHappy(true);
        bubble('우리 윤서 오늘 다 했어요! 최고야 🐾', 3400);
        sfx('chime');
      }, 380);
    }
  }

  function bumpSticker() {
    var b = document.querySelector('.stickerBadge');
    if (!b) return;
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
    clearTimeout(bumpTimer);
    bumpTimer = setTimeout(function () { b.classList.remove('pop'); }, 600);
  }

  var bubbleTimer = null;
  function bubble(text, ms) {
    var b = el('dogBubble');
    if (!b) return;
    b.textContent = text;
    b.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.remove('show'); }, ms || 2200);
  }

  function dogHappy(big) {
    var svg = document.querySelector('.dogSvg');
    var wrap = el('dogWrap');
    if (!svg || !wrap) return;
    happyTimers.forEach(clearTimeout);
    happyTimers = [];
    svg.classList.add('happy');
    wrap.classList.add('happy');
    spawnHearts(big ? 6 : 3);
    if (big) sfx('boop');
    happyTimers.push(setTimeout(function () {
      svg.classList.remove('happy');
      wrap.classList.remove('happy');
    }, big ? 1900 : 1400));
  }

  function spawnHearts(n) {
    var wrap = el('dogWrap');
    if (!wrap) return;
    for (var i = 0; i < n; i++) {
      var h = document.createElement('span');
      h.className = 'heart';
      h.textContent = ['💛', '💗', '🐾', '⭐'][i % 4];
      h.style.setProperty('--dx', ((Math.random() * 70) - 35) + 'px');
      h.style.animationDelay = (i * 0.09) + 's';
      wrap.appendChild(h);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 1700);
      })(h);
    }
  }

  var luTimer = null;
  function showLevelUp(level) {
    el('luLv').textContent = level;
    var holder = el('luDog');
    holder.innerHTML = '';
    var svg = document.querySelector('.dogSvg');
    if (svg) {
      var c = svg.cloneNode(true);
      c.classList.add('happy');
      c.removeAttribute('id');
      holder.appendChild(c);
    }
    el('levelUp').hidden = false;
    sfx('level');
    confetti();
    clearTimeout(luTimer);
    luTimer = setTimeout(closeLevelUp, 6000);
  }
  function closeLevelUp() {
    clearTimeout(luTimer);
    el('levelUp').hidden = true;
    el('luDog').innerHTML = '';
    bubble('레벨 업! 고마워 🐾', 2600);
  }

  function confetti() {
    var colors = ['#FF7FA3', '#FFCF5C', '#7CD2B2', '#9EC5E8', '#FF9F70', '#C9A0E8'];
    for (var i = 0; i < 30; i++) {
      var d = document.createElement('div');
      d.className = 'confetti';
      d.style.left = (Math.random() * 100) + 'vw';
      d.style.background = colors[i % colors.length];
      d.style.animationDuration = (1.5 + Math.random() * 1.6) + 's';
      d.style.animationDelay = (Math.random() * 0.6) + 's';
      document.body.appendChild(d);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 3800);
      })(d);
    }
  }

  /* ---------- 미션 편집 ---------- */
  var editDraft = null;
  function openMissionEdit() {
    editDraft = state.missions.map(function (m) {
      return { id: m.id, emoji: m.emoji || '⭐', label: m.label };
    });
    renderEditList();
    el('missionModal').hidden = false;
  }
  function renderEditList() {
    var host = el('missionEditList');
    host.innerHTML = '';
    editDraft.forEach(function (m, i) {
      var row = document.createElement('div');
      row.className = 'editRow';

      var em = document.createElement('input');
      em.className = 'eEmoji';
      em.value = m.emoji;
      em.maxLength = 4;
      em.setAttribute('aria-label', '미션 이모지');
      em.addEventListener('input', function () { m.emoji = em.value; });

      var lb = document.createElement('input');
      lb.className = 'eLabel';
      lb.value = m.label;
      lb.maxLength = 18;
      lb.placeholder = '미션 이름';
      lb.setAttribute('aria-label', '미션 이름');
      lb.addEventListener('input', function () { m.label = lb.value; });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'eDel';
      del.textContent = '✕';
      del.setAttribute('aria-label', '미션 빼기');
      del.addEventListener('click', function () {
        editDraft.splice(i, 1);
        renderEditList();
      });

      row.appendChild(em);
      row.appendChild(lb);
      row.appendChild(del);
      host.appendChild(row);
    });
  }
  function saveMissions() {
    var next = editDraft
      .map(function (m) {
        return {
          id: m.id || ('mi' + Date.now() + Math.floor(Math.random() * 999)),
          emoji: (m.emoji || '⭐').slice(0, 4),
          label: (m.label || '').trim().slice(0, 18)
        };
      })
      .filter(function (m) { return m.label; });
    if (!next.length) { toast('미션을 하나 이상 남겨 주세요'); return; }
    state.missions = next;
    var alive = {};
    next.forEach(function (m) { alive[m.id] = 1; });
    state.done.ids = state.done.ids.filter(function (id) { return alive[id]; });
    save(K.missions, state.missions);
    save(K.done, state.done);
    el('missionModal').hidden = true;
    renderMissions(false);
    toast('미션을 저장했어요');
    sfx('pop');
  }

  /* ---------- 미술관 ---------- */
  var MAX_ART = 6;

  var BUILTIN_ART = [
    '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="우리 집 그림">',
    '<defs>',
    '<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0" stop-color="#FFE9C2"/><stop offset=".52" stop-color="#FFD5C8"/><stop offset="1" stop-color="#FFC8D8"/>',
    '</linearGradient>',
    '<linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1">',
    '<stop offset="0" stop-color="#C4E0AE"/><stop offset="1" stop-color="#A7CF93"/>',
    '</linearGradient>',
    '</defs>',
    '<rect width="400" height="300" fill="url(#skyG)"/>',
    '<circle cx="323" cy="60" r="42" fill="#FFCC7A" opacity=".35"/>',
    '<circle cx="323" cy="60" r="25" fill="#FFB65C"/>',
    '<g fill="#FFFFFF" opacity=".6">',
    '<ellipse cx="104" cy="70" rx="30" ry="12"/><ellipse cx="78" cy="76" rx="20" ry="9"/><ellipse cx="132" cy="76" rx="22" ry="9"/>',
    '<ellipse cx="238" cy="42" rx="22" ry="9"/><ellipse cx="256" cy="46" rx="15" ry="7"/>',
    '</g>',
    '<path d="M0 214 C60 182 110 196 168 206 C230 216 300 190 400 208 L400 300 L0 300 Z" fill="#B9D8BF" opacity=".8"/>',
    '<rect y="232" width="400" height="68" fill="url(#grassG)"/>',
    '<rect x="0" y="252" width="400" height="48" fill="#F6E6C8" opacity=".35"/>',
    /* 나무 */
    '<rect x="61" y="196" width="13" height="46" rx="6" fill="#B98A5E"/>',
    '<circle cx="67" cy="182" r="27" fill="#9ACF8C"/><circle cx="45" cy="196" r="18" fill="#8AC47C"/><circle cx="90" cy="194" r="19" fill="#8AC47C"/>',
    /* 집 */
    '<rect x="234" y="110" width="14" height="30" fill="#D9836E"/>',
    '<g opacity=".55" fill="#FFFFFF">',
    '<circle cx="243" cy="100" r="6"/><circle cx="252" cy="88" r="8"/><circle cx="266" cy="76" r="7"/>',
    '</g>',
    '<path d="M136 156 L205 102 L274 156 Z" fill="#E58F7B" stroke="#D27862" stroke-width="3" stroke-linejoin="round"/>',
    '<rect x="150" y="154" width="110" height="84" rx="5" fill="#FFF4E2" stroke="#E7CDAB" stroke-width="3"/>',
    '<rect x="192" y="192" width="26" height="46" rx="13" fill="#DCA264" stroke="#C88E52" stroke-width="2"/>',
    '<circle cx="212" cy="215" r="2.6" fill="#FFF4E2"/>',
    '<g>',
    '<rect x="159" y="170" width="26" height="24" rx="4" fill="#FFD98A" stroke="#E7CDAB" stroke-width="2.5"/>',
    '<rect x="225" y="170" width="26" height="24" rx="4" fill="#FFD98A" stroke="#E7CDAB" stroke-width="2.5"/>',
    '<path d="M172 170 v24 M159 182 h26 M238 170 v24 M225 182 h26" stroke="#E7CDAB" stroke-width="2"/>',
    '</g>',
    '<rect x="150" y="236" width="110" height="4" fill="#E7CDAB" opacity=".7"/>',
    /* 가족 */
    '<g>',
    '<circle cx="304" cy="212" r="10" fill="#FFD9B8"/>',
    '<path d="M294 209 q10 -12 20 0 q-4 -12 -10 -12 q-6 0 -10 12 Z" fill="#5C4436"/>',
    '<rect x="295" y="222" width="18" height="34" rx="9" fill="#FF9FBE"/>',
    '<rect x="294" y="252" width="7" height="16" rx="3.5" fill="#8C7361"/><rect x="307" y="252" width="7" height="16" rx="3.5" fill="#8C7361"/>',
    '</g>',
    '<g>',
    '<circle cx="342" cy="204" r="10" fill="#FFD9B8"/>',
    '<path d="M332 202 q10 -13 20 0 q-2 -11 -10 -11 q-8 0 -10 11 Z" fill="#3F3129"/>',
    '<rect x="333" y="214" width="18" height="38" rx="9" fill="#8FC0E0"/>',
    '<rect x="332" y="248" width="7" height="18" rx="3.5" fill="#6E5A4B"/><rect x="345" y="248" width="7" height="18" rx="3.5" fill="#6E5A4B"/>',
    '</g>',
    '<g>',
    '<circle cx="323" cy="234" r="7.5" fill="#FFD9B8"/>',
    '<path d="M315.5 232 q7.5 -9 15 0 q-1 -8 -7.5 -8 q-6.5 0 -7.5 8 Z" fill="#6B4A34"/>',
    '<rect x="316" y="241" width="14" height="22" rx="7" fill="#FFD97A"/>',
    '<rect x="315" y="261" width="5.5" height="11" rx="2.7" fill="#8C7361"/><rect x="325.5" y="261" width="5.5" height="11" rx="2.7" fill="#8C7361"/>',
    '</g>',
    '<path d="M313 236 q5 3 10 0" stroke="#FFD9B8" stroke-width="3" fill="none" stroke-linecap="round"/>',
    /* 칠뜩이 */
    '<g>',
    '<ellipse cx="258" cy="272" rx="17" ry="6" fill="#9DC98B" opacity=".5"/>',
    '<path d="M270 268 q10 -4 8 -12" stroke="#DFAE7E" stroke-width="4" fill="none" stroke-linecap="round"/>',
    '<ellipse cx="258" cy="258" rx="14" ry="11" fill="#FFF3E0" stroke="#E3C7A6" stroke-width="2"/>',
    '<circle cx="266" cy="247" r="9.5" fill="#FFF6E9" stroke="#E3C7A6" stroke-width="2"/>',
    '<ellipse cx="259" cy="240" rx="3.4" ry="6" fill="#DFAE7E" transform="rotate(20 259 240)"/>',
    '<ellipse cx="271" cy="242" rx="3.2" ry="5.6" fill="#DFAE7E" transform="rotate(-20 271 242)"/>',
    '<circle cx="263" cy="246" r="1.6" fill="#4A3B31"/><circle cx="270" cy="246" r="1.6" fill="#4A3B31"/>',
    '<circle cx="266.5" cy="250" r="1.7" fill="#4A3B31"/>',
    '<ellipse cx="252" cy="262" rx="3" ry="2" fill="#FFF6E9"/>',
    '</g>',
    /* 꽃 */
    '<g>',
    '<circle cx="112" cy="258" r="4" fill="#FF9FBE"/><circle cx="112" cy="258" r="1.6" fill="#FFE082"/>',
    '<circle cx="126" cy="266" r="3.4" fill="#FFD97A"/><circle cx="126" cy="266" r="1.4" fill="#FFF3C4"/>',
    '<circle cx="356" cy="272" r="3.6" fill="#FFB3C6"/><circle cx="356" cy="272" r="1.4" fill="#FFE082"/>',
    '</g>',
    '</svg>'
  ].join('');

  function renderArt() {
    if (!state.gallery.length) state.gallery = [defaultArt()];
    var n = state.gallery.length;
    state.artIndex = ((state.artIndex % n) + n) % n;
    var item = state.gallery[state.artIndex];
    var stage = el('artStage');
    stage.innerHTML = '';
    if (item.builtin) {
      stage.innerHTML = BUILTIN_ART;
    } else {
      var img = document.createElement('img');
      img.src = item.src;
      img.alt = item.title || '우리 집 그림';
      stage.appendChild(img);
    }
    el('artTitle').value = item.title || '';
    el('artCount').textContent = (state.artIndex + 1) + ' / ' + n;
    el('artPrev').disabled = n < 2;
    el('artNext').disabled = n < 2;
    el('artDel').disabled = !!item.builtin;
  }

  function stepArt(dir) {
    if (state.gallery.length < 2) return;
    state.artIndex += dir;
    renderArt();
    sfx('page');
  }

  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1100, q = 0.75, data = '';
        for (var attempt = 0; attempt < 4; attempt++) {
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          data = c.toDataURL('image/jpeg', q);
          if (data.length < 330000) break;
          max = Math.round(max * 0.72);
          q = Math.max(0.5, q - 0.1);
        }
        URL.revokeObjectURL(url);
        if (!data) { reject(new Error('empty')); return; }
        resolve(data);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('image load'));
      };
      img.src = url;
    });
  }

  function addPhoto(file) {
    var photos = state.gallery.filter(function (a) { return !a.builtin; }).length;
    if (photos >= MAX_ART) {
      toast('액자가 가득 찼어요. 하나 지우고 올려 주세요');
      return;
    }
    shrinkImage(file).then(function (src) {
      var item = { id: 'art' + Date.now(), title: '', src: src, at: Date.now() };
      state.gallery.push(item);
      var ok = save(K.gallery, state.gallery);
      if (!ok) {
        state.gallery.pop();
        toast('저장 공간이 부족해요. 그림을 하나 지우고 다시 올려 주세요');
        return;
      }
      state.artIndex = state.gallery.length - 1;
      renderArt();
      sfx('chime');
      toast('액자에 걸었어요! 제목을 적어 보세요');
    }).catch(function () {
      toast('사진을 읽지 못했어요. 다른 사진으로 해 보세요');
    });
  }

  /* ---------- 오늘의 메뉴 ---------- */
  function bindMenu() {
    Array.prototype.forEach.call(document.querySelectorAll('.mealI'), function (inp) {
      var key = inp.getAttribute('data-meal');
      inp.value = state.menu[key] || '';
      var t = null;
      inp.addEventListener('input', function () {
        state.menu[key] = inp.value;
        clearTimeout(t);
        t = setTimeout(function () { save(K.menu, state.menu); }, 400);
      });
      inp.addEventListener('blur', function () { save(K.menu, state.menu); });
    });
    el('menuDate').textContent = monthDay(state.today);
  }

  /* ---------- 바인딩 ---------- */
  function bind() {
    el('themeBtn').addEventListener('click', function () {
      state.ui.theme = state.ui.theme === 'night' ? 'day' : 'night';
      save(K.ui, state.ui);
      applyUI();
      sfx('pop');
    });
    el('soundBtn').addEventListener('click', function () {
      state.ui.sound = !state.ui.sound;
      save(K.ui, state.ui);
      applyUI();
      if (state.ui.sound) sfx('chime');
    });

    el('evAddBtn').addEventListener('click', openEvForm);
    el('evCancel').addEventListener('click', function () { el('evForm').hidden = true; });
    el('evForm').addEventListener('submit', submitEv);

    el('missionEditBtn').addEventListener('click', openMissionEdit);
    el('missionCancel').addEventListener('click', function () { el('missionModal').hidden = true; });
    el('missionSave').addEventListener('click', saveMissions);
    el('missionAddRow').addEventListener('click', function () {
      editDraft.push({ id: 'mi' + Date.now(), emoji: '⭐', label: '' });
      renderEditList();
      var host = el('missionEditList');
      var rows = host.querySelectorAll('.eLabel');
      if (rows.length) rows[rows.length - 1].focus();
    });
    el('missionModal').addEventListener('click', function (ev) {
      if (ev.target === el('missionModal')) el('missionModal').hidden = true;
    });

    el('dogWrap').addEventListener('click', function () {
      var msg = ['칠뜩이도 신나요 🐾', '쓰다듬어 줘서 고마워!', '윤서 최고! 🐶', '같이 놀자!'][Math.floor(Math.random() * 4)];
      dogHappy(false);
      bubble(msg, 2000);
    });
    el('dogWrap').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); el('dogWrap').click(); }
    });

    el('artPrev').addEventListener('click', function () { stepArt(-1); });
    el('artNext').addEventListener('click', function () { stepArt(1); });
    el('artAddBtn').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); el('artFile').click(); }
    });
    el('artFile').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (f) addPhoto(f);
    });
    var titleTimer = null;
    el('artTitle').addEventListener('input', function () {
      var item = state.gallery[state.artIndex];
      if (!item) return;
      item.title = el('artTitle').value.slice(0, 24);
      clearTimeout(titleTimer);
      titleTimer = setTimeout(function () { save(K.gallery, state.gallery); }, 500);
    });
    el('artTitle').addEventListener('blur', function () { save(K.gallery, state.gallery); });
    el('artDel').addEventListener('click', function () {
      var item = state.gallery[state.artIndex];
      if (!item) return;
      if (item.builtin) { toast('기본 그림은 지울 수 없어요'); return; }
      if (!confirm('이 그림을 액자에서 뺄까요? (저장된 사진이 지워져요)')) return;
      state.gallery.splice(state.artIndex, 1);
      if (state.artIndex >= state.gallery.length) state.artIndex = Math.max(0, state.gallery.length - 1);
      save(K.gallery, state.gallery);
      renderArt();
      sfx('pop');
    });

    el('luClose').addEventListener('click', closeLevelUp);
    el('levelUp').addEventListener('click', function (ev) {
      if (ev.target === el('levelUp')) closeLevelUp();
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (!el('levelUp').hidden) closeLevelUp();
        else if (!el('missionModal').hidden) el('missionModal').hidden = true;
        else if (!el('evForm').hidden) el('evForm').hidden = true;
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        tick();
        if (Date.now() - wxLast > 30 * 60 * 1000) fetchWeather();
      }
    });
  }

  /* ---------- 시작 ---------- */
  function boot() {
    applyUI();
    tick();
    ensureToday();
    renderSchedule();
    renderMissions(false);
    renderArt();
    bindMenu();
    bind();
    fetchWeather();
    setInterval(tick, 1000);
    setInterval(fetchWeather, 30 * 60 * 1000);
    setTimeout(function () { bubble('오늘도 같이 힘내자! 🐾', 3600); }, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
