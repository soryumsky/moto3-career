/**
 * ════════════════════════════════════════════════════════
 *  MOTO3 CAREER CHAMPIONSHIP — script.js (v2)
 *  Simulasi balapan serentak berbasis rating tim & pembalap,
 *  live timing, kecepatan 1x–8x, karier multi-musim + transfer.
 * ════════════════════════════════════════════════════════
 */
'use strict';

// ─────────────────────────────────────────────────────────────
//  UTILITIES
// ─────────────────────────────────────────────────────────────
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const rand    = (min, max) => Math.random() * (max - min) + min;
const clamp   = (v, a, b) => Math.max(a, Math.min(b, v));
const pick    = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function textOn(hex) { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return (r * 0.299 + g * 0.587 + b * 0.114) > 160 ? '#05070d' : '#ffffff'; }
function fmtTime(sec) { if (!isFinite(sec)) return '—'; const m = Math.floor(sec / 60); const s = sec - m * 60; return `${m}:${s.toFixed(3).padStart(6, '0')}`; }
function surname(name) { const p = name.split(' '); return p.length > 1 ? p.slice(1).join(' ') : name; }
function shortName(name) { const p = name.split(' '); return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(' ')}` : name; }


// ─────────────────────────────────────────────────────────────
//  SCREENS
// ─────────────────────────────────────────────────────────────
const SCREEN_IDS = ['home-screen', 'setup-screen', 'race-screen', 'championship-screen', 'transfer-screen', 'career-screen'];
function showScreen(id) {
  SCREEN_IDS.forEach(s => { const el = document.getElementById(s); el.classList.remove('active'); el.style.display = 'none'; });
  const t = document.getElementById(id); t.style.display = 'flex'; t.classList.add('active');
  document.querySelectorAll('.rc-overlay').forEach(m => m.classList.add('hidden'));   // tutup popup yang masih terbuka
  if (typeof AUDIO !== 'undefined') AUDIO.onScreen(id);
}

// Simulasi
const SIM_LAP   = 18;      // detik (waktu simulasi) per lap pada 1x untuk motor ber-performa 95
const PERF_K    = 0.00075; // tiap 1 poin performa ≈ 0.075% waktu lap
const SUBSTEP   = 0.05;    // detik simulasi per langkah

// ─────────────────────────────────────────────────────────────
//  STRATEGI BALAPAN (hanya pembalap Anda; AI selalu "normal")
//  pace    : bonus/penalti performa (poin, sama skala dengan rating)
//  wear    : pemakaian ban sepanjang 1 balapan penuh (0.7 = sisa 30%)
//  mistake : pengali peluang melebar   · crash : pengali peluang crash
//  attack  : pengali peluang menyalip  · defend: seberapa sulit Anda disalip
// ─────────────────────────────────────────────────────────────
const STRATEGIES = {
  aman: {
    icon: '🛡️', label: 'Aman', key: 'Q',
    pace: -2.0, wear: 0.55, mistake: 0.5, crash: 0.3, attack: 0.7, defend: 0.85,
    plus: ['Risiko crash sangat kecil', 'Jarang melakukan kesalahan'],
    minus: ['Lebih lambat', 'Sulit menyalip, lebih mudah disalip'],
  },
  ban: {
    icon: '🛞', label: 'Jaga Ban', key: 'W',
    pace: -1.5, wear: 0.3, mistake: 0.9, crash: 0.8, attack: 0.8, defend: 0.75,
    plus: ['Ban hampir tidak aus', 'Simpan ban untuk serangan akhir'],
    minus: ['Sedikit lebih lambat', 'Paling mudah disalip'],
  },
  normal: {
    icon: '⚖️', label: 'Normal', key: 'E',
    pace: 0, wear: 0.7, mistake: 1, crash: 1, attack: 1, defend: 1,
    plus: ['Seimbang', 'Ban cukup sampai finis'],
    minus: ['Tidak ada keunggulan khusus'],
  },
  agresif: {
    icon: '🔥', label: 'Agresif', key: 'R',
    pace: 4.0, wear: 1.5, mistake: 1.4, crash: 2.3, attack: 1.6, defend: 1.3,
    plus: ['Jauh lebih cepat', 'Mudah menyalip, sulit disalip'],
    minus: ['Ban habis sebelum finis jika dipakai terus', 'Risiko crash 2× lipat'],
  },
};
const STRAT_IDS = ['aman', 'ban', 'normal', 'agresif'];
const TYRE_LOW = 30;            // di bawah ini ban mulai kehilangan grip
const TYRE_MAX_PEN = 9;         // penalti performa maksimum saat ban 0%
const stratOf = (r) => STRATEGIES[r.strat] || STRATEGIES.normal;
const tyrePenalty = (r) => (r.tyre === undefined || r.tyre >= TYRE_LOW) ? 0 : (TYRE_LOW - r.tyre) / TYRE_LOW * TYRE_MAX_PEN;

// ─────────────────────────────────────────────────────────────
//  TRACK GEOMETRY  (deterministik per sirkuit)
// ─────────────────────────────────────────────────────────────
// Bentuk lintasan dari data sirkuit (data.js), diskalakan tanpa distorsi ke area 1000×600.
function buildTrackPath(idx) {
  const shape = CIRCUITS[idx].shape;
  const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = Math.min(860 / (maxX - minX), 480 / (maxY - minY));
  const ox = 500 - (minX + maxX) / 2 * k, oy = 300 - (minY + maxY) / 2 * k;
  const pts = shape.map(([x, y]) => [ox + x * k, oy + y * k]);
  const N = pts.length;
  // Catmull-Rom → cubic bezier (tertutup)
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + ' Z';
}

// Motegi: jembatan pada persilangan lintasan angka delapan (bagian kedua lewat di atas).
function drawBridge(svg, center) {
  const S = RS.samples, N = S.length;
  let best = null;
  for (let i = 0; i < N; i += 3) for (let j = i + N / 4; j < N - 20; j += 3) {
    const dx = S[i][0] - S[j][0], dy = S[i][1] - S[j][1], dd = dx * dx + dy * dy;
    if (!best || dd < best.dd) best = { dd, i, j };
  }
  if (!best || best.dd > 400) return;
  const j = best.j, a = S[(j - 14 + N) % N], b = S[(j + 14) % N];
  const seg = `M ${a[0]} ${a[1]} L ${S[j][0]} ${S[j][1]} L ${b[0]} ${b[1]}`;
  svgEl('path', { d: seg, stroke: '#000', 'stroke-width': 44, fill: 'none', opacity: .55, 'stroke-linecap': 'butt' }, svg);
  svgEl('path', { d: seg, stroke: '#2b3350', 'stroke-width': 30, fill: 'none', 'stroke-linecap': 'butt' }, svg);
  svgEl('path', { d: seg, stroke: '#9aa6c8', 'stroke-width': 34, fill: 'none', 'stroke-dasharray': '2 6', opacity: .5, 'stroke-linecap': 'butt' }, svg);
}

// Pemandangan khas tiap sirkuit, digambar di belakang lintasan dan tidak menimpa aspal.
function buildScenery(svg, before, idx) {
  const th = CIRCUITS[idx].theme;
  const rnd = mulberry32(777 + idx * 131);
  const g = svgEl('g', { class: 'scenery' });
  svg.insertBefore(g, before);
  svgEl('rect', { x: -600, y: -600, width: 2200, height: 1800, fill: th.bg }, g);
  const S = RS.samples;
  const clearOf = (x, y, r) => { for (let i = 0; i < S.length; i += 6) { const dx = S[i][0] - x, dy = S[i][1] - y; if (dx * dx + dy * dy < r * r) return false; } return true; };
  const scatter = (n, r, draw) => { let placed = 0, tries = 0; while (placed < n && tries++ < n * 30) { const x = rnd() * 1000, y = rnd() * 600; if (clearOf(x, y, r)) { draw(x, y); placed++; } } };
  const sea = (side) => {
    const path = side === 'bottom' ? 'M -600 560 Q 250 530 500 556 T 1600 548 L 1600 1200 L -600 1200 Z'
      : side === 'top' ? 'M -600 34 Q 250 60 500 30 T 1600 40 L 1600 -600 L -600 -600 Z'
      : 'M 968 -600 Q 940 150 966 300 T 960 1200 L 1600 1200 L 1600 -600 Z';
    svgEl('path', { d: path, fill: '#0b3a5c' }, g);
    for (let i = 0; i < 18; i++) {
      const x = rnd() * 1000, y = rnd() * 600;
      const inSea = side === 'bottom' ? y > 566 : side === 'top' ? y < 26 : x > 975;
      if (inSea) svgEl('path', { d: `M ${x} ${y} q 8 -5 16 0 t 16 0`, stroke: '#4fa3d6', 'stroke-width': 1.5, fill: 'none', opacity: .6 }, g);
    }
  };
  switch (th.scenery) {
    case 'trees': case 'forest': case 'cypress':
      scatter(th.scenery === 'forest' ? 110 : 60, 40, (x, y) => {
        if (th.scenery === 'cypress') svgEl('ellipse', { cx: x, cy: y, rx: 4, ry: 11, fill: '#0c2a12', stroke: '#16401c' }, g);
        else svgEl('circle', { cx: x, cy: y, r: 6 + rnd() * 7, fill: rnd() < .5 ? '#0d2b12' : '#113516', opacity: .9 }, g);
      }); break;
    case 'olives': case 'shrubs':
      scatter(70, 36, (x, y) => svgEl('circle', { cx: x, cy: y, r: 3 + rnd() * 4, fill: th.scenery === 'olives' ? '#3b4a22' : '#4a4422', opacity: .8 }, g)); break;
    case 'fields':
      for (let i = 0; i < 8; i++) svgEl('rect', { x: rnd() * 900 - 50, y: rnd() * 560 - 20, width: 120 + rnd() * 160, height: 50 + rnd() * 80, fill: rnd() < .5 ? '#16220e' : '#1a2a10', transform: `rotate(${rnd() * 30 - 15})` }, g);
      break;
    case 'stands':
      scatter(16, 58, (x, y) => svgEl('rect', { x: x - 22, y: y - 6, width: 44, height: 12, rx: 2, fill: '#262f4a', stroke: '#3a4670' }, g)); break;
    case 'lights':
      scatter(46, 34, (x, y) => { svgEl('circle', { cx: x, cy: y, r: 9, fill: '#fff5c0', opacity: .08 }, g); svgEl('circle', { cx: x, cy: y, r: 2, fill: '#fff2a8' }, g); }); break;
    case 'runway':
      [[ -40, 120, 1080, 26, 8 ], [ 140, -40, 26, 700, -12 ]].forEach(([x, y, w, h, r]) => svgEl('rect', { x, y, width: w, height: h, fill: '#1d2330', transform: `rotate(${r} 500 300)` }, g));
      break;
    case 'mountains':
      for (let i = 0; i < 7; i++) { const x = rnd() * 1000, y = rnd() * 600; if (clearOf(x, y, 70)) svgEl('path', { d: `M ${x - 40} ${y + 20} L ${x} ${y - 28} L ${x + 40} ${y + 20} Z`, fill: '#16261a', stroke: '#22382a' }, g); }
      break;
    case 'sea-bottom': sea('bottom'); scatter(24, 40, (x, y) => { if (y < 540) svgEl('text', { x, y, 'font-size': 14, opacity: .7 }, g).textContent = '🌴'; }); break;
    case 'sea-top': sea('top'); break;
    case 'sea-right': sea('right'); break;
  }
}

// ─────────────────────────────────────────────────────────────
//  RACE STATE
// ─────────────────────────────────────────────────────────────
const RS = {
  running: false, raf: 0, lastTs: 0, speed: 1, prevSpeed: 1,
  t: 0, laps: 10, round: 0, circuit: null, scale: 1,
  riders: [], order: [], finishedCount: 0, winnerTime: null,
  samples: [], trackLen: 0, focus: false, gapMode: 'gap',
  fastest: { time: Infinity, id: null }, leaderId: null, lastLapAnnounced: 0,
  started: false, done: false, lastTowerUpdate: 0, passCooldown: {},
  view: { x: 0, y: 0, w: 1000, h: 600 },
};

function stopRaceLoop() { RS.running = false; cancelAnimationFrame(RS.raf); AUDIO.raceStop(); }

function startRound(cls) {
  const round = CS.currentRound;
  const circuit = CIRCUITS[round];
  stopRaceLoop();
  RS.session = 'race';
  RS.cls = cls || (isWatch() ? 'motogp' : playerCls());
  const lapReal = circuit.realLap * CLASSES[RS.cls].lapFactor;
  RS.round = round; RS.circuit = circuit; RS.laps = lapsFor(RS.cls, round);
  RS.scale = lapReal / SIM_LAP;
  RS.t = 0; RS.finishedCount = 0; RS.winnerTime = null; RS.done = false; RS.started = false;
  RS.fastest = { time: Infinity, id: null }; RS.leaderId = null; RS.lastLapAnnounced = 0;
  RS.lapCount = {};   // berapa pembalap sudah melewati garis di lap ke-n (untuk grafik posisi)
  RS.passCooldown = {}; RS.focus = false; RS.followId = null; RS.lastFollowId = null; RS.view = { x: 0, y: 0, w: 1000, h: 600 };

  // ── Qualifying: hasil sesi yang ditonton, atau simulasi otomatis ──
  const Q = qualiFor(RS.cls, round), quali = Q.list;
  RS.qualiWatched = Q.watched;

  // ── Race riders ──
  RS.riders = quali.map((q, gi) => {
    const r = riderOf(q.id);
    const setup = r.isPlayer ? playerSetup() : aiSetup(circuitProfile(round));
    const perf = racePerf(r, round, { setup });
    const form = gauss() * 2.0;                       // performa hari ini (form)
    const lapSim = SIM_LAP * (1 + (95 - perf - form) * PERF_K);
    const row = Math.floor(gi / 3), col = gi % 3;
    return {
      id: r.id, name: r.name, number: r.number, teamId: r.teamId, isPlayer: r.isPlayer, skill: r.skill,
      grid: gi + 1, qualTime: q.time, attr: ensureAttrs(r), setup, form,
      baseV: 1 / lapSim, noise: 0, lane: (col - 1) * 1.45, laneT: (col - 1) * 1.45,
      d: -(row * 0.011 + col * 0.0045 + 0.003),
      reaction: rand(0.05, 0.45) - (r.skill - 75) * 0.006,
      mistakeT: 0, passing: 0, crashed: false, crashT: 0,
      finished: false, finishT: 0, rank: gi + 1, prevRank: gi + 1, flash: 0,
      lapStart: 0, lastLap: null, bestLap: Infinity, lapsDone: 0,
      crashRate: clamp(0.03 * (1 + (85 - r.skill) / 25), 0.012, 0.07),
      mistakeRate: clamp(0.35 * (1 + (85 - r.skill) / 30), 0.1, 0.7),
      strat: r.isPlayer ? (STRATEGIES[CS.strategy] ? CS.strategy : 'normal') : 'normal',
      tyre: 100, tyreWarn: 0, stratLaps: {},
      aggr: r.isPlayer ? 0.5 : riderAggression(r), nextDecide: 0, lastMsgT: -99,
    };
  });
  RS.order = RS.riders.map(r => r.id);
  const rival = RS.riders.some(r => r.isPlayer) ? playerRival() : null;
  RS.rivalId = rival && RS.riders.some(r => r.id === rival.id) ? rival.id : null;
  replayReset();

  // ── UI ──
  showScreen('race-screen');
  document.getElementById('race-circuit-name').textContent = `${circuit.name.toUpperCase()} · ${circuit.country.toUpperCase()}`;
  document.getElementById('race-season-label').textContent = `${CLASSES[RS.cls].label} · ${CS.year}`;
  document.getElementById('race-round').textContent = round + 1;
  document.getElementById('race-total').textContent = TOTAL_ROUNDS;
  document.getElementById('race-laps-total').textContent = RS.laps;
  document.getElementById('race-lap').textContent = 0;
  setSessionHeader(false);
  document.getElementById('race-log').innerHTML = '';
  const hasPlayer = RS.riders.some(r => r.isPlayer);
  document.getElementById('strat-bar').classList.toggle('hidden', !hasPlayer);
  document.getElementById('next-circuit-btn').innerHTML = isWatch() ? '📺 PILIH BALAPAN BERIKUTNYA' : '🏁 SIRKUIT BERIKUTNYA';
  buildFollowSelect();
  document.getElementById('result-overlay').classList.add('hidden');
  setSpeed(1);
  buildTrackSVG(round);
  buildTower();
  buildStrategyBar();
  weatherInit();
  renderFrame(true);
  updateTower(); updateMeCard();
  document.getElementById('race-clock').textContent = '0:00.0';
  showQualifying(quali, 'race');
}

function circuitTraits(c) {
  const lvl = (v, lo, hi) => v >= hi ? 'tinggi' : v <= lo ? 'rendah' : 'normal';
  const P = circuitProfile(CIRCUITS.indexOf(c));
  return `<div class="circuit-traits"><b>“${c.nick}”</b> — ${c.desc}<span>🛞 Keausan ban: ${lvl(c.wear, 0.92, 1.12)}</span><span>⚔️ Menyalip: ${c.pass >= 1.15 ? 'mudah' : c.pass <= 0.88 ? 'sulit' : 'normal'}</span><span>🛣️ ${profileText(P)}</span></div>`;
}

// mode 'race' = sebelum balapan (pilih strategi, ke grid) · 'session' = akhir sesi kualifikasi yang ditonton
function showQualifying(quali, mode = 'race') {
  const circuit = RS.circuit;
  const session = mode === 'session';
  const canRace = isWatch() || RS.cls === playerCls();
  document.querySelector('#qual-overlay .finish-title').textContent = session ? `HASIL KUALIFIKASI ${CLASSES[RS.cls].label.toUpperCase()}` : 'GRID START';
  const go = document.getElementById('qual-go-btn');
  go.classList.toggle('hidden', session && !canRace);
  go.innerHTML = session ? `🏁 KE BALAPAN ${CLASSES[RS.cls].label.toUpperCase()}` : '🏁 KE GRID START';
  document.getElementById('qual-back-btn').classList.toggle('hidden', !session);
  document.getElementById('qual-circuit').innerHTML = `Ronde ${RS.round + 1} — ${circuit.name} (${circuit.country})${circuitTraits(circuit)}`;
  const list = document.getElementById('qual-list');
  list.innerHTML = '';
  const poleT = quali[0].time;
  quali.forEach((q, i) => {
    const r = riderOf(q.id), team = teamOf(r.teamId);
    const row = document.createElement('div');
    row.className = 'res-row rider-link' + (r.isPlayer ? ' res-me' : ''); row.dataset.rider = r.id;
    row.style.animationDelay = `${(quali.length - i) * 0.04}s`;
    row.innerHTML = `
      <div class="res-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${r.number}</div>
      <div class="res-name">${flagHtml(r.nat)}${esc(r.name)}${r.isPlayer ? ' <span class="me-tag">ANDA</span>' : ''}<small>${team.name}</small></div>
      <div class="res-time">${q.noTime ? '<span class="tw-dim">tanpa waktu</span>' : fmtTime(q.time)}</div>
      <div class="res-gap">${i === 0 ? (`<span class="pole-tag">POLE</span>`) : '+' + (q.time - poleT).toFixed(3)}</div>`;
    list.appendChild(row);
  });
  const myIdx = quali.findIndex(q => riderOf(q.id).isPlayer);
  const pole = riderOf(quali[0].id);
  const src = session ? '' : RS.qualiWatched ? ' <small class="tw-dim">(dari sesi kualifikasi yang Anda tonton)</small>' : ' <small class="tw-dim">(kualifikasi disimulasikan)</small>';
  document.getElementById('qual-my-summary').innerHTML = (myIdx >= 0
    ? `⭐ Anda ${session ? 'kualifikasi' : 'start dari'} <b>P${myIdx + 1}</b> · Baris ${Math.floor(myIdx / 3) + 1} · Pole: <b>${esc(pole.name)}</b>`
    : `${session ? '⏱' : '📺'} ${CLASSES[RS.cls].label} · Pole position: <b>${esc(pole.name)}</b> (${teamOf(pole.teamId).name})${session ? '' : ' · Pilih pembalap yang ingin diikuti lewat menu 🎯 atau ketuk namanya di live timing.'}`) + src;
  const qs = document.getElementById('qual-strat');
  qs.classList.toggle('hidden', myIdx < 0 || session);
  if (myIdx >= 0 && !session) buildStrategyPicker();
  document.getElementById('qual-overlay').classList.remove('hidden');
}

// ─────────────────────────────────────────────────────────────
//  TRACK SVG
// ─────────────────────────────────────────────────────────────
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, parent) { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

function buildTrackSVG(idx) {
  const svg = document.getElementById('track-svg');
  svg.innerHTML = '';
  svg.setAttribute('viewBox', '0 0 1000 600');
  const d = buildTrackPath(idx);
  const defs = svgEl('defs', {}, svg);
  defs.innerHTML = `
    <pattern id="checker" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="3" height="3" fill="#fff"/><rect x="3" y="3" width="3" height="3" fill="#fff"/>
      <rect x="3" width="3" height="3" fill="#111"/><rect y="3" width="3" height="3" fill="#111"/>
    </pattern>
    <radialGradient id="meGlow"><stop offset="0%" stop-color="#ffd700" stop-opacity=".9"/><stop offset="100%" stop-color="#ffd700" stop-opacity="0"/></radialGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="3"/></filter>`;
  const th = CIRCUITS[idx].theme;
  const grassEl = svgEl('path', { d, class: 'trk-grass', style: `stroke:${th.grass}` }, svg);
  svgEl('path', { d, class: 'trk-kerb' }, svg);
  svgEl('path', { d, class: 'trk-asphalt' }, svg);
  const center = svgEl('path', { d, class: 'trk-center' }, svg);

  // sample the path
  const L = center.getTotalLength();
  const N = 1500;
  RS.samples = [];
  for (let i = 0; i < N; i++) { const p = center.getPointAtLength((i / N) * L); RS.samples.push([p.x, p.y]); }
  RS.trackLen = L;
  buildRacingLine();
  buildScenery(svg, grassEl, idx);
  if (idx === CIRCUITS.findIndex(c => c.name === 'Motegi')) drawBridge(svg, center);

  // start / finish line
  const [x0, y0] = RS.samples[0], [x1, y1] = RS.samples[3];
  const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  const g = svgEl('g', { transform: `translate(${x0},${y0}) rotate(${ang})` }, svg);
  svgEl('rect', { x: -3, y: -17, width: 6, height: 34, fill: 'url(#checker)' }, g);
  const lbl = svgEl('text', { x: x0, y: y0 - 24, class: 'trk-label' }, svg);
  lbl.textContent = 'START / FINISH';

  // grid boxes
  for (let k = 0; k < RS.riders.length; k++) {
    const row = Math.floor(k / 3), col = k % 3;
    const dd = -(row * 0.011 + col * 0.0045 + 0.003);
    const p = trackPoint(dd, (col - 1) * 1.45);
    svgEl('rect', { x: p.x - 4, y: p.y - 4, width: 8, height: 8, class: 'grid-box', transform: `rotate(${p.ang} ${p.x} ${p.y})` }, svg);
  }

  buildPitLane(svg);
  // rider layer
  const layer = svgEl('g', { id: 'rider-layer' }, svg);
  const fm = svgEl('g', { id: 'follow-mark', style: 'display:none' }, svg);
  svgEl('circle', { r: 12, class: 'follow-ring' }, fm);
  const ordered = [...RS.riders].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0)); // pemain digambar paling atas
  ordered.forEach(rr => {
    const team = teamOf(rr.teamId);
    const gg = svgEl('g', { class: 'rider' + (rr.isPlayer ? ' rider-me' : ''), id: `rider-${rr.id}` }, layer);
    if (rr.isPlayer) {
      svgEl('circle', { r: 21, fill: 'url(#meGlow)', class: 'me-halo' }, gg);
      svgEl('circle', { r: 12.5, class: 'me-ring' }, gg);
    }
    svgEl('circle', { r: rr.isPlayer ? DOT_R_ME : DOT_R, fill: team.color, class: 'rider-dot' }, gg);
    const tx = svgEl('text', { class: 'rider-num', fill: textOn(team.color), 'font-size': rr.isPlayer ? 8.6 : 7.3 }, gg);
    tx.textContent = rr.number;
    if (rr.isPlayer) {
      const tag = svgEl('g', { class: 'me-tag-g', transform: 'translate(0,-30)' }, gg);
      const nm = `★ ${surname(rr.name).toUpperCase()}`;
      const w = nm.length * 7 + 14;
      svgEl('rect', { x: -w / 2, y: -10, width: w, height: 17, rx: 8, class: 'me-tag-bg' }, tag);
      const t2 = svgEl('text', { y: 2.5, class: 'me-tag-text' }, tag); t2.textContent = nm;
    }
  });
}

function trackPoint(d, lane) {
  const N = RS.samples.length;
  let f = d - Math.floor(d);
  const fi = f * N;
  const i0 = Math.floor(fi) % N, i1 = (i0 + 1) % N, k = fi - Math.floor(fi);
  const a = RS.samples[i0], b = RS.samples[i1];
  const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
  const n2 = RS.samples[(i0 + 4) % N], n0 = RS.samples[(i0 - 4 + N) % N];
  const dx = n2[0] - n0[0], dy = n2[1] - n0[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  return { x: x + nx * lane * 7, y: y + ny * lane * 7, ang: Math.atan2(dy, dx) * 180 / Math.PI };
}

// ─────────────────────────────────────────────────────────────
//  TIMING TOWER
// ─────────────────────────────────────────────────────────────
// Tinggi baris live timing — lebih rapat di HP mode landscape (selaras dengan race.css).
const COMPACT_MQ = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
const rowH = () => (COMPACT_MQ.matches ? 25 : 31);
COMPACT_MQ.addEventListener?.('change', () => {
  const list = document.getElementById('tower-list');
  if (!RS.riders || !list.children.length) return;
  list.style.height = `${RS.riders.length * rowH()}px`;
  updateTower();
});
function buildTower() {
  const list = document.getElementById('tower-list');
  list.innerHTML = '';
  list.style.height = `${RS.riders.length * rowH()}px`;
  RS.riders.forEach(rr => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'tw-row' + (rr.isPlayer ? ' tw-me' : '') + (RS.session !== 'quali' && rr.id === RS.rivalId ? ' tw-rival' : '');
    row.onclick = () => setFollow(RS.followId === rr.id ? null : rr.id);
    row.id = `tw-${rr.id}`;
    row.innerHTML = `
      <span class="tw-pos"></span>
      <span class="tw-bar" style="background:${team.color}"></span>
      <span class="tw-num" style="color:${team.color}">${rr.number}</span>
      <span class="tw-name"><i class="tw-strat"></i>${rr.isPlayer ? '★ ' : ''}${esc(surname(rr.name)).toUpperCase()}</span>
      <span class="tw-chg"></span>
      <span class="tw-gap"></span>`;
    list.appendChild(row);
  });
}

function gapSeconds(rr, ref) {
  // selisih waktu (dalam detik tampilan) antara rr dan ref (ref di depan)
  if (rr.finished && ref.finished) return (rr.finishT - ref.finishT) * RS.scale;
  if (ref.finished) return ((RS.laps - rr.d) / (rr.baseV) + (RS.t - ref.finishT)) * RS.scale;
  return (ref.d - rr.d) / ref.baseV * RS.scale;
}

function updateTower() {
  if (RS.session === 'quali') return updateTowerQuali();
  const leader = riderRS(RS.order[0]);
  RS.order.forEach((id, i) => {
    const rr = riderRS(id);
    const row = document.getElementById(`tw-${id}`);
    row.style.transform = `translateY(${i * rowH()}px)`;
    row.querySelector('.tw-pos').textContent = rr.crashed ? 'DNF' : (i + 1);
    let gap;
    if (rr.crashed) gap = `<span class="tw-dnf">💥 CRASH</span>`;
    else if (!RS.started) gap = `<span class="tw-dim">P${rr.grid} grid</span>`;
    else if (i === 0) gap = rr.finished ? '🏁 WIN' : `L${Math.min(RS.laps, Math.max(1, Math.floor(rr.d) + 1))}`;
    else {
      const ref = RS.gapMode === 'gap' ? leader : riderRS(RS.order[i - 1]);
      const s = gapSeconds(rr, ref);
      gap = (rr.finished ? '🏁 ' : '') + '+' + s.toFixed(s < 10 ? 3 : 1);
    }
    row.querySelector('.tw-gap').innerHTML = gap;
    const chg = row.querySelector('.tw-chg');
    const delta = rr.grid - (i + 1);
    if (!RS.started || rr.crashed) chg.innerHTML = '';
    else chg.innerHTML = delta > 0 ? `<span class="pos-gain">▲${delta}</span>` : delta < 0 ? `<span class="pos-loss">▼${-delta}</span>` : '<span class="pos-same">–</span>';
    // ikon strategi (Normal tidak ditampilkan) + peringatan ban
    const st = row.querySelector('.tw-strat');
    const mixed = RS.W && (RS.W.type === 'rain' || RS.W.type === 'drying');
    const icon = !RS.started || rr.crashed || rr.finished ? '' : rr.pit ? '🔧' : rr.tyre < TYRE_LOW ? '⚠️'
      : mixed && rr.tyreType === 'rain' ? '🌧️' : rr.strat !== 'normal' ? STRATEGIES[rr.strat].icon : '';
    if (st.textContent !== icon) { st.textContent = icon; st.title = icon === '🔧' ? 'Di pit lane' : icon === '🌧️' ? 'Motor ban hujan' : icon ? (rr.tyre < TYRE_LOW ? `Ban ${Math.round(rr.tyre)}%` : STRATEGIES[rr.strat].label) : ''; }
    row.classList.toggle('tw-out', rr.crashed);
    row.classList.toggle('tw-fin', rr.finished);
    if (rr.flash > 0) { row.classList.add(rr.flashUp ? 'flash-up' : 'flash-down'); }
    else row.classList.remove('flash-up', 'flash-down');
  });
}

function riderRS(id) { return RS.riders.find(r => r.id === id); }

// ─────────────────────────────────────────────────────────────
//  "ME" CARD
// ─────────────────────────────────────────────────────────────
// Pembalap yang ditampilkan di kartu: yang diikuti, lalu pemain, lalu pemimpin balapan.
function cardRider() {
  return riderRS(RS.followId) || RS.riders.find(r => r.isPlayer) || riderRS(RS.order[0]);
}

function buildFollowSelect() {
  const sel = document.getElementById('follow-select');
  const list = [...RS.riders].sort((a, b) => (b.isPlayer - a.isPlayer) || a.number - b.number);
  sel.innerHTML = `<option value="">Kamera penuh</option>` + list.map(r =>
    `<option value="${r.id}">${r.isPlayer ? '★ ' : ''}#${r.number} ${esc(surname(r.name))} · ${teamOf(r.teamId).short || teamOf(r.teamId).name}</option>`).join('');
  sel.value = '';
}

function setFollow(id) {
  const r = riderRS(id);
  RS.followId = r ? r.id : null;
  if (r) RS.lastFollowId = r.id;
  RS.focus = !!r;
  document.getElementById('follow-select').value = r ? String(r.id) : '';
  document.querySelectorAll('.tw-row').forEach(row => row.classList.toggle('tw-follow', !!r && row.id === `tw-${r.id}`));
  updateMeCard();
}

function updateMeCard() {
  updateFollowTagContent();
  const me = cardRider();
  if (!me) return;
  if (RS.session === 'quali') return updateMeCardQuali(me);
  const team = teamOf(me.teamId);
  const idx = RS.order.indexOf(me.id);
  const ahead = idx > 0 ? riderRS(RS.order[idx - 1]) : null;
  const behind = idx < RS.order.length - 1 ? riderRS(RS.order[idx + 1]) : null;
  const behindOk = behind && !behind.crashed;
  let status = '';
  if (me.crashed) status = '<span class="tw-dnf">💥 CRASH — DNF</span>';
  else if (me.finished) status = `🏁 FINISH P${idx + 1}`;
  else if (!RS.started) status = `Start P${me.grid}`;
  else {
    const gA = ahead && !ahead.crashed ? gapSeconds(me, ahead) : null;
    const gB = behindOk ? gapSeconds(behind, me) : null;
    if (gA !== null && gA < 0.35) status = `⚔️ DUEL dengan ${esc(surname(ahead.name))}!`;
    else if (gB !== null && gB < 0.35) status = `🛡️ Bertahan dari ${esc(surname(behind.name))}`;
    else status = 'Ritme stabil';
  }
  const fmtG = (a, b) => { if (!a || !b || a.crashed || b.crashed) return '—'; return gapSeconds(a, b).toFixed(3); };
  document.getElementById('me-card').innerHTML = `
    <div class="me-head" style="--tc:${team.color}">
      <div class="me-num" style="background:${team.color};color:${textOn(team.color)}">${me.number}</div>
      <div class="me-id"><div class="me-name">${me.isPlayer ? '★' : '🎯'} ${esc(me.name)}</div><div class="me-team">${team.name}</div></div>
      <div class="me-pos">${me.crashed ? 'DNF' : 'P' + (idx + 1)}</div>
    </div>
    <div class="me-status">${status}<span class="me-strat">${STRATEGIES[me.strat].icon} ${STRATEGIES[me.strat].label} · 🛞 ${Math.round(me.tyre)}%</span></div>
    <div class="me-grid">
      <div><label>Depan</label><b>${ahead ? esc(surname(ahead.name)) : '—'}</b><span>${ahead ? '-' + fmtG(me, ahead) : ''}</span></div>
      <div><label>Belakang</label><b>${behind ? esc(surname(behind.name)) : '—'}</b><span>${behind ? '+' + fmtG(behind, me) : ''}</span></div>
      <div><label>Lap terakhir</label><b>${me.lastLap ? fmtTime(me.lastLap * RS.scale) : '—'}</b></div>
      <div><label>Lap terbaik</label><b>${isFinite(me.bestLap) ? fmtTime(me.bestLap * RS.scale) : '—'}</b></div>
    </div>`;
  updateStratUI();
}

// ─────────────────────────────────────────────────────────────
//  COMMENTARY
// ─────────────────────────────────────────────────────────────
function addLog(msg, type = '') {
  const log = document.getElementById('race-log');
  const e = document.createElement('div');
  e.className = `log-entry ${type}`;
  const lap = Math.max(0, Math.min(RS.laps, Math.floor(riderRS(RS.order[0])?.d ?? 0) + 1));
  e.innerHTML = `<span class="log-lap">${RS.session === 'quali' ? 'Q' : 'L' + (RS.started ? lap : 0)}</span> ${msg}`;
  log.insertBefore(e, log.firstChild);
  while (log.children.length > 80) log.removeChild(log.lastChild);
}
const nm = (rr) => `<b${rr.isPlayer ? ' class="me-txt"' : ''}>${esc(surname(rr.name))}</b>`;

// ─────────────────────────────────────────────────────────────
//  SPEED CONTROL
// ─────────────────────────────────────────────────────────────
function setSpeed(s) {
  if (s !== 0) RS.prevSpeed = s;
  RS.speed = s;
  document.querySelectorAll('.spd-btn[data-speed]').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === s));
}

// ─────────────────────────────────────────────────────────────
//  START LIGHTS
// ─────────────────────────────────────────────────────────────
function runStartLights() {
  const box = document.getElementById('start-lights');
  const lights = box.querySelectorAll('.lights-row span');
  const txt = document.getElementById('lights-text');
  lights.forEach(l => l.classList.remove('on'));
  txt.textContent = 'BERSIAP…';
  box.classList.remove('hidden');
  let i = 0;
  AUDIO.raceStart(RS.cls);
  const iv = setInterval(() => {
    if (i < 5) { lights[i].classList.add('on'); i++; AUDIO.play('light'); return; }
    clearInterval(iv);
    setTimeout(() => {
      lights.forEach(l => l.classList.remove('on'));
      txt.textContent = 'GO! GO! GO!';
      RS.started = true; AUDIO.play('go');
      addLog('🟢 Lampu padam — balapan dimulai!', 'log-lap');
      setTimeout(() => box.classList.add('hidden'), 700);
    }, randInt(300, 1100));
  }, 550);
  RS.running = true;
  RS.lastTs = performance.now();
  RS.raf = requestAnimationFrame(loop);
}

// ─────────────────────────────────────────────────────────────
//  MAIN LOOP
// ─────────────────────────────────────────────────────────────
function loop(ts) {
  if (!RS.running) return;
  const dtReal = Math.min(0.1, (ts - RS.lastTs) / 1000);
  RS.lastTs = ts;
  if (RS.started && !RS.done && RS.speed > 0) {
    let simDt = dtReal * RS.speed;
    const step = RS.session === 'quali' ? qualiStep : simStep;
    while (simDt > 1e-6) { const st = Math.min(SUBSTEP, simDt); step(st, true); simDt -= st; if (RS.done) break; }
  }
  renderFrame(false, dtReal);
  AUDIO.update(dtReal);
  if (ts - RS.lastTowerUpdate > 120) { updateTower(); updateMeCard(); RS.lastTowerUpdate = ts; document.getElementById('race-clock').textContent = fmtClock(RS.t * RS.scale); }
  RS.raf = requestAnimationFrame(loop);
}
function fmtClock(s) { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; }

function simStep(dt, verbose) {
  RS.t += dt;
  const T = RS.t;
  const raceDur = RS.laps * SIM_LAP;
  weatherStep(dt, verbose);
  // pembalap di pit lane bergerak sendiri (batas kecepatan, berhenti di garasi tim)
  for (const r of RS.riders) if (r.pit && !r.crashed && !r.finished) advanceRider(r, pitMove(r, dt, verbose), dt, T, verbose);
  // urutan berdasarkan jarak (untuk blocking & slipstream); pembalap di pit lane tidak ikut
  const active = RS.riders.filter(r => !r.crashed && !r.finished && !r.pit).sort((a, b) => b.d - a.d);

  for (let i = 0; i < active.length; i++) {
    const r = active[i];
    // noise performa yang halus (Ornstein–Uhlenbeck)
    r.noise += (-r.noise * 0.6 * dt) + gauss() * 0.0045 * Math.sqrt(dt);
    let v = r.baseV * (1 + r.noise);
    if (!r.isPlayer && T >= r.nextDecide) aiDecide(r, i > 0 ? active[i - 1] : null, active[i + 1] || null, T, verbose);
    const S = stratOf(r);
    v *= (1 + (S.pace - tyrePenalty(r)) * PERF_K) * gripFactor(r);
    const risk = wetRisk(r);

    // start: reaksi + akselerasi
    if (T < r.reaction) v = 0;
    else if (T < r.reaction + 3) v *= 0.35 + 0.65 * ((T - r.reaction) / 3);

    // kesalahan kecil (melebar)
    if (r.mistakeT > 0) { r.mistakeT -= dt; v *= 0.55; }
    else if (T > 4 && Math.random() < r.mistakeRate * S.mistake * (r.tyre < 15 ? 1.6 : 1) * (1 + RS.wet) / raceDur * dt) {
      r.mistakeT = rand(0.5, 1.4);
      if (verbose && (r.isPlayer || r.rank <= 6)) addLog(`😬 ${nm(r)} melebar di tikungan, kehilangan waktu!`, 'log-warn');
    }

    // interaksi dengan motor di depan
    const ahead = i > 0 ? active[i - 1] : null;
    if (ahead && T > 2) {
      const gap = ahead.d - r.d;
      if (gap < 0.012) v *= 1.0025;                      // slipstream
      if (gap < 0.0028) {
        const vAhead = ahead.baseV * (1 + ahead.noise) * (ahead.mistakeT > 0 ? 0.55 : 1);
        if (v > vAhead && r.passing <= 0) {
          // coba menyalip
          const rate = clamp(0.35 + (r.skill - ahead.skill) * 0.04 + (v / vAhead - 1) * 60, 0.08, 2.2) * S.attack / stratOf(ahead).defend * (RS.circuit.pass || 1)
            * (1 + (r.attr?.overtake || 0) * 0.05);         // atribut menyalip
          if (Math.random() < rate * dt) r.passing = 1.2;
          else v = Math.min(v, vAhead * 1.0004);          // tertahan di belakang — duel!
        }
        // risiko crash saat bertarung ketat
        if (Math.random() < r.crashRate * S.crash * risk / raceDur * dt * 1.5) { crashRider(r, verbose); continue; }
      }
    }
    // tidak boleh "menembus" motor di depan kecuali sedang menyalip
    if (ahead && r.passing <= 0 && ahead.d - r.d < 0.0028) {
      const maxD = ahead.d - 0.0007;
      if (r.d + v * dt > maxD) v = Math.max(0, (maxD - r.d) / dt);
    }
    if (r.passing > 0) r.passing -= dt;

    // crash acak
    if (T > 3 && Math.random() < r.crashRate * S.crash * risk / raceDur * dt) { crashRider(r, verbose); continue; }

    // lane drift supaya rombongan tidak menumpuk satu titik
    if (Math.random() < dt * 0.5) r.laneT = rand(-1.2, 1.2);
    r.lane += (r.laneT - r.lane) * Math.min(1, dt * 1.5);

    const prevD = r.d;
    advanceRider(r, v, dt, T, verbose);
    // masuk pit lane (flag-to-flag) saat mencapai jalur masuk sebelum garis finis
    if (r.pitReq && !r.finished && RS.pit) {
      const k = Math.floor(prevD) + 1, E = k + RS.pit.inD;
      if (prevD < E && r.d >= E && k < RS.laps) enterPitLane(r, k, verbose, `🔧 ${nm(r)} masuk pit lane menuju garasi ${teamOf(r.teamId).name}.`);
    }
  }

  // ── urutan baru ──
  const prevOrder = RS.order.slice();
  RS.order = [...RS.riders].sort((a, b) => {
    if (a.crashed !== b.crashed) return a.crashed ? 1 : -1;
    if (a.crashed) return b.crashT - a.crashT;
    if (a.finished && b.finished) return a.finishT - b.finishT;
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    return b.d - a.d;
  }).map(r => r.id);

  RS.order.forEach((id, i) => {
    const r = riderRS(id);
    r.prevRank = r.rank; r.rank = i + 1;
    if (r.flash > 0) r.flash -= dt;
  });

  // ── deteksi overtake ──
  if (RS.started && T > 1.5) {
    for (let i = 0; i < RS.order.length - 1; i++) {
      const a = riderRS(RS.order[i]), b = riderRS(RS.order[i + 1]);
      if (a.crashed || b.crashed || a.finished || b.finished) continue;
      if (prevOrder.indexOf(a.id) > prevOrder.indexOf(b.id)) {
        a.flash = 1.2; a.flashUp = true; b.flash = 1.2; b.flashUp = false;
        const key = a.id + '-' + b.id;
        if (verbose && (i < 5 || a.isPlayer || b.isPlayer) && (!RS.passCooldown[key] || T - RS.passCooldown[key] > 6)) {
          RS.passCooldown[key] = T; RS.passCooldown[b.id + '-' + a.id] = T;
          const vsRival = (a.isPlayer && b.id === RS.rivalId) || (b.isPlayer && a.id === RS.rivalId);
          const msg = i === 0 ? `🏆 ${nm(a)} merebut <b>pimpinan</b> dari ${nm(b)}!`
            : `⚔️ ${nm(a)} menyalip ${nm(b)} untuk <b>P${i + 1}</b>` + (vsRival ? (a.isPlayer ? ' — <b>rival Anda tertinggal!</b>' : ' — <b>rival Anda lewat!</b>') : '');
          if ([a.id, b.id].includes(RS.followId) || a.isPlayer || b.isPlayer) AUDIO.play('whoosh');
          addLog(msg, a.isPlayer ? 'log-me' : b.isPlayer ? 'log-me-lost' : (i === 0 ? 'log-finish' : ''));
          if (i === 0) addMoment('lead', `🏆 ${esc(surname(a.name))} merebut pimpinan dari ${esc(surname(b.name))}`, [a.id, b.id]);
          else if (i < 3 || ((a.isPlayer || b.isPlayer) && vsRival))
            addMoment('duel', `⚔️ ${esc(surname(a.name))} menyalip ${esc(surname(b.name))} untuk P${i + 1}`, [a.isPlayer || a.id === RS.followId ? a.id : b.id, b.id]);
        }
      }
    }
  }

  // lap terakhir
  const leader = riderRS(RS.order[0]);
  if (verbose && !leader.finished && Math.floor(leader.d) === RS.laps - 1 && RS.lastLapAnnounced < RS.laps) {
    RS.lastLapAnnounced = RS.laps; addLog('🔔 <b>LAP TERAKHIR!</b>', 'log-lap'); AUDIO.play('bell');
  }

  recordStep();
  // selesai?
  if (RS.riders.every(r => r.finished || r.crashed)) {
    RS.done = true; snapshot();
    if (verbose) setTimeout(() => { if (RS.running) onRaceFinished(); }, 1500);
  }
}

// maju sejauh v·dt: keausan ban, catatan lap, finis
function advanceRider(r, v, dt, T, verbose) {
  const prevLap = Math.floor(r.d);
  r.d += v * dt;
  if (r.d > 0) wearTyre(r, v * dt, verbose);
  const newLap = Math.floor(r.d);
  if (newLap > prevLap && newLap >= 1) {
    const tx = T - (r.d - newLap) / Math.max(v, 1e-6);   // saat tepat melewati garis (interpolasi)
    const lt = tx - r.lapStart;
    r.lapStart = tx; r.lapsDone = newLap;
    RS.lapCount[newLap] = (RS.lapCount[newLap] || 0) + 1;
    (r.lapPos = r.lapPos || [])[newLap] = RS.lapCount[newLap];   // posisi saat melewati garis lap ini
    r.lastLap = lt;
    if (lt < r.bestLap) r.bestLap = lt;
    if (newLap >= 2 && lt < RS.fastest.time) {
      RS.fastest = { time: lt, id: r.id };
      if (verbose && T > SIM_LAP * 2.5 && checkLapRecord('race', RS.round, RS.cls, lt * RS.scale, r.id)) {
        addLog(`🏅 <b>REKOR LAP BARU</b> di ${RS.circuit.name}: ${nm(r)} ${fmtTime(lt * RS.scale)}!`, 'log-purple'); AUDIO.play('bell');
      }
      if (verbose && T > SIM_LAP * 2.5) addLog(`🟣 Lap tercepat: ${nm(r)} ${fmtTime(lt * RS.scale)}`, 'log-purple');
    }
    if (newLap >= RS.laps) finishRider(r, verbose);
  }
  if (newLap === 0 && prevLap < 0) r.lapStart = T; // melewati garis start pertama kali
}

// ─────────────────────────────────────────────────────────────
//  STRATEGI: ban, pilihan sebelum start & saat balapan
// ─────────────────────────────────────────────────────────────
function wearTyre(r, dist, verbose) {
  const S = stratOf(r);
  r.tyre = Math.max(0, r.tyre - dist / RS.laps * 100 * S.wear * (RS.circuit.wear || 1) * (1 - (r.attr?.tyre || 0) * 0.04) * wetWear(r));
  r.stratLaps[r.strat] = (r.stratLaps[r.strat] || 0) + dist;
  if (!verbose || !r.isPlayer) return;
  if (r.tyre < TYRE_LOW && r.tyreWarn < 1) { r.tyreWarn = 1; addLog('⚠️ Ban Anda mulai <b>kehilangan grip</b> — pertimbangkan strategi lain.', 'log-warn'); showToast('⚠️ Ban mulai habis!'); AUDIO.play('warn'); }
  if (r.tyre < 8 && r.tyreWarn < 2) { r.tyreWarn = 2; addLog('🛞 Ban Anda <b>habis</b>! Kecepatan turun drastis.', 'log-crash'); }
}

// Karakter pembalap AI (0 = sabar/hati-hati, 1 = sangat agresif), tetap per nama.
function riderAggression(r) {
  let h = 2166136261;
  for (const ch of r.name) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}

// Keputusan strategi pembalap AI — dievaluasi tiap ±0.6 detik simulasi.
function aiDecide(r, ahead, behind, T, verbose) {
  r.nextDecide = T + 0.5 + Math.random() * 0.3;
  if (!RS.started || T < 2) return;
  const left = clamp(1 - r.d / RS.laps, 0, 1);                       // sisa balapan (0..1)
  const toSec = (dd, ref) => dd / ref.baseV * RS.scale;               // jarak → detik
  const gapA = ahead ? toSec(ahead.d - r.d, r) : Infinity;
  const gapB = behind ? toSec(r.d - behind.d, behind) : Infinity;
  const tyreAtEnd = (id) => r.tyre - left * 100 * STRATEGIES[id].wear * (RS.circuit.wear || 1);
  const prev = r.strat;
  let s;
  if (r.tyre < 22 && left > 0.12) s = 'ban';                                         // ban kritis: selamatkan
  else if (left < 0.22 + r.aggr * 0.2 && tyreAtEnd('agresif') > 8 && (gapA < 1.2 || gapB < 0.6)) s = 'agresif'; // serangan akhir
  else if (r.rank === 1 && gapB > 2.5 && left < 0.6) s = 'aman';                     // memimpin jauh: amankan
  else if (left > 0.88 && r.aggr > 0.7) s = 'agresif';                               // tipe agresif: gas sejak start
  else if (r.aggr < 0.3 && left > 0.45) s = 'ban';                                   // tipe sabar: simpan ban dulu
  else s = tyreAtEnd('normal') < 22 ? 'ban' : 'normal';
  r.strat = s;
  if (!verbose || s === prev || T - r.lastMsgT < 8) return;
  const me = cardRider();
  const relevant = r.rank <= 5 || Math.abs(r.rank - me.rank) <= 1;
  if (!relevant) return;
  if (s === 'agresif' && left < 0.45) { r.lastMsgT = T; addLog(`🔥 ${nm(r)} mulai <b>menyerang</b>!`, Math.abs(r.rank - me.rank) <= 1 ? 'log-warn' : ''); }
  else if (s === 'ban' && r.tyre < 30) { r.lastMsgT = T; addLog(`🛞 Ban ${nm(r)} mulai habis, ia memperlambat tempo.`); }
  else if (s === 'aman' && r.rank === 1) { r.lastMsgT = T; addLog(`🛡️ ${nm(r)} mengamankan keunggulannya di depan.`); }
}

function setStrategy(id, fromRace = true) {
  if (!STRATEGIES[id]) return;
  const me = RS.riders.find(r => r.isPlayer);
  if (!me || me.strat === id) { updateStratUI(); return; }
  me.strat = id;
  CS.strategy = id; // jadi pilihan awal di balapan berikutnya
  const S = STRATEGIES[id];
  if (fromRace && RS.started && !me.finished && !me.crashed) addLog(`📻 Strategi diubah: <b>${S.icon} ${S.label}</b>`, 'log-me');
  updateStratUI();
}

function buildStrategyPicker() {
  const me = RS.riders.find(r => r.isPlayer);
  const box = document.getElementById('qual-strat');
  box.innerHTML = `<div class="strat-pick-title">📻 STRATEGI BALAPAN <span>— bisa diganti kapan saja selama balapan</span></div>
    <div class="strat-cards">${STRAT_IDS.map(id => {
      const S = STRATEGIES[id];
      return `<button class="strat-card ${me.strat === id ? 'active' : ''}" data-strat="${id}">
        <div class="sc-head"><span class="sc-icon">${S.icon}</span><b>${S.label}</b></div>
        <ul>${S.plus.map(t => `<li class="sc-plus">${t}</li>`).join('')}${S.minus.map(t => `<li class="sc-minus">${t}</li>`).join('')}</ul>
      </button>`;
    }).join('')}</div>`;
  box.querySelectorAll('.strat-card').forEach(b => b.onclick = () => {
    setStrategy(b.dataset.strat, false);
    box.querySelectorAll('.strat-card').forEach(x => x.classList.toggle('active', x === b));
  });
  // setelan motor
  const setupBox = document.createElement('div');
  setupBox.className = 'setup-pick';
  setupBox.innerHTML = `<div class="strat-pick-title">🔧 SETELAN MOTOR <span>— ${profileText(circuitProfile(RS.round))}</span></div>
    <div class="setup-cards">${Object.entries(SETUPS).map(([id, S]) => `<button class="setup-card ${me.setup === id ? 'active' : ''}" data-setup="${id}">
      <b>${S.icon} ${S.label}</b><small>${S.desc}</small></button>`).join('')}</div>`;
  box.appendChild(setupBox);
  setupBox.querySelectorAll('.setup-card').forEach(b => b.onclick = () => {
    CS.setup = b.dataset.setup; me.setup = CS.setup;
    const perf = racePerf(riderOf(me.id), RS.round, { setup: me.setup });
    me.baseV = 1 / (SIM_LAP * (1 + (95 - perf - me.form) * PERF_K));
    setupBox.querySelectorAll('.setup-card').forEach(x => x.classList.toggle('active', x === b));
  });
}

function profileText(P) {
  const str = P.straight > 0.6 ? 'banyak lurus panjang' : P.straight < 0.4 ? 'sedikit lurus, berliku' : 'lurus & tikungan seimbang';
  const brk = P.brake > 0.55 ? 'pengereman keras' : P.brake < 0.3 ? 'tikungan mengalir' : 'tikungan campuran';
  return `${str} · ${brk}`;
}

function buildStrategyBar() {
  const bar = document.getElementById('strat-bar');
  bar.innerHTML = STRAT_IDS.map(id => {
    const S = STRATEGIES[id];
    return `<button class="strat-btn strat-${id}" data-strat="${id}" title="${S.label} (${S.key})"><span>${S.icon}</span><em>${S.label}</em></button>`;
  }).join('') + `<div class="tyre-gauge" title="Kondisi ban"><span class="tyre-ico">🛞</span><div class="tyre-track"><div class="tyre-fill" id="tyre-fill"></div></div><b id="tyre-pct">100%</b></div>`;
  bar.querySelectorAll('.strat-btn').forEach(b => b.onclick = () => setStrategy(b.dataset.strat));
}

function updateStratUI() {
  const me = RS.riders.find(r => r.isPlayer);
  if (!me) return;
  document.querySelectorAll('#strat-bar .strat-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.strat === me.strat);
    b.disabled = me.crashed || me.finished;
  });
  const fill = document.getElementById('tyre-fill'), pct = document.getElementById('tyre-pct');
  if (!fill) return;
  const t = Math.round(me.tyre);
  fill.style.width = `${t}%`;
  fill.style.background = t >= 50 ? '#4cdf7a' : t >= TYRE_LOW ? '#ffb703' : '#ff4d4d';
  pct.textContent = `${t}%`;
  pct.classList.toggle('tyre-bad', t < TYRE_LOW);
}

function crashRider(r, verbose) {
  r.crashed = true; r.crashT = RS.t;
  if (verbose) {
    AUDIO.play('crash', r.isPlayer || r.id === RS.followId);
    addMoment('crash', `💥 ${esc(surname(r.name))} crash${r.rank ? ` dari P${r.rank}` : ''}`, [r.id]);
    addLog(`💥 ${nm(r)} <b>CRASH!</b> Balapan selesai baginya.`, 'log-crash');
    const p = trackPoint(r.vd ?? r.d, r.vl ?? r.lane);
    const svg = document.getElementById('track-svg');
    const boom = svgEl('g', { class: 'crash-mark', transform: `translate(${p.x},${p.y})` }, svg);
    svgEl('circle', { r: 14, class: 'crash-ring' }, boom);
    const t = svgEl('text', { class: 'crash-x', y: 4 }, boom); t.textContent = '✕';
    setTimeout(() => boom.remove(), 6000);
    if (r.isPlayer) showToast('💥 Pembalap Anda crash!');
    else if (r.id === RS.followId) showToast(`💥 ${surname(r.name)} crash!`);
  }
}

function finishRider(r, verbose) {
  r.finished = true; r.finishT = RS.t; r.d = RS.laps;
  RS.finishedCount++;
  if (RS.finishedCount === 1) {
    RS.winnerTime = RS.t;
    if (verbose) { addLog(`🏁 ${nm(r)} <b>MEMENANGKAN</b> balapan!`, 'log-finish'); AUDIO.play('finish'); addMoment('finish', `🏁 ${esc(surname(r.name))} melintasi garis finis sebagai pemenang`, [r.id]); }
  } else if (verbose && r.isPlayer) {
    addLog(`🏁 ${nm(r)} finis di posisi <b>P${RS.finishedCount}</b>`, 'log-me');
  }
}

// ─────────────────────────────────────────────────────────────
//  RENDER FRAME
// ─────────────────────────────────────────────────────────────
function renderFrame(force, dtReal = 0.016) {
  layoutRiders(dtReal, force);
  RS.riders.forEach(r => {
    const g = document.getElementById(`rider-${r.id}`);
    if (!g) return;
    if (r.crashed) { g.style.opacity = '0'; return; }
    const quali = RS.session === 'quali';
    if (quali) g.style.opacity = r.home ? '0.6' : r.waiting ? '0.85' : '';
    else if (r.finished && RS.t - r.finishT > 2.5) { g.style.opacity = '0.25'; }
    const p = trackPoint(r.finished && !quali ? r.d + (RS.t - r.finishT) * r.baseV * 0.4 : (r.vd ?? r.d), r.vl ?? r.lane);
    const small = r.pit || r.waiting || r.home;            // di pit lane / garasi: digambar lebih kecil
    g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})${small ? ' scale(0.72)' : ''}`);
  });
  // kamera
  const svg = document.getElementById('track-svg');
  let target = { x: 0, y: 0, w: 1000, h: 600 };
  const fol = riderRS(RS.followId);
  if (RS.focus && fol) {
    const p = trackPoint(fol.finished && RS.session !== 'quali' ? fol.d + (RS.t - fol.finishT) * fol.baseV * 0.4 : (fol.vd ?? fol.d), fol.vl ?? fol.lane);
    target = { x: p.x - 260, y: p.y - 156, w: 520, h: 312 };
  }
  // penanda pembalap yang diikuti
  const mark = document.getElementById('follow-mark');
  if (mark) {
    if (fol && !fol.crashed && !fol.isPlayer) {
      const p = trackPoint(fol.finished && RS.session !== 'quali' ? fol.d + (RS.t - fol.finishT) * fol.baseV * 0.4 : (fol.vd ?? fol.d), fol.vl ?? fol.lane);
      mark.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`); mark.style.display = '';
    } else mark.style.display = 'none';
  }
  const k = force ? 1 : Math.min(1, dtReal * 4);
  for (const key of ['x', 'y', 'w', 'h']) RS.view[key] += (target[key] - RS.view[key]) * k;
  svg.setAttribute('viewBox', `${RS.view.x.toFixed(1)} ${RS.view.y.toFixed(1)} ${RS.view.w.toFixed(1)} ${RS.view.h.toFixed(1)}`);
  const leader = riderRS(RS.order[0]);
  document.getElementById('race-lap').textContent = RS.started ? Math.min(RS.laps, Math.max(1, Math.floor(leader.d) + 1)) : 0;
  positionFollowTag();
}

// ─────────────────────────────────────────────────────────────
//  SKIP / FINISH
// ─────────────────────────────────────────────────────────────
function skipRace() {
  if (RS.done) return;
  if (RS.session === 'quali') { skipQuali(); return; }
  if (!RS.started) { RS.started = true; document.getElementById('start-lights').classList.add('hidden'); }
  let guard = 0;
  AUDIO.raceStop();
  while (!RS.done && guard++ < 200000) simStep(SUBSTEP, false);
  addLog('⏭ Balapan disimulasikan sampai selesai.', 'log-lap');
  updateTower(); updateMeCard(); renderFrame(true);
  onRaceFinished();
}

function onRaceFinished() {
  if (RS.resultShown === RS.round + '-' + CS.season) return;
  RS.resultShown = RS.round + '-' + CS.season;
  setSpeed(1);
  const finishers = RS.order.map(riderRS).filter(r => !r.crashed);
  const dnfs = RS.order.map(riderRS).filter(r => r.crashed);
  const gridOf = {}; RS.riders.forEach(r => { gridOf[r.id] = r.grid; });
  awardRace(RS.cls, RS.round, finishers.map(r => r.id), dnfs.map(r => r.id), gridOf, RS.fastest.id);
  if (RS.fastest.id != null) checkLapRecord('race', RS.round, RS.cls, RS.fastest.time * RS.scale, RS.fastest.id);
  if (RS.riders.some(r => r.isPlayer)) checkRaceAchievements(RS.cls, RS.round, finishers, RS.fastest.id);
  CLASS_IDS.filter(c => c !== RS.cls).forEach(c => quickRace(c, RS.round)); // kelas lain di latar belakang
  finishRoundBookkeeping(RS.round);
  saveGame();
  showResult(finishers, dnfs);
}

function showResult(finishers, dnfs) {
  document.getElementById('result-circuit').textContent = `Ronde ${RS.round + 1} — ${RS.circuit.name} (${RS.circuit.country})`;
  // podium
  const pod = document.getElementById('result-podium'); pod.innerHTML = '';
  const top3 = finishers.slice(0, 3);
  [[top3[1], 'p2', 2], [top3[0], 'p1', 1], [top3[2], 'p3', 3]].forEach(([rr, cls, n]) => {
    if (!rr) return;
    const team = teamOf(rr.teamId);
    const it = document.createElement('div'); it.className = 'podium-item' + (rr.isPlayer ? ' podium-me' : '');
    it.innerHTML = `<div class="podium-token" style="background:${team.color};color:${textOn(team.color)}">${rr.number}</div>
      <div class="podium-name">${esc(surname(rr.name))}</div><div class="podium-block ${cls}">${n}</div>`;
    pod.appendChild(it);
  });
  // my summary
  // ringkasan: pemain (karier), atau pembalap yang diikuti / pemenang (menonton)
  const me = RS.riders.find(r => r.isPlayer) || riderRS(RS.followId) || finishers[0] || RS.riders[0];
  const myPos = finishers.indexOf(me);
  const myR = riderOf(me.id);
  const champPos = standings(RS.cls).indexOf(myR) + 1;
  const tag = me.isPlayer ? '⭐' : '🎯';
  document.getElementById('result-my-summary').innerHTML = myPos < 0
    ? `${tag} ${esc(me.name)}: <b class="pos-loss">DNF (crash)</b> · Start P${me.grid} · Klasemen P${champPos} (${myR.pts} poin)`
    : `${tag} ${esc(me.name)}: finis <b>P${myPos + 1}</b> dari start P${me.grid} ${deltaHtml(me.grid - (myPos + 1))} · +${POINTS[myPos] || 0} poin · Klasemen <b>P${champPos}</b> (${myR.pts} poin)`;
  const used = Object.entries(me.stratLaps || {}).filter(([, d]) => d > 0.05);
  const tot = used.reduce((t, [, d]) => t + d, 0);
  if (me.isPlayer && RS.rivalId) {
    const rv = riderOf(RS.rivalId), o = h2h(myR, rv), rp = finishers.findIndex(x => x.id === RS.rivalId);
    document.getElementById('result-my-summary').innerHTML += `<div class="strat-recap">⚔️ Rival ${esc(surname(rv.name))}: ${rp < 0 ? 'DNF' : 'P' + (rp + 1)} · head-to-head musim ini <b>${o.a}–${o.b}</b> · poin ${o.ptsA}–${o.ptsB}</div>`;
  }
  document.getElementById('result-my-summary').innerHTML += injuryNewsHtml(RS.round, RS.cls);
  if (tot > 0) document.getElementById('result-my-summary').innerHTML += `<div class="strat-recap">📻 Strategi: ${used.sort((a, b) => b[1] - a[1]).map(([id, d]) => `${STRATEGIES[id].icon} ${STRATEGIES[id].label} ${Math.round(d / tot * 100)}%`).join(' · ')} · 🛞 ban tersisa <b>${Math.round(me.tyre)}%</b></div>`;
  // list
  const list = document.getElementById('result-list'); list.innerHTML = '';
  const win = finishers[0];
  finishers.forEach((rr, i) => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'res-row rider-link' + (rr.isPlayer ? ' res-me' : ''); row.dataset.rider = rr.id;
    const gap = i === 0 ? fmtClock(rr.finishT * RS.scale) : '+' + ((rr.finishT - win.finishT) * RS.scale).toFixed(3);
    row.innerHTML = `
      <div class="res-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${rr.number}</div>
      <div class="res-name">${flagHtml(riderOf(rr.id)?.nat)}${esc(rr.name)}${rr.isPlayer ? ' <span class="me-tag">ANDA</span>' : ''}${RS.fastest.id === rr.id ? ' <span class="fl-tag">FL</span>' : ''}<small>${team.name}</small></div>
      <div class="res-time">${gap}</div>
      <div class="res-gap">P${rr.grid} ${deltaHtml(rr.grid - (i + 1))}</div>
      <div class="res-pts">${POINTS[i] ? '+' + POINTS[i] : ''}</div>`;
    list.appendChild(row);
  });
  dnfs.forEach(rr => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'res-row res-dnf rider-link' + (rr.isPlayer ? ' res-me' : ''); row.dataset.rider = rr.id;
    row.innerHTML = `<div class="res-pos">DNF</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${rr.number}</div>
      <div class="res-name">${flagHtml(riderOf(rr.id)?.nat)}${esc(rr.name)}<small>${team.name}</small></div>
      <div class="res-time pos-loss">CRASH</div><div class="res-gap">P${rr.grid}</div><div class="res-pts"></div>`;
    list.appendChild(row);
  });
  const last = CS.currentRound >= TOTAL_ROUNDS;
  document.getElementById('next-circuit-btn').textContent = last ? '🏆 HASIL AKHIR MUSIM' : `🏁 BERIKUTNYA: ${CIRCUITS[CS.currentRound].name.toUpperCase()}`;
  buildLapChart(finishers, dnfs);
  setResultTab('list');
  document.getElementById('result-overlay').classList.remove('hidden');
}

// ─────────────────────────────────────────────────────────────
//  GRAFIK POSISI PER LAP (layar hasil)
// ─────────────────────────────────────────────────────────────
function setResultTab(tab) {
  document.querySelectorAll('#result-overlay .res-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('result-list').classList.toggle('hidden', tab !== 'list');
  document.getElementById('result-chart').classList.toggle('hidden', tab !== 'chart');
  document.getElementById('result-moments').classList.toggle('hidden', tab !== 'moments');
  if (tab === 'moments') renderMoments();
}

function buildLapChart(finishers, dnfs) {
  const box = document.getElementById('result-chart');
  const riders = [...finishers, ...dnfs], N = riders.length, L = RS.laps;
  const ROW = 18, TOP = 26, LEFT = 46, RIGHT = 150, BOTTOM = 10;
  const W = Math.max(640, LEFT + RIGHT + L * 34), H = TOP + N * ROW + BOTTOM;
  const x = (lap) => LEFT + (lap / L) * (W - LEFT - RIGHT);
  const y = (pos) => TOP + (pos - 0.5) * ROW;
  const teamSeen = {};
  let g = '';
  // garis bantu posisi & lap
  for (let p = 1; p <= N; p++) g += `<line class="lc-grid" x1="${x(0)}" x2="${x(L)}" y1="${y(p)}" y2="${y(p)}"/><text class="lc-axis" x="${x(0) - 30}" y="${y(p) + 4}">P${p}</text>`;
  const every = L <= 12 ? 1 : L <= 24 ? 2 : 5;
  for (let l = 0; l <= L; l++) {
    if (l % every && l !== L) continue;
    g += `<line class="lc-grid lc-v" x1="${x(l)}" x2="${x(l)}" y1="${TOP - 6}" y2="${H - BOTTOM}"/><text class="lc-axis lc-lap" x="${x(l)}" y="${TOP - 10}">${l === 0 ? 'GRID' : l === L ? '🏁' : 'L' + l}</text>`;
  }
  // garis tiap pembalap
  const lines = riders.map(r => {
    const t = teamOf(r.teamId), dash = teamSeen[t.id] ? ' stroke-dasharray="7 4"' : ''; teamSeen[t.id] = true;
    const pts = [[0, r.grid]];
    (r.lapPos || []).forEach((p, l) => { if (l > 0 && p) pts.push([l, p]); });
    const path = pts.map(([l, p]) => `${x(l).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
    const [ll, lp] = pts[pts.length - 1];
    const end = r.crashed
      ? `<text class="lc-crash" x="${x(ll) + 8}" y="${y(lp) + 4}" fill="${t.color}">✕ ${esc(surname(r.name))}</text>`
      : `<g class="lc-label" transform="translate(${x(L) + 8},${y(lp)})"><rect x="0" y="-8" width="20" height="16" rx="3" fill="${t.color}"/>
          <text x="10" y="4" class="lc-num" fill="${textOn(t.color)}">${r.number}</text><text x="26" y="4" class="lc-name">${esc(surname(r.name)).toUpperCase()}</text></g>`;
    return `<g class="lc-rider${r.isPlayer ? ' lc-me' : ''}" data-id="${r.id}" style="--tc:${t.color}">
      <polyline points="${path}" fill="none" stroke="${t.color}"${dash} class="lc-line"/>
      <polyline points="${path}" fill="none" class="lc-hit"/>
      ${pts.map(([l, p]) => `<circle cx="${x(l).toFixed(1)}" cy="${y(p).toFixed(1)}" r="2.6" fill="${t.color}" class="lc-dot"/>`).join('')}
      ${end}</g>`;
  });
  box.innerHTML = `<div class="lc-hint">Ketuk garis atau nama pembalap untuk menyorot · garis putus-putus = pembalap kedua dalam satu tim · ✕ = crash</div>
    <div class="lc-scroll"><svg class="lap-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}${lines.join('')}</svg></div>`;
  const svg = box.querySelector('svg');
  const sel = new Set([RS.riders.find(r => r.isPlayer)?.id, RS.followId].filter(v => v != null));
  const paint = () => {
    svg.classList.toggle('has-sel', sel.size > 0);
    svg.querySelectorAll('.lc-rider').forEach(el => el.classList.toggle('sel', sel.has(Number(el.dataset.id))));
    svg.querySelectorAll('.lc-rider.sel').forEach(el => el.parentNode.appendChild(el));   // yang disorot di atas
  };
  svg.querySelectorAll('.lc-rider').forEach(el => el.addEventListener('click', () => {
    const id = Number(el.dataset.id); sel.has(id) ? sel.delete(id) : sel.add(id); paint();
  }));
  paint();
}
function deltaHtml(d) { return d > 0 ? `<span class="pos-gain">▲${d}</span>` : d < 0 ? `<span class="pos-loss">▼${-d}</span>` : `<span class="pos-same">●</span>`; }

// ─────────────────────────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────────────────────────
function showToast(msg) {
  document.getElementById('toast-notif')?.remove();
  const t = document.createElement('div'); t.id = 'toast-notif'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; }, 2200);
  setTimeout(() => t.remove(), 2600);
}

// ─────────────────────────────────────────────────────────────
//  EVENTS
// ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-new-game').onclick = () => { showScreen('setup-screen'); setSetupMode(SETUP_MODE); };
  document.querySelectorAll('#mode-pick .mode-btn').forEach(b => b.onclick = () => setSetupMode(b.dataset.mode));
  document.getElementById('btn-load-game').onclick = renderSavedGamesList;
  document.getElementById('btn-back-home').onclick = renderHome;
  ['my-name', 'my-number', 'my-nat', 'my-age'].forEach(id => document.getElementById(id).addEventListener('input', buildSetupUI));
  document.getElementById('start-btn').onclick = initNewCareer;

  document.querySelectorAll('.spd-btn[data-speed]').forEach(b => b.onclick = () => setSpeed(Number(b.dataset.speed)));
  document.getElementById('skip-btn').onclick = () => { if (RS.running && !RS.done && confirm('Lewati sisa balapan dan langsung ke hasil?')) skipRace(); };
  document.getElementById('follow-select').onchange = (e) => setFollow(e.target.value === '' ? null : Number(e.target.value));
  document.getElementById('gap-mode-btn').onclick = (e) => { RS.gapMode = RS.gapMode === 'gap' ? 'int' : 'gap'; e.currentTarget.textContent = RS.gapMode === 'gap' ? 'GAP' : 'INTERVAL'; updateTower(); };
  document.getElementById('qual-go-btn').onclick = () => {
    document.getElementById('qual-overlay').classList.add('hidden');
    if (RS.session === 'quali') { VIEW_CLS = RS.cls; startRound(RS.cls); } else runStartLights();
  };
  document.getElementById('qual-back-btn').onclick = () => { document.getElementById('qual-overlay').classList.add('hidden'); stopRaceLoop(); renderChampionshipScreen(); };
  document.getElementById('exit-btn').onclick = () => {
    const q = RS.session === 'quali';
    if (confirm(q ? 'Keluar ke klasemen? Sesi kualifikasi ini dibatalkan (grid akan disimulasikan).' : 'Keluar ke klasemen? Balapan ini akan dibatalkan (hasil balapan sebelumnya tetap tersimpan).')) {
      stopRaceLoop(); document.getElementById('qual-overlay').classList.add('hidden'); renderChampionshipScreen();
    }
  };
  document.querySelectorAll('#result-overlay .res-tab').forEach(b => b.onclick = () => setResultTab(b.dataset.tab));
  document.getElementById('next-circuit-btn').onclick = () => {
    document.getElementById('result-overlay').classList.add('hidden');
    if (CS.currentRound >= TOTAL_ROUNDS || isWatch() || playerInjured()) renderChampionshipScreen(); else startRound();
  };
  document.getElementById('view-champ-btn').onclick = () => { document.getElementById('result-overlay').classList.add('hidden'); renderChampionshipScreen(); };
  document.getElementById('champ-home-btn').onclick = renderHome;
  document.getElementById('start-season-btn').onclick = startNewSeason;
  document.getElementById('retire-btn').onclick = retirePlayer;
  document.getElementById('career-home-btn').onclick = renderHome;

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('race-screen').classList.contains('active') || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(RS.speed === 0 ? RS.prevSpeed : 0); }
    const map = { Digit1: 1, Digit2: 2, Digit3: 4, Digit4: 8 };
    if (map[e.code]) setSpeed(map[e.code]);
    if (e.code === 'KeyF') setFollow(RS.followId != null ? null : (RS.lastFollowId ?? RS.riders.find(r => r.isPlayer)?.id ?? RS.order[0]));
    const sk = STRAT_IDS.find(id => 'Key' + STRATEGIES[id].key === e.code);
    if (sk && RS.riders.length) setStrategy(sk);
  });

  renderHome();
});
