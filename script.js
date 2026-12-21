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
//  DATA — grid Moto3 2026 (nomor dari entry list resmi 2026)
//  rating: 0–100. Tim = kualitas motor & kru, pembalap = skill.
// ─────────────────────────────────────────────────────────────
const BASE_TEAMS = [
  { id: 'aspar',   name: 'CFMOTO Aspar Team',             short: 'ASPAR',   bike: 'KTM',   color: '#00B4D8', rating: 92 },
  { id: 'ajo',     name: 'Red Bull KTM Ajo',              short: 'AJO',     bike: 'KTM',   color: '#FF6A13', rating: 90 },
  { id: 'intact',  name: 'Liqui Moly Dynavolt Intact GP', short: 'INTACT',  bike: 'KTM',   color: '#E5383B', rating: 87 },
  { id: 'leopard', name: 'Leopard Racing',                short: 'LEOPARD', bike: 'Honda', color: '#3A86FF', rating: 85 },
  { id: 'tech3',   name: 'Red Bull KTM Tech3',            short: 'TECH3',   bike: 'KTM',   color: '#9D4EDD', rating: 82 },
  { id: 'levelup', name: 'LEVEL UP - MTA',                short: 'MTA',     bike: 'KTM',   color: '#FF4D9D', rating: 79 },
  { id: 'mt',      name: 'FRINSA - MT Helmets - MSI',     short: 'MT',      bike: 'KTM',   color: '#FFD60A', rating: 78 },
  { id: 'asia',    name: 'Honda Team Asia',               short: 'ASIA',    bike: 'Honda', color: '#EDEDED', rating: 77 },
  { id: 'gryd',    name: 'GRYD - MLav Racing',            short: 'GRYD',    bike: 'Honda', color: '#8AC926', rating: 75 },
  { id: 'cip',     name: 'CIP Green Power',               short: 'CIP',     bike: 'KTM',   color: '#2A9D8F', rating: 72 },
];
const PLAYER_TEAM = 'cip'; // tim paling lemah

const BASE_RIDERS = [
  { name: 'Máximo Quiles',    number: 28, nat: 'SPA', skill: 91, teamId: 'aspar' },
  { name: 'Marco Morelli',    number: 97, nat: 'ARG', skill: 81, teamId: 'aspar' },
  { name: 'Álvaro Carpe',     number: 83, nat: 'SPA', skill: 85, teamId: 'ajo' },
  { name: 'Brian Uriarte',    number: 51, nat: 'SPA', skill: 84, teamId: 'ajo' },
  { name: 'David Almansa',    number: 22, nat: 'SPA', skill: 87, teamId: 'intact' },
  { name: 'David Muñoz',      number: 64, nat: 'SPA', skill: 79, teamId: 'intact' },
  { name: 'Adrián Fernández', number: 31, nat: 'SPA', skill: 83, teamId: 'leopard' },
  { name: 'Guido Pini',       number: 94, nat: 'ITA', skill: 77, teamId: 'leopard' },
  { name: 'Valentín Perrone', number: 73, nat: 'ARG', skill: 79, teamId: 'tech3' },
  { name: 'Rico Salmela',     number: 27, nat: 'FIN', skill: 79, teamId: 'tech3' },
  { name: 'Matteo Bertelle',  number: 18, nat: 'ITA', skill: 77, teamId: 'levelup' },
  { name: 'Joel Esteban',     number: 78, nat: 'SPA', skill: 76, teamId: 'levelup' },
  { name: 'Hakim Danish',     number: 13, nat: 'MAL', skill: 80, teamId: 'mt', protected: true },
  { name: 'Ryusei Yamanaka',  number: 6,  nat: 'JPN', skill: 72, teamId: 'mt' },
  { name: 'Veda Pratama',     number: 9,  nat: 'INA', skill: 81, teamId: 'asia', protected: true },
  { name: 'Zen Mitani',       number: 32, nat: 'JPN', skill: 70, teamId: 'asia' },
  { name: 'Joel Kelso',       number: 66, nat: 'AUS', skill: 76, teamId: 'gryd' },
  { name: "Eddie O'Shea",     number: 8,  nat: 'GBR', skill: 74, teamId: 'gryd' },
  { name: 'Adrián Cruces',    number: 11, nat: 'SPA', skill: 75, teamId: 'cip' },
];
const PLAYER_START_SKILL = 72;

const ROOKIE_POOL = [
  ['Lucas Ferrer', 'SPA'], ['Kenta Sasaki', 'JPN'], ['Arbi Aditama', 'INA'], ['Diego Navarro', 'SPA'],
  ['Tatsuki Ono', 'JPN'], ['Noah Lindqvist', 'SWE'], ['Fadil Hidayat', 'INA'], ['Marco Bianchi', 'ITA'],
  ['Hugo Moreau', 'FRA'], ['Rafael Castro', 'BRA'], ['Danial Shahril', 'MAL'], ['Tomás Ibáñez', 'ARG'],
  ['Luca Ferraro', 'ITA'], ['Mateo Ramírez', 'SPA'], ['Ethan Clarke', 'GBR'], ['Pawin Suksai', 'THA'],
];

// Kalender: realLap = waktu lap Moto3 nyata (detik) untuk tampilan timing
const CIRCUITS = [
  { name: 'Buriram',         country: 'Thailand',   realLap: 101.6 },
  { name: 'Autódromo Termas',country: 'Argentina',  realLap: 105.2 },
  { name: 'COTA',            country: 'Amerika',    realLap: 138.0 },
  { name: 'Losail',          country: 'Qatar',      realLap: 118.3 },
  { name: 'Jerez',           country: 'Spanyol',    realLap: 102.6 },
  { name: 'Le Mans',         country: 'Prancis',    realLap: 100.4 },
  { name: 'Mugello',         country: 'Italia',     realLap: 112.9 },
  { name: 'Assen',           country: 'Belanda',    realLap: 98.6 },
  { name: 'Sachsenring',     country: 'Jerman',     realLap: 89.7 },
  { name: 'Silverstone',     country: 'Inggris',    realLap: 128.4 },
  { name: 'Misano',          country: 'San Marino', realLap: 98.1 },
  { name: 'Motegi',          country: 'Jepang',     realLap: 116.5 },
  { name: 'Mandalika',       country: 'Indonesia',  realLap: 97.8 },
  { name: 'Phillip Island',  country: 'Australia',  realLap: 96.5 },
  { name: 'Valencia',        country: 'Spanyol',    realLap: 99.4 },
];
const TOTAL_ROUNDS = CIRCUITS.length;
const POINTS = [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const SAVE_KEY = 'moto3_career_v2';

// Simulasi
const SIM_LAP   = 18;      // detik (waktu simulasi) per lap pada 1x untuk motor ber-performa 95
const PERF_K    = 0.00075; // tiap 1 poin performa ≈ 0.075% waktu lap
const SUBSTEP   = 0.05;    // detik simulasi per langkah

// ─────────────────────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────────────────────
let CS = null; // championship / career state

function teamOf(id) { return CS.teams.find(t => t.id === id); }
function riderOf(id) { return CS.riders.find(r => r.id === id); }
function playerRider() { return CS.riders.find(r => r.isPlayer); }
function perfOf(r) { return r.skill * 0.55 + teamOf(r.teamId).rating * 0.45; }

function newRiderObj(base, id) {
  return {
    id, name: base.name, number: Number(base.number), nat: base.nat, skill: base.skill,
    teamId: base.teamId, isPlayer: !!base.isPlayer, protected: !!base.protected,
    pts: 0, wins: 0, podiums: 0, poles: 0, dnf: 0, results: [],
  };
}

// ─────────────────────────────────────────────────────────────
//  SAVE / LOAD
// ─────────────────────────────────────────────────────────────
function getAllSaves() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } }
function saveGame() {
  const all = getAllSaves();
  CS.savedAt = new Date().toISOString();
  all[CS.id] = CS;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) { console.warn('save failed', e); }
}
function deleteSave(id) { const all = getAllSaves(); delete all[id]; localStorage.setItem(SAVE_KEY, JSON.stringify(all)); }

// ─────────────────────────────────────────────────────────────
//  SCREENS
// ─────────────────────────────────────────────────────────────
const SCREEN_IDS = ['home-screen', 'setup-screen', 'race-screen', 'championship-screen', 'transfer-screen'];
function showScreen(id) {
  SCREEN_IDS.forEach(s => { const el = document.getElementById(s); el.classList.remove('active'); el.style.display = 'none'; });
  const t = document.getElementById(id); t.style.display = 'flex'; t.classList.add('active');
}

// ─────────────────────────────────────────────────────────────
//  HOME
// ─────────────────────────────────────────────────────────────
function renderHome() { stopRaceLoop(); showScreen('home-screen'); document.getElementById('saved-games-list').classList.add('hidden'); }

function renderSavedGamesList() {
  const panel = document.getElementById('saved-games-list');
  panel.classList.remove('hidden');
  const slots = Object.values(getAllSaves());
  if (!slots.length) { panel.innerHTML = '<div class="saved-games-empty">Belum ada karier yang tersimpan</div>'; return; }
  panel.innerHTML = '';
  slots.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt)).forEach(slot => {
    const d = new Date(slot.savedAt);
    const dateStr = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    const me = slot.riders.find(r => r.isPlayer);
    const row = document.createElement('div');
    row.className = 'saved-game-row';
    row.innerHTML = `
      <div class="saved-game-info">
        <div class="saved-game-name">#${esc(me.number)} ${esc(me.name)}</div>
        <div class="saved-game-meta">Musim ${slot.season} · Ronde ${Math.min(slot.currentRound, TOTAL_ROUNDS)}/${TOTAL_ROUNDS} · ${dateStr}</div>
      </div>
      <div class="saved-game-actions">
        <button class="btn-sg-load">▶ LANJUT</button>
        <button class="btn-sg-del">✕</button>
      </div>`;
    row.querySelector('.btn-sg-load').onclick = () => { CS = slot; continueCareer(); };
    row.querySelector('.btn-sg-del').onclick = () => { if (confirm('Hapus save ini?')) { deleteSave(slot.id); renderSavedGamesList(); } };
    panel.appendChild(row);
  });
}

function continueCareer() {
  if (CS.phase === 'transfer') { renderTransferScreen(); return; }
  if (CS.currentRound >= TOTAL_ROUNDS) { renderChampionshipScreen(); return; }
  renderChampionshipScreen();
}

// ─────────────────────────────────────────────────────────────
//  SETUP
// ─────────────────────────────────────────────────────────────
function buildSetupUI() {
  const grid = document.getElementById('grid-preview');
  grid.innerHTML = '';
  const myName = document.getElementById('my-name').value.trim();
  const myNum  = document.getElementById('my-number').value.trim();
  BASE_TEAMS.forEach((team, ti) => {
    const riders = BASE_RIDERS.filter(r => r.teamId === team.id);
    const card = document.createElement('div');
    card.className = 'gp-team' + (team.id === PLAYER_TEAM ? ' gp-team-me' : '');
    card.style.setProperty('--tc', team.color);
    const rows = riders.map(r => `
      <div class="gp-rider ${r.protected ? 'gp-star' : ''}">
        <span class="gp-num" style="background:${team.color};color:${textOn(team.color)}">${r.number}</span>
        <span class="gp-name">${esc(r.name)} <small>${r.nat}</small></span>
        <span class="gp-skill">${r.skill}</span>
      </div>`).join('');
    const meRow = team.id === PLAYER_TEAM ? `
      <div class="gp-rider gp-me">
        <span class="gp-num" style="background:${team.color};color:${textOn(team.color)}">${myNum ? esc(myNum) : '?'}</span>
        <span class="gp-name">${myName ? esc(myName) : '<i>Pembalap Anda</i>'} <small>⭐ ANDA</small></span>
        <span class="gp-skill">${PLAYER_START_SKILL}</span>
      </div>` : '';
    card.innerHTML = `
      <div class="gp-team-head">
        <span class="gp-rank">${ti + 1}</span>
        <span class="gp-team-name">${team.name}</span>
        <span class="gp-bike">${team.bike}</span>
      </div>
      <div class="gp-bar"><div style="width:${(team.rating - 60) / 40 * 100}%;background:${team.color}"></div><span>TIM ${team.rating}</span></div>
      ${rows}${meRow}`;
    grid.appendChild(card);
  });
  checkSetupReady();
}

function checkSetupReady() {
  const name = document.getElementById('my-name').value.trim();
  const num  = parseInt(document.getElementById('my-number').value, 10);
  const used = BASE_RIDERS.map(r => r.number);
  const note = document.getElementById('my-rider-note');
  let ok = !!name && num >= 1 && num <= 99 && !used.includes(num);
  if (num && used.includes(num)) note.innerHTML = `⚠️ Nomor <b>${num}</b> sudah dipakai ${esc(BASE_RIDERS.find(r => r.number === num).name)}.`;
  else note.innerHTML = `Anda masuk ke <b>CIP Green Power</b> (tim terlemah) dengan rating awal <b>${PLAYER_START_SKILL}</b>. Tampil bagus → rating naik & tim besar bisa melirik Anda.`;
  document.getElementById('start-btn').disabled = !ok;
}

function initNewCareer() {
  const name = document.getElementById('my-name').value.trim();
  const num  = parseInt(document.getElementById('my-number').value, 10);
  const nat  = (document.getElementById('my-nat').value.trim() || 'INA').toUpperCase().slice(0, 3);
  const laps = parseInt(document.getElementById('race-laps').value, 10);
  const riders = BASE_RIDERS.map((b, i) => newRiderObj(b, i));
  riders.push(newRiderObj({ name, number: num, nat, skill: PLAYER_START_SKILL, teamId: PLAYER_TEAM, isPlayer: true }, riders.length));
  CS = {
    id: `career_${Date.now()}`,
    season: 1, year: 2027,
    currentRound: 0, laps,
    teams: BASE_TEAMS.map(t => ({ ...t, pts: 0 })),
    riders, nextRiderId: riders.length,
    roundResults: [],  // [{round, winnerId, order:[ids], dnf:[ids]}]
    history: [],       // [{season, year, championId, championName, myPos, myPts, myTeam}]
    phase: 'season',
    transferNews: null, offers: null,
  };
  saveGame();
  renderChampionshipScreen();
}

// ─────────────────────────────────────────────────────────────
//  TRACK GEOMETRY  (deterministik per sirkuit)
// ─────────────────────────────────────────────────────────────
function buildTrackPath(idx) {
  const rnd = mulberry32(1234 + idx * 7919);
  const N = 11 + Math.floor(rnd() * 5);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const a2 = 0.14 + rnd() * 0.16, a3 = 0.08 + rnd() * 0.12, a5 = 0.02 + rnd() * 0.06;
  let pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2 + (rnd() - 0.5) * 0.18;
    const r = 1 + a2 * Math.sin(2 * t + ph[0]) + a3 * Math.sin(3 * t + ph[1]) + a5 * Math.sin(5 * t + ph[2]) + (rnd() - 0.5) * 0.14;
    pts.push([Math.cos(t) * r, Math.sin(t) * r]);
  }
  // normalise into box
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  pts = pts.map(([x, y]) => [70 + (x - minX) / (maxX - minX) * 860, 60 + (y - minY) / (maxY - minY) * 480]);
  // Catmull-Rom → cubic bezier (closed)
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + ' Z';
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

function stopRaceLoop() { RS.running = false; cancelAnimationFrame(RS.raf); }

function startRound() {
  const round = CS.currentRound;
  const circuit = CIRCUITS[round];
  RS.round = round; RS.circuit = circuit; RS.laps = CS.laps;
  RS.scale = circuit.realLap / SIM_LAP;
  RS.t = 0; RS.finishedCount = 0; RS.winnerTime = null; RS.done = false; RS.started = false;
  RS.fastest = { time: Infinity, id: null }; RS.leaderId = null; RS.lastLapAnnounced = 0;
  RS.passCooldown = {}; RS.focus = false; RS.view = { x: 0, y: 0, w: 1000, h: 600 };
  document.getElementById('focus-btn').classList.remove('active');

  // ── Qualifying ──
  const quali = CS.riders.map(r => {
    const perf = perfOf(r);
    const lap = circuit.realLap * (1 + (95 - perf) * PERF_K + gauss() * 0.0028);
    return { id: r.id, time: lap };
  }).sort((a, b) => a.time - b.time);

  // ── Race riders ──
  RS.riders = quali.map((q, gi) => {
    const r = riderOf(q.id);
    const perf = perfOf(r);
    const form = gauss() * 2.0;                       // performa hari ini (form)
    const lapSim = SIM_LAP * (1 + (95 - perf - form) * PERF_K);
    const row = Math.floor(gi / 3), col = gi % 3;
    return {
      id: r.id, name: r.name, number: r.number, teamId: r.teamId, isPlayer: r.isPlayer, skill: r.skill,
      grid: gi + 1, qualTime: q.time,
      baseV: 1 / lapSim, noise: 0, lane: (col - 1) * 0.9, laneT: (col - 1) * 0.9,
      d: -(row * 0.011 + col * 0.0035 + 0.003),
      reaction: rand(0.05, 0.45) - (r.skill - 75) * 0.006,
      mistakeT: 0, passing: 0, crashed: false, crashT: 0,
      finished: false, finishT: 0, rank: gi + 1, prevRank: gi + 1, flash: 0,
      lapStart: 0, lastLap: null, bestLap: Infinity, lapsDone: 0,
      crashRate: clamp(0.03 * (1 + (85 - r.skill) / 25), 0.012, 0.07),
      mistakeRate: clamp(0.35 * (1 + (85 - r.skill) / 30), 0.1, 0.7),
    };
  });
  RS.order = RS.riders.map(r => r.id);

  // ── UI ──
  showScreen('race-screen');
  document.getElementById('race-circuit-name').textContent = `${circuit.name.toUpperCase()} · ${circuit.country.toUpperCase()}`;
  document.getElementById('race-season-label').textContent = `Musim ${CS.season} (${CS.year})`;
  document.getElementById('race-round').textContent = round + 1;
  document.getElementById('race-total').textContent = TOTAL_ROUNDS;
  document.getElementById('race-laps-total').textContent = RS.laps;
  document.getElementById('race-lap').textContent = 0;
  document.getElementById('race-log').innerHTML = '';
  document.getElementById('result-overlay').classList.add('hidden');
  setSpeed(1);
  buildTrackSVG(round);
  buildTower();
  renderFrame(true);
  updateTower(); updateMeCard();
  document.getElementById('race-clock').textContent = '0:00.0';
  showQualifying(quali);
}

function showQualifying(quali) {
  const circuit = RS.circuit;
  document.getElementById('qual-circuit').textContent = `Ronde ${RS.round + 1} — ${circuit.name} (${circuit.country})`;
  const list = document.getElementById('qual-list');
  list.innerHTML = '';
  const poleT = quali[0].time;
  quali.forEach((q, i) => {
    const r = riderOf(q.id), team = teamOf(r.teamId);
    const row = document.createElement('div');
    row.className = 'res-row' + (r.isPlayer ? ' res-me' : '');
    row.style.animationDelay = `${(quali.length - i) * 0.04}s`;
    row.innerHTML = `
      <div class="res-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${r.number}</div>
      <div class="res-name">${esc(r.name)}${r.isPlayer ? ' <span class="me-tag">ANDA</span>' : ''}<small>${team.name}</small></div>
      <div class="res-time">${fmtTime(q.time)}</div>
      <div class="res-gap">${i === 0 ? (`<span class="pole-tag">POLE</span>`) : '+' + (q.time - poleT).toFixed(3)}</div>`;
    list.appendChild(row);
  });
  const myIdx = quali.findIndex(q => riderOf(q.id).isPlayer);
  document.getElementById('qual-my-summary').innerHTML = `⭐ Anda start dari <b>P${myIdx + 1}</b> · Baris ${Math.floor(myIdx / 3) + 1}`;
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
  svgEl('path', { d, class: 'trk-grass' }, svg);
  svgEl('path', { d, class: 'trk-kerb' }, svg);
  svgEl('path', { d, class: 'trk-asphalt' }, svg);
  const center = svgEl('path', { d, class: 'trk-center' }, svg);

  // sample the path
  const L = center.getTotalLength();
  const N = 1500;
  RS.samples = [];
  for (let i = 0; i < N; i++) { const p = center.getPointAtLength((i / N) * L); RS.samples.push([p.x, p.y]); }
  RS.trackLen = L;

  // start / finish line
  const [x0, y0] = RS.samples[0], [x1, y1] = RS.samples[3];
  const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  const g = svgEl('g', { transform: `translate(${x0},${y0}) rotate(${ang})` }, svg);
  svgEl('rect', { x: -3, y: -17, width: 6, height: 34, fill: 'url(#checker)' }, g);
  const lbl = svgEl('text', { x: x0, y: y0 - 24, class: 'trk-label' }, svg);
  lbl.textContent = 'START / FINISH';

  // grid boxes
  for (let k = 0; k < 20; k++) {
    const row = Math.floor(k / 3), col = k % 3;
    const dd = -(row * 0.011 + col * 0.0035 + 0.003);
    const p = trackPoint(dd, (col - 1) * 0.9);
    svgEl('rect', { x: p.x - 4, y: p.y - 4, width: 8, height: 8, class: 'grid-box', transform: `rotate(${p.ang} ${p.x} ${p.y})` }, svg);
  }

  // rider layer
  const layer = svgEl('g', { id: 'rider-layer' }, svg);
  const ordered = [...RS.riders].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0)); // pemain digambar paling atas
  ordered.forEach(rr => {
    const team = teamOf(rr.teamId);
    const gg = svgEl('g', { class: 'rider' + (rr.isPlayer ? ' rider-me' : ''), id: `rider-${rr.id}` }, layer);
    if (rr.isPlayer) {
      svgEl('circle', { r: 26, fill: 'url(#meGlow)', class: 'me-halo' }, gg);
      svgEl('circle', { r: 15, class: 'me-ring' }, gg);
    }
    svgEl('circle', { r: rr.isPlayer ? 11 : 9, fill: team.color, class: 'rider-dot' }, gg);
    const tx = svgEl('text', { class: 'rider-num', fill: textOn(team.color), 'font-size': rr.isPlayer ? 10 : 8.5 }, gg);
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
const ROW_H = 31;
function buildTower() {
  const list = document.getElementById('tower-list');
  list.innerHTML = '';
  list.style.height = `${RS.riders.length * ROW_H}px`;
  RS.riders.forEach(rr => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'tw-row' + (rr.isPlayer ? ' tw-me' : '');
    row.id = `tw-${rr.id}`;
    row.innerHTML = `
      <span class="tw-pos"></span>
      <span class="tw-bar" style="background:${team.color}"></span>
      <span class="tw-num" style="color:${team.color}">${rr.number}</span>
      <span class="tw-name">${rr.isPlayer ? '★ ' : ''}${esc(surname(rr.name)).toUpperCase()}</span>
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
  const leader = riderRS(RS.order[0]);
  RS.order.forEach((id, i) => {
    const rr = riderRS(id);
    const row = document.getElementById(`tw-${id}`);
    row.style.transform = `translateY(${i * ROW_H}px)`;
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
function updateMeCard() {
  const me = RS.riders.find(r => r.isPlayer);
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
      <div class="me-id"><div class="me-name">★ ${esc(me.name)}</div><div class="me-team">${team.name}</div></div>
      <div class="me-pos">${me.crashed ? 'DNF' : 'P' + (idx + 1)}</div>
    </div>
    <div class="me-status">${status}</div>
    <div class="me-grid">
      <div><label>Depan</label><b>${ahead ? esc(surname(ahead.name)) : '—'}</b><span>${ahead ? '-' + fmtG(me, ahead) : ''}</span></div>
      <div><label>Belakang</label><b>${behind ? esc(surname(behind.name)) : '—'}</b><span>${behind ? '+' + fmtG(behind, me) : ''}</span></div>
      <div><label>Lap terakhir</label><b>${me.lastLap ? fmtTime(me.lastLap * RS.scale) : '—'}</b></div>
      <div><label>Lap terbaik</label><b>${isFinite(me.bestLap) ? fmtTime(me.bestLap * RS.scale) : '—'}</b></div>
    </div>`;
}

// ─────────────────────────────────────────────────────────────
//  COMMENTARY
// ─────────────────────────────────────────────────────────────
function addLog(msg, type = '') {
  const log = document.getElementById('race-log');
  const e = document.createElement('div');
  e.className = `log-entry ${type}`;
  const lap = Math.max(0, Math.min(RS.laps, Math.floor(riderRS(RS.order[0])?.d ?? 0) + 1));
  e.innerHTML = `<span class="log-lap">L${RS.started ? lap : 0}</span> ${msg}`;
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
  const iv = setInterval(() => {
    if (i < 5) { lights[i].classList.add('on'); i++; return; }
    clearInterval(iv);
    setTimeout(() => {
      lights.forEach(l => l.classList.remove('on'));
      txt.textContent = 'GO! GO! GO!';
      RS.started = true;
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
    while (simDt > 1e-6) { const st = Math.min(SUBSTEP, simDt); simStep(st, true); simDt -= st; if (RS.done) break; }
  }
  renderFrame(false, dtReal);
  if (ts - RS.lastTowerUpdate > 120) { updateTower(); updateMeCard(); RS.lastTowerUpdate = ts; document.getElementById('race-clock').textContent = fmtClock(RS.t * RS.scale); }
  RS.raf = requestAnimationFrame(loop);
}
function fmtClock(s) { const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; }

function simStep(dt, verbose) {
  RS.t += dt;
  const T = RS.t;
  const raceDur = RS.laps * SIM_LAP;
  // urutan berdasarkan jarak (untuk blocking & slipstream)
  const active = RS.riders.filter(r => !r.crashed && !r.finished).sort((a, b) => b.d - a.d);

  for (let i = 0; i < active.length; i++) {
    const r = active[i];
    // noise performa yang halus (Ornstein–Uhlenbeck)
    r.noise += (-r.noise * 0.6 * dt) + gauss() * 0.0045 * Math.sqrt(dt);
    let v = r.baseV * (1 + r.noise);

    // start: reaksi + akselerasi
    if (T < r.reaction) v = 0;
    else if (T < r.reaction + 3) v *= 0.35 + 0.65 * ((T - r.reaction) / 3);

    // kesalahan kecil (melebar)
    if (r.mistakeT > 0) { r.mistakeT -= dt; v *= 0.55; }
    else if (T > 4 && Math.random() < r.mistakeRate / raceDur * dt) {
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
          const rate = clamp(0.35 + (r.skill - ahead.skill) * 0.04 + (v / vAhead - 1) * 60, 0.08, 2.2);
          if (Math.random() < rate * dt) r.passing = 1.2;
          else v = Math.min(v, vAhead * 1.0004);          // tertahan di belakang — duel!
        }
        // risiko crash saat bertarung ketat
        if (Math.random() < r.crashRate / raceDur * dt * 1.5) { crashRider(r, verbose); continue; }
      }
    }
    // tidak boleh "menembus" motor di depan kecuali sedang menyalip
    if (ahead && r.passing <= 0 && ahead.d - r.d < 0.0028) {
      const maxD = ahead.d - 0.0007;
      if (r.d + v * dt > maxD) v = Math.max(0, (maxD - r.d) / dt);
    }
    if (r.passing > 0) r.passing -= dt;

    // crash acak
    if (T > 3 && Math.random() < r.crashRate / raceDur * dt) { crashRider(r, verbose); continue; }

    // lane drift supaya rombongan tidak menumpuk satu titik
    if (Math.random() < dt * 0.5) r.laneT = rand(-1.2, 1.2);
    r.lane += (r.laneT - r.lane) * Math.min(1, dt * 1.5);

    const prevLap = Math.floor(r.d);
    r.d += v * dt;
    const newLap = Math.floor(r.d);
    if (newLap > prevLap && newLap >= 1) {
      const lt = T - r.lapStart;
      r.lapStart = T; r.lapsDone = newLap;
      r.lastLap = lt;
      if (lt < r.bestLap) r.bestLap = lt;
      if (newLap >= 2 && lt < RS.fastest.time) {
        RS.fastest = { time: lt, id: r.id };
        if (verbose && T > SIM_LAP * 2.5) addLog(`🟣 Lap tercepat: ${nm(r)} ${fmtTime(lt * RS.scale)}`, 'log-purple');
      }
      if (newLap >= RS.laps) finishRider(r, verbose);
    }
    if (newLap === 0 && prevLap < 0) r.lapStart = T; // melewati garis start pertama kali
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
          const msg = i === 0 ? `🏆 ${nm(a)} merebut <b>pimpinan</b> dari ${nm(b)}!`
            : `⚔️ ${nm(a)} menyalip ${nm(b)} untuk <b>P${i + 1}</b>`;
          addLog(msg, a.isPlayer ? 'log-me' : b.isPlayer ? 'log-me-lost' : (i === 0 ? 'log-finish' : ''));
        }
      }
    }
  }

  // lap terakhir
  const leader = riderRS(RS.order[0]);
  if (verbose && !leader.finished && Math.floor(leader.d) === RS.laps - 1 && RS.lastLapAnnounced < RS.laps) {
    RS.lastLapAnnounced = RS.laps; addLog('🔔 <b>LAP TERAKHIR!</b>', 'log-lap');
  }

  // selesai?
  if (RS.riders.every(r => r.finished || r.crashed)) {
    RS.done = true;
    if (verbose) setTimeout(() => { if (RS.running) onRaceFinished(); }, 1500);
  }
}

function crashRider(r, verbose) {
  r.crashed = true; r.crashT = RS.t;
  if (verbose) {
    addLog(`💥 ${nm(r)} <b>CRASH!</b> Balapan selesai baginya.`, 'log-crash');
    const p = trackPoint(r.d, r.lane);
    const svg = document.getElementById('track-svg');
    const boom = svgEl('g', { class: 'crash-mark', transform: `translate(${p.x},${p.y})` }, svg);
    svgEl('circle', { r: 14, class: 'crash-ring' }, boom);
    const t = svgEl('text', { class: 'crash-x', y: 4 }, boom); t.textContent = '✕';
    setTimeout(() => boom.remove(), 6000);
    if (r.isPlayer) showToast('💥 Pembalap Anda crash!');
  }
}

function finishRider(r, verbose) {
  r.finished = true; r.finishT = RS.t; r.d = RS.laps;
  RS.finishedCount++;
  if (RS.finishedCount === 1) {
    RS.winnerTime = RS.t;
    if (verbose) addLog(`🏁 ${nm(r)} <b>MEMENANGKAN</b> balapan!`, 'log-finish');
  } else if (verbose && r.isPlayer) {
    addLog(`🏁 ${nm(r)} finis di posisi <b>P${RS.finishedCount}</b>`, 'log-me');
  }
}

// ─────────────────────────────────────────────────────────────
//  RENDER FRAME
// ─────────────────────────────────────────────────────────────
function renderFrame(force, dtReal = 0.016) {
  RS.riders.forEach(r => {
    const g = document.getElementById(`rider-${r.id}`);
    if (!g) return;
    if (r.crashed) { g.style.opacity = '0'; return; }
    if (r.finished && RS.t - r.finishT > 2.5) { g.style.opacity = '0.25'; }
    const p = trackPoint(r.finished ? r.d + (RS.t - r.finishT) * r.baseV * 0.4 : r.d, r.lane);
    g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);
  });
  // kamera
  const svg = document.getElementById('track-svg');
  let target = { x: 0, y: 0, w: 1000, h: 600 };
  if (RS.focus) {
    const me = RS.riders.find(r => r.isPlayer);
    const p = trackPoint(me.d, me.lane);
    target = { x: p.x - 260, y: p.y - 156, w: 520, h: 312 };
  }
  const k = force ? 1 : Math.min(1, dtReal * 4);
  for (const key of ['x', 'y', 'w', 'h']) RS.view[key] += (target[key] - RS.view[key]) * k;
  svg.setAttribute('viewBox', `${RS.view.x.toFixed(1)} ${RS.view.y.toFixed(1)} ${RS.view.w.toFixed(1)} ${RS.view.h.toFixed(1)}`);
  const leader = riderRS(RS.order[0]);
  document.getElementById('race-lap').textContent = RS.started ? Math.min(RS.laps, Math.max(1, Math.floor(leader.d) + 1)) : 0;
}

// ─────────────────────────────────────────────────────────────
//  SKIP / FINISH
// ─────────────────────────────────────────────────────────────
function skipRace() {
  if (RS.done) return;
  if (!RS.started) { RS.started = true; document.getElementById('start-lights').classList.add('hidden'); }
  let guard = 0;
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
  finishers.forEach((rr, i) => {
    const r = riderOf(rr.id);
    const pts = POINTS[i] || 0;
    r.pts += pts; if (i === 0) r.wins++; if (i < 3) r.podiums++;
    r.results.push({ round: RS.round, pos: i + 1, pts, grid: rr.grid });
    teamOf(r.teamId).pts += pts;
  });
  dnfs.forEach(rr => { const r = riderOf(rr.id); r.dnf++; r.results.push({ round: RS.round, pos: null, pts: 0, grid: rr.grid, dnf: true }); });
  riderOf(RS.riders.find(r => r.grid === 1).id).poles++;
  CS.roundResults.push({
    round: RS.round, winnerId: finishers[0]?.id, order: finishers.map(r => r.id), dnf: dnfs.map(r => r.id),
    fastestId: RS.fastest.id, fastest: RS.fastest.time * RS.scale,
  });
  CS.currentRound++;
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
  const me = RS.riders.find(r => r.isPlayer);
  const myPos = finishers.findIndex(r => r.isPlayer);
  const myR = playerRider();
  const champPos = [...CS.riders].sort((a, b) => b.pts - a.pts).findIndex(r => r.isPlayer) + 1;
  document.getElementById('result-my-summary').innerHTML = myPos < 0
    ? `⭐ ${esc(me.name)}: <b class="pos-loss">DNF (crash)</b> · Start P${me.grid} · Klasemen P${champPos} (${myR.pts} poin)`
    : `⭐ ${esc(me.name)}: finis <b>P${myPos + 1}</b> dari start P${me.grid} ${deltaHtml(me.grid - (myPos + 1))} · +${POINTS[myPos] || 0} poin · Klasemen <b>P${champPos}</b> (${myR.pts} poin)`;
  // list
  const list = document.getElementById('result-list'); list.innerHTML = '';
  const win = finishers[0];
  finishers.forEach((rr, i) => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'res-row' + (rr.isPlayer ? ' res-me' : '');
    const gap = i === 0 ? fmtClock(rr.finishT * RS.scale) : '+' + ((rr.finishT - win.finishT) * RS.scale).toFixed(3);
    row.innerHTML = `
      <div class="res-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${rr.number}</div>
      <div class="res-name">${esc(rr.name)}${rr.isPlayer ? ' <span class="me-tag">ANDA</span>' : ''}${RS.fastest.id === rr.id ? ' <span class="fl-tag">FL</span>' : ''}<small>${team.name}</small></div>
      <div class="res-time">${gap}</div>
      <div class="res-gap">P${rr.grid} ${deltaHtml(rr.grid - (i + 1))}</div>
      <div class="res-pts">${POINTS[i] ? '+' + POINTS[i] : ''}</div>`;
    list.appendChild(row);
  });
  dnfs.forEach(rr => {
    const team = teamOf(rr.teamId);
    const row = document.createElement('div');
    row.className = 'res-row res-dnf' + (rr.isPlayer ? ' res-me' : '');
    row.innerHTML = `<div class="res-pos">DNF</div>
      <div class="res-num" style="background:${team.color};color:${textOn(team.color)}">${rr.number}</div>
      <div class="res-name">${esc(rr.name)}<small>${team.name}</small></div>
      <div class="res-time pos-loss">CRASH</div><div class="res-gap">P${rr.grid}</div><div class="res-pts"></div>`;
    list.appendChild(row);
  });
  const last = CS.currentRound >= TOTAL_ROUNDS;
  document.getElementById('next-circuit-btn').textContent = last ? '🏆 HASIL AKHIR MUSIM' : `🏁 BERIKUTNYA: ${CIRCUITS[CS.currentRound].name.toUpperCase()}`;
  document.getElementById('result-overlay').classList.remove('hidden');
}
function deltaHtml(d) { return d > 0 ? `<span class="pos-gain">▲${d}</span>` : d < 0 ? `<span class="pos-loss">▼${-d}</span>` : `<span class="pos-same">●</span>`; }

// ─────────────────────────────────────────────────────────────
//  CHAMPIONSHIP SCREEN
// ─────────────────────────────────────────────────────────────
function renderChampionshipScreen() {
  stopRaceLoop();
  showScreen('championship-screen');
  const final = CS.currentRound >= TOTAL_ROUNDS;
  document.getElementById('champ-title').textContent = final ? `🏆 FINAL MUSIM ${CS.season} (${CS.year})` : `KLASEMEN MUSIM ${CS.season} (${CS.year})`;
  document.getElementById('champ-progress-label').textContent = `Ronde ${CS.currentRound}/${TOTAL_ROUNDS} selesai · ${CS.laps} lap per balapan`;

  // drivers
  const el = document.getElementById('driver-standings'); el.innerHTML = '';
  const hdr = document.createElement('div'); hdr.className = 'drv-row drv-head';
  hdr.innerHTML = `<div></div><div></div><div>PEMBALAP</div><div title="Rating">RTG</div><div>WIN</div><div>POD</div><div>DNF</div><div style="text-align:right">PTS</div>`;
  el.appendChild(hdr);
  const sorted = [...CS.riders].sort((a, b) => b.pts - a.pts || b.wins - a.wins);
  const leaderPts = sorted[0].pts;
  sorted.forEach((r, i) => {
    const team = teamOf(r.teamId);
    const row = document.createElement('div');
    row.className = 'drv-row' + (r.isPlayer ? ' drv-me' : '') + (i === 0 ? ' drv-leader' : '');
    row.dataset.teamId = r.teamId;
    row.innerHTML = `
      <div class="driver-row-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num sm" style="background:${team.color};color:${textOn(team.color)}">${r.number}</div>
      <div class="drv-name">${r.isPlayer ? '★ ' : ''}${esc(r.name)} <small class="nat">${esc(r.nat)}</small><small>${team.name}</small></div>
      <div class="driver-stat">${r.skill}</div>
      <div class="driver-stat gold">${r.wins}</div>
      <div class="driver-stat">${r.podiums}</div>
      <div class="driver-stat">${r.dnf}</div>
      <div class="driver-pts">${r.pts}<small>${i ? '-' + (leaderPts - r.pts) : ''}</small></div>`;
    el.appendChild(row);
  });

  // teams
  const tl = document.getElementById('team-standings'); tl.innerHTML = '';
  [...CS.teams].sort((a, b) => b.pts - a.pts).forEach((t, i) => {
    const riders = CS.riders.filter(r => r.teamId === t.id);
    const row = document.createElement('div');
    row.className = 'constructor-row' + (riders.some(r => r.isPlayer) ? ' drv-me' : '');
    row.innerHTML = `
      <div class="constructor-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div style="width:6px;height:30px;border-radius:3px;background:${t.color};box-shadow:0 0 8px ${t.color}"></div>
      <div class="constructor-name">${t.name}<small>${t.bike} · rating tim ${t.rating} · ${riders.map(r => esc(surname(r.name))).join(' & ')}</small></div>
      <div class="constructor-pts">${t.pts}</div>`;
    row.addEventListener('mouseenter', () => document.querySelectorAll('#driver-standings .drv-row[data-team-id]').forEach(d => d.classList.toggle(d.dataset.teamId === t.id ? 'hl' : 'dim', true)));
    row.addEventListener('mouseleave', () => document.querySelectorAll('#driver-standings .drv-row').forEach(d => d.classList.remove('hl', 'dim')));
    tl.appendChild(row);
  });

  // calendar
  const cl = document.getElementById('circuit-results-list'); cl.innerHTML = '';
  CIRCUITS.forEach((c, i) => {
    const res = CS.roundResults.find(r => r.round === i);
    const row = document.createElement('div'); row.className = 'circuit-result-row';
    let right = '<span class="circuit-result-pending">—</span>';
    if (res) {
      const w = riderOf(res.winnerId), t = w ? teamOf(w.teamId) : null;
      const me = playerRider(); const myRes = me.results.find(x => x.round === i);
      right = `<div class="circuit-result-winner">${w ? `<div class="circuit-result-dot" style="background:${t.color}"></div><span>${esc(surname(w.name))}</span>` : ''}
        <span class="my-res">${myRes ? (myRes.dnf ? 'Anda: DNF' : 'Anda: P' + myRes.pos) : ''}</span></div>`;
    } else if (i === CS.currentRound) right = `<span class="now-tag">▶ BERIKUTNYA</span>`;
    row.innerHTML = `<div class="circuit-result-round">${i + 1}</div><div class="circuit-result-name">${c.name} <small>${c.country}</small></div>${right}`;
    cl.appendChild(row);
  });

  // history
  const hl = document.getElementById('career-history');
  hl.innerHTML = CS.history.length ? CS.history.map(h => `
    <div class="circuit-result-row"><div class="circuit-result-round">${h.year}</div>
      <div class="circuit-result-name">🏆 ${esc(h.championName)}</div>
      <span class="my-res">Anda: P${h.myPos} · ${h.myPts} pts · ${esc(h.myTeam)}</span></div>`).join('')
    : '<div class="circuit-result-pending" style="padding:6px 2px">Musim pertama karier Anda.</div>';

  // banner & footer
  const banner = document.getElementById('final-champion-banner');
  const footer = document.getElementById('champ-footer'); footer.innerHTML = '';
  if (final) {
    const champ = sorted[0], t = teamOf(champ.teamId);
    const myPos = sorted.findIndex(r => r.isPlayer) + 1;
    banner.classList.remove('hidden');
    banner.innerHTML = `
      <div class="fb-label">JUARA DUNIA MOTO3 ${CS.year}</div>
      <div class="fb-row">
        <div class="podium-token" style="width:52px;height:52px;background:${t.color};color:${textOn(t.color)}">${champ.number}</div>
        <div><div class="fb-name">${champ.isPlayer ? '★ ' : ''}${esc(champ.name)}</div><div class="fb-sub">${t.name} · ${champ.pts} PTS · ${champ.wins} kemenangan</div></div>
        <span style="font-size:46px">🏆</span>
      </div>
      <div class="fb-me">${champ.isPlayer ? '🎉 ANDA JUARA DUNIA!' : `Anda finis musim di P${myPos} dengan ${playerRider().pts} poin`}</div>`;
    footer.appendChild(btn('btn-continue-race', '🔁 BURSA TRANSFER & MUSIM BARU', () => { prepareTransfers(); renderTransferScreen(); }));
    footer.appendChild(btn('btn-to-home', '🏠 MAIN MENU', renderHome));
  } else {
    banner.classList.add('hidden');
    const c = CIRCUITS[CS.currentRound];
    footer.appendChild(btn('btn-continue-race', `🏁 BALAPAN — ${c.name.toUpperCase()}`, startRound));
    footer.appendChild(btn('btn-to-home', '🏠 MAIN MENU', renderHome));
  }
}
function btn(cls, html, fn) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.onclick = fn; return b; }

// ─────────────────────────────────────────────────────────────
//  TRANSFER MARKET (akhir musim)
// ─────────────────────────────────────────────────────────────
function prepareTransfers() {
  if (CS.phase === 'transfer') return; // sudah disiapkan (mis. setelah load)
  const sorted = [...CS.riders].sort((a, b) => b.pts - a.pts || b.wins - a.wins);
  const posOf = (r) => sorted.indexOf(r) + 1;
  const teamsByRating = [...CS.teams].sort((a, b) => b.rating - a.rating);
  const teamRank = (id) => teamsByRating.findIndex(t => t.id === id); // 0 = terbaik
  const me = playerRider();
  const news = [];
  const moved = new Set();

  // catat riwayat musim
  CS.history.push({ season: CS.season, year: CS.year, championId: sorted[0].id, championName: sorted[0].name, myPos: posOf(me), myPts: me.pts, myTeam: teamOf(me.teamId).name });
  if (sorted[0].isPlayer) news.push({ icon: '🏆', text: `<b>${esc(me.name)}</b> menjadi Juara Dunia Moto3 ${CS.year}!` });

  const swap = (a, b) => { const t = a.teamId; a.teamId = b.teamId; b.teamId = t; moved.add(a.id); moved.add(b.id); };

  // 1) Juara AI naik ke Moto2 (50%) → diganti rookie
  let rookies = 0;
  const champ = sorted[0];
  if (!champ.isPlayer && !champ.protected && Math.random() < 0.5) {
    news.push({ icon: '⬆️', text: `Juara dunia <b>${esc(champ.name)}</b> naik kelas ke <b>Moto2</b>.` });
    replaceWithRookie(champ, news); rookies++; moved.add(champ.id);
  }
  // 2) Pembalap AI yang tampil jauh di atas level timnya → diincar tim lebih kuat
  sorted.forEach(r => {
    if (r.isPlayer || moved.has(r.id)) return;
    const expected = teamRank(r.teamId) * 2 + 1.5;
    const pos = posOf(r);
    if (expected - pos >= 5 && Math.random() < 0.35) {
      const targets = teamsByRating.filter(t => teamRank(t.id) < teamRank(r.teamId));
      for (const t of shuffle(targets)) {
        const cands = CS.riders.filter(x => x.teamId === t.id && !x.isPlayer && !moved.has(x.id) && posOf(x) > pos);
        if (!cands.length) continue;
        const out = cands.sort((a, b) => posOf(b) - posOf(a))[0];
        const fromTeam = teamOf(r.teamId).name;
        swap(r, out);
        news.push({ icon: '🔁', text: `<b>${esc(r.name)}</b> (P${pos}) direkrut <b>${t.name}</b>; <b>${esc(out.name)}</b> pindah ke ${fromTeam}.` });
        break;
      }
    }
  });
  // 3) Pertukaran acak kecil antar tim selevel (4%)
  CS.riders.forEach(r => {
    if (r.isPlayer || moved.has(r.id) || posOf(r) <= 3 || Math.random() > 0.04) return;
    const near = CS.riders.filter(x => !x.isPlayer && !moved.has(x.id) && x.teamId !== r.teamId && Math.abs(teamRank(x.teamId) - teamRank(r.teamId)) <= 2);
    if (!near.length) return;
    const o = pick(near);
    swap(r, o);
    news.push({ icon: '🤝', text: `Tukar kursi: <b>${esc(r.name)}</b> ke ${teamOf(r.teamId).name}, <b>${esc(o.name)}</b> ke ${teamOf(o.teamId).name}.` });
  });
  // 4) Pembalap terburuk bisa kehilangan kursi (20%)
  sorted.slice(-3).forEach(r => {
    if (r.isPlayer || r.protected || moved.has(r.id) || rookies >= 2 || Math.random() > 0.2) return;
    news.push({ icon: '⬇️', text: `<b>${esc(r.name)}</b> kehilangan kursi di ${teamOf(r.teamId).name}.` });
    replaceWithRookie(r, news); rookies++; moved.add(r.id);
  });
  if (!news.length || news.every(n => n.icon === '🏆')) news.push({ icon: '🔒', text: 'Pasar transfer sepi — semua tim mempertahankan pembalapnya.' });

  // 5) Tawaran untuk pemain
  const offers = [];
  const myPos = posOf(me), myRank = teamRank(me.teamId);
  const expected = myRank * 2 + 1.5;
  const over = expected - myPos; // positif = tampil di atas level tim
  const better = teamsByRating.filter(t => teamRank(t.id) < myRank);
  let nOffers = 0;
  if (myPos <= 3) nOffers = randInt(1, 2);
  else if (over >= 6) nOffers = Math.random() < 0.8 ? randInt(1, 2) : 0;
  else if (over >= 3) nOffers = Math.random() < 0.5 ? 1 : 0;
  else if (Math.random() < 0.12) nOffers = 1;
  // tim yang bisa menawar: semakin bagus hasil, semakin tinggi tier-nya
  const reach = myPos <= 3 ? 0 : myPos <= 6 ? 1 : myPos <= 10 ? 3 : 5;
  let pool = better.filter(t => teamRank(t.id) >= reach);
  if (!pool.length) pool = better;
  if (!pool.length && nOffers) pool = teamsByRating.filter(t => t.id !== me.teamId && Math.abs(teamRank(t.id) - myRank) <= 2);
  shuffle(pool).slice(0, nOffers).forEach(t => {
    const seat = CS.riders.filter(x => x.teamId === t.id && !x.isPlayer).sort((a, b) => a.pts - b.pts)[0];
    if (seat) offers.push({ teamId: t.id, replaceId: seat.id, status: 'open' });
  });

  // 6) perkembangan rating
  const progress = [];
  CS.riders.forEach(r => {
    const pos = posOf(r);
    let delta;
    if (r.isPlayer) delta = randInt(1, 3) + (pos <= 10 ? 1 : 0) + (pos <= 5 ? 1 : 0) + (r.wins > 0 ? 1 : 0);
    else delta = randInt(-2, 2) + (pos <= 8 ? 1 : 0) - (r.skill > 88 ? 1 : 0);
    const old = r.skill;
    r.skill = clamp(r.skill + delta, 62, 96);
    if (r.isPlayer) progress.push({ old, now: r.skill });
  });
  CS.teams.forEach(t => {
    t.oldRating = t.rating;
    t.rating = clamp(t.rating + randInt(-2, 2) + (t.pts === Math.max(...CS.teams.map(x => x.pts)) ? 1 : 0), 68, 95);
  });

  CS.transferNews = news;
  CS.offers = offers;
  CS.myProgress = progress[0];
  CS.phase = 'transfer';
  saveGame();
}

function replaceWithRookie(r, news) {
  const usedNames = CS.riders.map(x => x.name);
  const usedNums = CS.riders.map(x => x.number);
  const [name, nat] = pick(ROOKIE_POOL.filter(([n]) => !usedNames.includes(n))) || ['Rookie ' + randInt(1, 99), 'SPA'];
  let num; do { num = randInt(2, 99); } while (usedNums.includes(num));
  const team = teamOf(r.teamId);
  const idx = CS.riders.indexOf(r);
  const rookie = newRiderObj({ name, number: num, nat, skill: randInt(71, 78), teamId: r.teamId }, CS.nextRiderId++);
  CS.riders[idx] = rookie;
  news.push({ icon: '🆕', text: `Rookie <b>${esc(name)}</b> (#${num}, ${nat}) bergabung dengan ${team.name}.` });
}

function renderTransferScreen() {
  stopRaceLoop();
  showScreen('transfer-screen');
  document.getElementById('transfer-sub').textContent = `Menuju musim ${CS.season + 1} (${CS.year + 1})`;
  const me = playerRider();
  const myTeam = teamOf(me.teamId);

  // offers
  const ol = document.getElementById('offers-list'); ol.innerHTML = '';
  if (!CS.offers.length) {
    ol.innerHTML = `<div class="offer-card empty">Belum ada tim yang menawar tahun ini. Anda tetap di <b>${myTeam.name}</b>.<br><small>Finis jauh di atas level tim Anda untuk menarik perhatian tim besar.</small></div>`;
  }
  CS.offers.forEach((o, i) => {
    const t = teamOf(o.teamId), seat = riderOf(o.replaceId);
    const card = document.createElement('div');
    card.className = 'offer-card ' + o.status;
    card.style.setProperty('--tc', t.color);
    card.innerHTML = `
      <div class="offer-head"><span class="offer-dot" style="background:${t.color}"></span><b>${t.name}</b><span class="gp-bike">${t.bike}</span></div>
      <div class="offer-body">
        Rating tim <b>${t.rating}</b> <span class="vs">vs</span> tim Anda sekarang <b>${myTeam.rating}</b> ${deltaHtml(t.rating - myTeam.rating)}<br>
        Menggantikan <b>${esc(seat.name)}</b> (P${[...CS.riders].sort((a, b) => b.pts - a.pts).indexOf(seat) + 1}, ${seat.pts} pts) — dia akan pindah ke ${myTeam.name}.
      </div>
      <div class="offer-actions">${o.status === 'open' ? `<button class="btn-accept">✔ TERIMA</button><button class="btn-reject">✕ TOLAK</button>`
        : o.status === 'accepted' ? '<span class="pos-gain">✔ DITERIMA — kontrak ditandatangani!</span>' : o.status === 'void' ? '<span class="pos-same">Gugur (Anda sudah menerima tawaran lain)</span>' : '<span class="pos-loss">✕ Ditolak</span>'}</div>`;
    if (o.status === 'open') {
      card.querySelector('.btn-accept').onclick = () => acceptOffer(i);
      card.querySelector('.btn-reject').onclick = () => { o.status = 'rejected'; saveGame(); renderTransferScreen(); };
    }
    ol.appendChild(card);
  });

  // progress
  const p = CS.myProgress;
  document.getElementById('my-progress').innerHTML = `
    <div class="offer-card"><div class="offer-body">
      ⭐ <b>${esc(me.name)}</b> #${me.number} — tim: <b>${teamOf(me.teamId).name}</b><br>
      Rating pembalap: <b>${p ? p.old : me.skill}</b> → <b class="pos-gain">${me.skill}</b> ${p ? deltaHtml(me.skill - p.old) : ''}
    </div></div>`;

  // news
  document.getElementById('transfer-news').innerHTML = CS.transferNews.map(n => `<div class="news-row"><span>${n.icon}</span><div>${n.text}</div></div>`).join('')
    + `<div class="news-row"><span>🔧</span><div>Rating tim diperbarui: ${CS.teams.map(t => `${t.short} ${t.rating}${t.oldRating !== undefined && t.rating !== t.oldRating ? (t.rating > t.oldRating ? '↑' : '↓') : ''}`).join(' · ')}</div></div>`;
}

function acceptOffer(i) {
  const o = CS.offers[i];
  const me = playerRider(), seat = riderOf(o.replaceId);
  const oldTeam = me.teamId;
  me.teamId = o.teamId; seat.teamId = oldTeam;
  o.status = 'accepted';
  CS.offers.forEach((x, j) => { if (j !== i && x.status === 'open') x.status = 'void'; });
  CS.transferNews.unshift({ icon: '⭐', text: `<b>${esc(me.name)}</b> resmi bergabung dengan <b>${teamOf(o.teamId).name}</b>! ${esc(seat.name)} pindah ke ${teamOf(oldTeam).name}.` });
  saveGame();
  showToast(`✔ Kontrak baru dengan ${teamOf(o.teamId).name}!`);
  renderTransferScreen();
}

function startNewSeason() {
  CS.offers.forEach(o => { if (o.status === 'open') o.status = 'rejected'; });
  CS.season++; CS.year++;
  CS.currentRound = 0; CS.roundResults = [];
  CS.riders.forEach(r => { r.pts = 0; r.wins = 0; r.podiums = 0; r.poles = 0; r.dnf = 0; r.results = []; });
  CS.teams.forEach(t => { t.pts = 0; delete t.oldRating; });
  CS.phase = 'season'; CS.transferNews = null; CS.offers = null; CS.myProgress = null;
  saveGame();
  renderChampionshipScreen();
}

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
  document.getElementById('btn-new-game').onclick = () => { showScreen('setup-screen'); buildSetupUI(); };
  document.getElementById('btn-load-game').onclick = renderSavedGamesList;
  document.getElementById('btn-back-home').onclick = renderHome;
  ['my-name', 'my-number', 'my-nat'].forEach(id => document.getElementById(id).addEventListener('input', buildSetupUI));
  document.getElementById('start-btn').onclick = initNewCareer;

  document.querySelectorAll('.spd-btn[data-speed]').forEach(b => b.onclick = () => setSpeed(Number(b.dataset.speed)));
  document.getElementById('skip-btn').onclick = () => { if (RS.running && !RS.done && confirm('Lewati sisa balapan dan langsung ke hasil?')) skipRace(); };
  document.getElementById('focus-btn').onclick = (e) => { RS.focus = !RS.focus; e.currentTarget.classList.toggle('active', RS.focus); };
  document.getElementById('gap-mode-btn').onclick = (e) => { RS.gapMode = RS.gapMode === 'gap' ? 'int' : 'gap'; e.currentTarget.textContent = RS.gapMode === 'gap' ? 'GAP' : 'INTERVAL'; updateTower(); };
  document.getElementById('qual-go-btn').onclick = () => { document.getElementById('qual-overlay').classList.add('hidden'); runStartLights(); };
  document.getElementById('exit-btn').onclick = () => {
    if (confirm('Keluar ke klasemen? Balapan ini akan dibatalkan (hasil balapan sebelumnya tetap tersimpan).')) { stopRaceLoop(); renderChampionshipScreen(); }
  };
  document.getElementById('next-circuit-btn').onclick = () => {
    document.getElementById('result-overlay').classList.add('hidden');
    if (CS.currentRound >= TOTAL_ROUNDS) renderChampionshipScreen(); else startRound();
  };
  document.getElementById('view-champ-btn').onclick = () => { document.getElementById('result-overlay').classList.add('hidden'); renderChampionshipScreen(); };
  document.getElementById('champ-home-btn').onclick = renderHome;
  document.getElementById('start-season-btn').onclick = startNewSeason;

  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('race-screen').classList.contains('active') || e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(RS.speed === 0 ? RS.prevSpeed : 0); }
    const map = { Digit1: 1, Digit2: 2, Digit3: 4, Digit4: 8 };
    if (map[e.code]) setSpeed(map[e.code]);
    if (e.code === 'KeyF') document.getElementById('focus-btn').click();
  });

  renderHome();
});
