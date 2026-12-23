/**
 * ════════════════════════════════════════════════════════
 *  CAREER — state 3 kelas, save/load, setup, klasemen,
 *  akhir musim (pensiun, promosi, rookie, transfer), pensiun pemain.
 * ════════════════════════════════════════════════════════
 */
'use strict';

let CS = null;          // state karier
let VIEW_CLS = null;    // kelas yang sedang dilihat di layar klasemen
let SETUP_MODE = 'career'; // pilihan di layar New Game: 'career' | 'watch'
const isWatch = () => !!CS && CS.mode === 'watch';

// ─────────────────────────────────────────────────────────────
//  STATE HELPERS
// ─────────────────────────────────────────────────────────────
const C = (cls) => CS.classes[cls];
function allRiders() { return CLASS_IDS.flatMap(c => C(c).riders); }
function allTeams() { return CLASS_IDS.flatMap(c => C(c).teams); }
function teamOf(id) { return allTeams().find(t => t.id === id); }
function riderOf(id) { return allRiders().find(r => r.id === id); }
function playerRider() { return allRiders().find(r => r.isPlayer); }
function classOf(r) { return teamOf(r.teamId).cls; }
function playerCls() { return classOf(playerRider()); }
function ageOf(r) { return CS.year - r.birth; }
function perfOf(r) {
  const t = teamOf(r.teamId), w = CLASSES[t.cls].skillW;
  return r.skill * w + t.rating * (1 - w);
}

// ─────────────────────────────────────────────────────────────
//  ATRIBUT PEMBALAP · KARAKTER SIRKUIT · SETELAN MOTOR
// ─────────────────────────────────────────────────────────────
// Atribut = kelebihan/kekurangan relatif terhadap skill keseluruhan (−8..+10).
const ATTRS = [
  ['brake', 'Pengereman', '🛑'], ['corner', 'Menikung', '🌀'], ['overtake', 'Menyalip', '⚔️'],
  ['tyre', 'Manajemen ban', '🛞'], ['wet', 'Trek basah', '🌧️'],
];
const ATTR_MIN = -8, ATTR_MAX = 10;
function nameHash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function ensureAttrs(r) {
  if (r.attr) return r.attr;
  r.attr = {};
  ATTRS.forEach(([k]) => {
    if (r.isPlayer) { r.attr[k] = 0; return; }
    const a = nameHash(r.name + k) % 1000, b = nameHash(k + r.name + '#') % 1000;   // tetap per nama
    r.attr[k] = Math.round(((a + b) / 1000 - 1) * 6);
  });
  return r.attr;
}
const attrVal = (r, k) => clamp(r.skill + ensureAttrs(r)[k], 40, 99);

// Karakter sirkuit dari bentuknya: porsi lurus & tipe tikungan (pengereman keras vs mengalir).
const _profCache = {};
function circuitProfile(idx) {
  if (_profCache[idx]) return _profCache[idx];
  const c = CIRCUITS[idx], pts = c.shape, N = pts.length, S = [];
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let t = 0; t < 1; t += 1 / 40) {
      const u = 1 - t;
      S.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
              u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]);
    }
  }
  const L = [0];
  for (let i = 1; i <= S.length; i++) { const a = S[i - 1], b = S[i % S.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const tot = L[L.length - 1], M = 600, R = []; let j = 0;
  for (let k = 0; k < M; k++) {
    const sd = k / M * tot; while (L[j + 1] < sd) j++;
    const f = (sd - L[j]) / (L[j + 1] - L[j] || 1), a = S[j], b = S[(j + 1) % S.length];
    R.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  const w = 8, ang = (i) => { const a = R[(i + M) % M], b = R[(i + 1 + M) % M]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  let hair = 0, med = 0, str = 0;
  for (let i = 0; i < M; i++) {
    let d = ang(i + w) - ang(i - w);
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    d = Math.abs(d);
    if (d > 0.9) hair++; else if (d > 0.3) med++; else if (d < 0.08) str++;
  }
  const brake = c.brakeBias ?? clamp((hair / (hair + med) - 0.05) / 0.6, 0, 1);
  const straight = clamp((str / M - 0.12) / 0.33, 0, 1);
  return (_profCache[idx] = { brake, straight });
}

// Setelan motor: Top speed unggul di sirkuit banyak lurus, Handling di sirkuit berliku.
const SETUPS = {
  speed:    { label: 'Top speed', icon: '⚡', desc: 'Lebih cepat di lurus, lebih lambat di tikungan' },
  balanced: { label: 'Seimbang',  icon: '⚖️', desc: 'Tanpa kelebihan atau kekurangan' },
  handling: { label: 'Handling',  icon: '🌀', desc: 'Lebih lincah di tikungan, kalah di lurus' },
};
function setupBonus(setup, prof) {
  if (setup === 'speed') return (prof.straight - 0.5) * 3;
  if (setup === 'handling') return (0.5 - prof.straight) * 3;
  return 0;
}
function bestSetup(prof) { return prof.straight > 0.6 ? 'speed' : prof.straight < 0.4 ? 'handling' : 'balanced'; }
function aiSetup(prof) { return Math.random() < 0.7 ? bestSetup(prof) : pick(Object.keys(SETUPS)); }
function playerSetup() { return SETUPS[CS.setup] ? CS.setup : 'balanced'; }

// Performa pada ronde tertentu: skill+motor, ditambah atribut sesuai karakter sirkuit, setelan motor, dan cuaca.
function racePerf(r, round, { setup = null, wet = 0 } = {}) {
  const a = ensureAttrs(r), P = circuitProfile(round);
  const s = setup || (r.isPlayer ? playerSetup() : aiSetup(P));
  return perfOf(r) + (a.brake * P.brake + a.corner * (1 - P.brake)) * 0.35 + setupBonus(s, P) + wet * a.wet;
}
// Pembalap yang turun di ronde ini: tanpa yang cedera, dengan pembalap pengganti yang aktif.
function gridRiders(cls) { return C(cls).riders.filter(r => !(r.injury > 0) && !(r.sub && !r.subActive)); }

// ─────────────────────────────────────────────────────────────
//  CEDERA & PEMBALAP PENGGANTI
// ─────────────────────────────────────────────────────────────
const SUB_SKILL = { moto3: [68, 75], moto2: [72, 78], motogp: [76, 82] };
function injuryLabel(n) { return n === 1 ? '1 ronde' : `${n} ronde`; }
// dipanggil untuk tiap pembalap yang crash; mengembalikan jumlah ronde absen (0 = tidak cedera)
function rollInjury(r, round, wet = 0) {
  if (r.sub || r.injury > 0) return 0;
  if (Math.random() >= 0.11 * (1 - wet * 0.3)) return 0;      // jatuh di trek basah biasanya lebih "lembut"
  const x = Math.random();
  const n = x < 0.55 ? 1 : x < 0.85 ? 2 : x < 0.96 ? 3 : 4 + randInt(0, 2);
  r.injury = n; r.injuredAt = round; r.injuries = (r.injuries || 0) + 1;
  if (r.isPlayer) r.wasInjured = true;
  const cls = classOf(r);
  // pengganti: pakai lagi pembalap pengganti tim ini bila ada, kalau tidak rekrut pembalap tes
  let sub = C(cls).riders.find(x => x.sub && x.teamId === r.teamId && !x.subActive);
  if (!sub) {
    const [name, nat] = genName();
    const [a, b] = SUB_SKILL[cls];
    sub = newRider({ name, nat, number: freeNumber(cls), skill: randInt(a, b), birth: CS.year - randInt(22, 33), teamId: r.teamId });
    sub.sub = true;
    C(cls).riders.push(sub);
  }
  sub.subActive = true; sub.subFor = r.id;
  (CS.injuryNews = CS.injuryNews || []).push({ id: r.id, subId: sub.id, n, round, cls });
  return n;
}
// setelah satu ronde selesai: hitung mundur cedera, pembalap yang pulih kembali
function tickInjuries(round) {
  allRiders().forEach(r => {
    if (!(r.injury > 0) || r.injuredAt === round) return;
    r.injury--;
    if (r.injury === 0) {
      const sub = C(classOf(r)).riders.find(x => x.sub && x.subActive && x.subFor === r.id);
      if (sub) sub.subActive = false;
    }
  });
}
// tutup satu ronde: hapus kualifikasi tersimpan, hitung mundur cedera, lanjut ronde berikutnya
function finishRoundBookkeeping(round) {
  delete qualiStore()[round];
  tickInjuries(round);
  CS.currentRound++;
}
// mode karier: pemain cedera → ronde ini disimulasikan tanpa pemain
function skipInjuredRound() {
  const round = CS.currentRound;
  CLASS_IDS.forEach(c => quickRace(c, round));
  finishRoundBookkeeping(round);
  saveGame();
  renderChampionshipScreen();
}
const playerInjured = () => { const me = playerRider(); return !!(me && me.injury > 0); };
function injuryNewsHtml(round, cls) {
  return (CS.injuryNews || []).filter(n => n.round === round && (!cls || n.cls === cls || riderOf(n.id)?.isPlayer)).map(n => {
    const r = riderOf(n.id), sub = riderOf(n.subId); if (!r) return '';
    return `<div class="inj-news">🚑 <b>${esc(r.name)}</b>${r.isPlayer ? ' (Anda)' : ''} cedera akibat crash — absen <b>${injuryLabel(n.n)}</b>${sub ? `, digantikan <b>${esc(sub.name)}</b>` : ''}.</div>`;
  }).join('');
}

function healAll() {
  allRiders().forEach(r => { r.injury = 0; });
  CLASS_IDS.forEach(c => { C(c).riders = C(c).riders.filter(r => !r.sub); });
}

// ─────────────────────────────────────────────────────────────
//  RIVAL & HEAD-TO-HEAD
// ─────────────────────────────────────────────────────────────
// Perbandingan dua pembalap musim ini (ronde yang diikuti keduanya).
function h2h(a, b) {
  const o = { races: 0, a: 0, b: 0, qa: 0, qb: 0, ptsA: a.pts, ptsB: b.pts, winsA: a.wins, winsB: b.wins };
  a.results.forEach(x => {
    const y = b.results.find(z => z.round === x.round); if (!y) return;
    if (x.dnf && y.dnf) return;
    o.races++;
    if (y.dnf || (!x.dnf && x.pos < y.pos)) o.a++; else o.b++;
    if (x.grid && y.grid) { if (x.grid < y.grid) o.qa++; else o.qb++; }
  });
  return o;
}
function h2hHtml(a, b, title, compact) {
  const o = h2h(a, b), ta = teamOf(a.teamId), tb = teamOf(b.teamId);
  if (compact) {
    const c = (va, vb, l) => `<span class="h2h-chip">${l} <b class="${va > vb ? 'h2h-win' : ''}">${va}</b>–<b class="${vb > va ? 'h2h-win' : ''}">${vb}</b></span>`;
    return `<div class="h2h-box h2h-compact"><div class="h2h-title">${title}</div>
      <div class="h2h-line"><span class="rider-link" data-rider="${a.id}"><i class="rc-dot" style="background:${ta.color}"></i>${a.isPlayer ? '★ ' : ''}${esc(surname(a.name))}</span> <em>vs</em>
      <span class="rider-link" data-rider="${b.id}"><i class="rc-dot" style="background:${tb.color}"></i>${b.isPlayer ? '★ ' : ''}${esc(surname(b.name))}</span>
      ${c(o.ptsA, o.ptsB, 'Poin')}${c(o.a, o.b, 'Finis')}${c(o.qa, o.qb, 'Start')}${c(o.winsA, o.winsB, 'Menang')}</div></div>`;
  }
  const row = (va, label, vb) => { const w = va === vb ? '' : va > vb ? 'a' : 'b';
    return `<div class="h2h-row"><b class="${w === 'a' ? 'h2h-win' : ''}">${va}</b><span>${label}</span><b class="${w === 'b' ? 'h2h-win' : ''}">${vb}</b></div>`; };
  return `<div class="h2h-box">${title ? `<div class="h2h-title">${title}</div>` : ''}
    <div class="h2h-head"><span class="rider-link" data-rider="${a.id}"><i class="rc-dot" style="background:${ta.color}"></i>${a.isPlayer ? '★ ' : ''}${esc(surname(a.name))}</span><em>vs</em>
      <span class="rider-link" data-rider="${b.id}">${b.isPlayer ? '★ ' : ''}${esc(surname(b.name))}<i class="rc-dot" style="background:${tb.color}"></i></span></div>
    ${row(o.ptsA, 'Poin', o.ptsB)}${row(o.a, 'Finis lebih depan', o.b)}${row(o.qa, 'Start lebih depan', o.qb)}${row(o.winsA, 'Kemenangan', o.winsB)}
    ${o.races ? '' : '<div class="h2h-empty">Belum pernah balapan bersama musim ini.</div>'}</div>`;
}
// Rival pemain (karier): pembalap sekelas dengan kemampuan paling mirip, berganti tiap musim.
function playerRival() {
  const me = playerRider(); if (!me || isWatch()) return null;
  const cls = playerCls();
  let r = CS.rival && CS.rival.season === CS.season ? riderOf(CS.rival.id) : null;
  if (r && classOf(r) === cls && !r.sub) return r;
  const cands = C(cls).riders.filter(x => !x.isPlayer && !x.sub);
  if (!cands.length) return null;
  const score = (x) => Math.abs(x.skill - me.skill) + Math.abs(ageOf(x) - ageOf(me)) * 0.4 + Math.random() * 1.5;
  r = cands.sort((x, y) => score(x) - score(y))[0];
  CS.rival = { id: r.id, season: CS.season };
  return r;
}

// ─────────────────────────────────────────────────────────────
//  KONTRAK MULTI-TAHUN: r.contract = tahun terakhir kontrak (inklusif)
// ─────────────────────────────────────────────────────────────
function ensureContract(r) {
  if (r.contract == null) r.contract = CS.year + (r.isPlayer ? 1 : randInt(0, 1));
  return r.contract;
}
const contractLeft = (r) => ensureContract(r) - CS.year + (CS.phase === 'season' ? 1 : 0);   // musim tersisa termasuk musim berjalan
function contractText(r) {
  if (r.sub) return 'kontrak sementara';
  const left = contractLeft(r);
  return left <= 0 ? 'kontrak habis' : `kontrak s/d ${ensureContract(r)}${left === 1 ? ' (musim terakhir)' : ''}`;
}

function standings(cls) { return [...C(cls).riders].sort((a, b) => b.pts - a.pts || b.wins - a.wins || b.podiums - a.podiums); }
function teamsByRating(cls) { return [...C(cls).teams].sort((a, b) => b.rating - a.rating); }

function newRider(o) {
  const r = {
    id: CS.nextRiderId++, name: o.name, number: Number(o.number), nat: o.nat, skill: o.skill,
    birth: o.birth, teamId: o.teamId, isPlayer: !!o.isPlayer, protected: !!o.protected,
    pts: 0, wins: 0, podiums: 0, poles: 0, dnf: 0, results: [],
    career: { starts: 0, wins: 0, podiums: 0, poles: 0, pts: 0, titles: [] },
  };
  CS.usedNames.push(r.name);
  ensureAttrs(r);
  return r;
}

function freeNumber(cls, wanted) {
  const used = C(cls).riders.map(r => r.number);
  if (wanted && !used.includes(wanted)) return wanted;
  let n; do { n = randInt(2, 99); } while (used.includes(n));
  return n;
}

function genName(nat) {
  const nats = Object.keys(NAME_BANK);
  if (!nat) { const tot = nats.reduce((s, k) => s + NAME_BANK[k].w, 0); let x = Math.random() * tot; nat = nats.find(k => (x -= NAME_BANK[k].w) < 0) || 'SPA'; }
  const b = NAME_BANK[nat];
  for (let i = 0; i < 60; i++) {
    const name = `${pick(b.first)} ${pick(b.last)}`;
    if (!CS.usedNames.includes(name)) return [name, nat];
  }
  return [`${pick(b.first)} ${pick(b.last)} Jr.`, nat];
}

function makeRookie(cls, teamId, ageMin, ageMax, skMin, skMax) {
  const [name, nat] = genName();
  // bakat rookie bervariasi: sesekali muncul "wonderkid" yang langsung kompetitif
  const wonder = Math.random() < 0.12 ? randInt(5, 9) : 0;
  const r = newRider({ name, nat, number: freeNumber(cls), skill: clamp(randInt(skMin, skMax) + wonder, 60, 88), birth: CS.year + 1 - randInt(ageMin, ageMax), teamId });
  C(cls).riders.push(r);
  return r;
}

// Jumlah lap: angka tetap (6/10/15) atau 'full' = jumlah lap asli sirkuit & kelas itu.
function lapsFor(cls, round) {
  return CS.laps === 'full' ? CIRCUITS[round].laps[cls] : CS.laps;
}
function lapsLabel() { return CS.laps === 'full' ? 'lap asli' : `${CS.laps} lap/balapan`; }

// Save lama: tambahkan tim baru dari data grid (mis. 3 tim Moto3 tambahan) beserta pembalapnya.
function ensureGrid() {
  CLASS_IDS.forEach(c => BASE_TEAMS[c].forEach(bt => {
    if (C(c).teams.some(t => t.id === bt.id)) return;
    C(c).teams.push({ ...bt, cls: c, pts: 0 });
    BASE_RIDERS[c].filter(b => b[4] === bt.id).forEach(([name, number, nat, skill, teamId, birth, prot]) => {
      if (allRiders().some(r => r.name === name)) return;
      const r = newRider({ name, number: freeNumber(c, number), nat, skill, teamId, birth, protected: prot });
      C(c).riders.push(r);
    });
  }));
  fillEmptySeats();
}

// Pastikan tiap tim punya 2 pembalap (mis. kursi pemain yang kosong di mode menonton diisi rookie AI).
function fillEmptySeats() {
  const range = { moto3: [16, 18, 70, 78], moto2: [19, 21, 74, 80], motogp: [21, 23, 79, 84] };
  CLASS_IDS.forEach(c => C(c).teams.forEach(t => {
    let n = C(c).riders.filter(r => r.teamId === t.id).length;
    while (n++ < 2) makeRookie(c, t.id, ...range[c]);
  }));
}

// Save dengan kalender lama (15 sirkuit): pindahkan nomor ronde hasil ke urutan kalender 2026.
const OLD_CALENDAR = ['Buriram', 'Goiânia', 'COTA', 'Losail', 'Jerez', 'Le Mans', 'Mugello', 'Assen', 'Sachsenring',
  'Silverstone', 'Misano', 'Motegi', 'Mandalika', 'Phillip Island', 'Valencia'];
function migrateCalendar() {
  if (CS.calendar === 2026) return;
  CS.calendar = 2026;
  const map = OLD_CALENDAR.map(n => CIRCUITS.findIndex(c => c.name === n));
  const fix = (x) => { if (x && typeof x.round === 'number' && map[x.round] >= 0) x.round = map[x.round]; };
  CLASS_IDS.forEach(c => { C(c).results.forEach(fix); C(c).riders.forEach(r => r.results.forEach(fix)); });
  if (CS.currentRound >= OLD_CALENDAR.length) CS.currentRound = TOTAL_ROUNDS;
  else if (CS.currentRound > 0) CS.currentRound = map[CS.currentRound - 1] + 1;  // lanjut setelah ronde terakhir yang selesai
}

function removeRider(r) { const arr = C(classOf(r)).riders; arr.splice(arr.indexOf(r), 1); }

function moveRider(r, toCls, teamId) {
  removeRider(r);
  r.teamId = teamId;
  if (r.isPlayer) {
    // nomor pemain diprioritaskan; AI yang bentrok ganti nomor
    const clash = C(toCls).riders.find(x => x.number === r.number);
    if (clash) clash.number = freeNumber(toCls);
  } else r.number = freeNumber(toCls, r.number);
  C(toCls).riders.push(r);
}

// ─────────────────────────────────────────────────────────────
//  NEW CAREER
// ─────────────────────────────────────────────────────────────
function freshClasses() {
  const classes = {};
  CLASS_IDS.forEach(c => {
    classes[c] = { teams: BASE_TEAMS[c].map(t => ({ ...t, cls: c, pts: 0 })), riders: [], results: [] };
  });
  return classes;
}
function addBaseRiders(classes, clsList) {
  clsList.forEach(c => BASE_RIDERS[c].forEach(([name, number, nat, skill, teamId, birth, prot]) => {
    classes[c].riders.push(newRider({ name, number, nat, skill, teamId, birth, protected: prot }));
  }));
}

function initNewCareer() {
  const name = document.getElementById('my-name').value.trim();
  const num  = parseInt(document.getElementById('my-number').value, 10);
  const nat  = (document.getElementById('my-nat').value.trim() || 'INA').toUpperCase().slice(0, 3);
  const age  = clamp(parseInt(document.getElementById('my-age').value, 10) || 17, 15, 22);
  const lv = document.getElementById('race-laps').value;
  const laps = lv === 'full' ? 'full' : parseInt(lv, 10);
  const watch = SETUP_MODE === 'watch';
  CS = {
    id: `career_${Date.now()}`, version: 3, calendar: 2026, mode: watch ? 'watch' : 'career', trainPts: watch ? 0 : 3,
    season: 1, year: START_YEAR, currentRound: 0, laps,
    nextRiderId: 0, usedNames: [], classes: null,
    history: [], phase: 'season', news: null, offers: null, myProgress: null,
  };
  CS.classes = freshClasses();
  addBaseRiders(CS.classes, CLASS_IDS);
  if (!watch) CS.classes.moto3.riders.push(newRider({ name, number: num, nat, skill: PLAYER_START_SKILL, teamId: PLAYER_TEAM, birth: START_YEAR - age, isPlayer: true }));
  else fillEmptySeats();
  VIEW_CLS = watch ? 'motogp' : 'moto3';
  saveGame();
  renderChampionshipScreen();
}

// ─────────────────────────────────────────────────────────────
//  SAVE / LOAD (+ migrasi save versi 2 yang hanya Moto3)
// ─────────────────────────────────────────────────────────────
function getAllSaves() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } }
function saveGame() {
  const all = getAllSaves();
  CS.savedAt = new Date().toISOString();
  all[CS.id] = CS;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) { console.warn('save failed', e); }
}
function deleteSave(id) { const all = getAllSaves(); delete all[id]; localStorage.setItem(SAVE_KEY, JSON.stringify(all)); }

function migrateSave(old) {
  if (old.version === 3) return old;
  CS = {
    id: old.id, version: 3, season: old.season, year: old.year, currentRound: 0, laps: old.laps || 10,
    nextRiderId: 0, usedNames: [], classes: freshClasses(), history: [], phase: 'season', news: null, offers: null, myProgress: null,
  };
  const birthOf = {}; BASE_RIDERS.moto3.forEach(b => { birthOf[b[0]] = b[5]; });
  old.riders.forEach(o => {
    const r = newRider({ name: o.name, number: o.number, nat: o.nat, skill: o.skill, teamId: 'm3-' + o.teamId,
      birth: birthOf[o.name] || (old.year - (o.isPlayer ? 18 : randInt(17, 21))), isPlayer: o.isPlayer, protected: o.protected });
    CS.classes.moto3.riders.push(r);
  });
  old.teams.forEach(t => { const nt = CS.classes.moto3.teams.find(x => x.id === 'm3-' + t.id); if (nt) nt.rating = t.rating; });
  addBaseRiders(CS.classes, ['moto2', 'motogp']);
  (old.history || []).forEach(h => CS.history.push({ year: h.year, season: h.season, cls: 'moto3', team: h.myTeam, pos: h.myPos, pts: h.myPts, wins: 0, podiums: 0, poles: 0, dnf: 0, age: null, champs: { moto3: h.championName } }));
  // musim berjalan dimulai ulang dari ronde 1 (format data lama tidak kompatibel)
  return CS;
}

// ─────────────────────────────────────────────────────────────
//  HOME
// ─────────────────────────────────────────────────────────────
function renderHome() { stopRaceLoop(); showScreen('home-screen'); document.getElementById('saved-games-list').classList.add('hidden'); }

function renderSavedGamesList() {
  const panel = document.getElementById('saved-games-list');
  panel.classList.remove('hidden');
  const slots = Object.values(getAllSaves());
  if (!slots.length) { panel.innerHTML = '<div class="saved-games-empty">Belum ada permainan yang tersimpan</div>'; return; }
  panel.innerHTML = '';
  slots.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt)).forEach(slot => {
    const d = new Date(slot.savedAt);
    const dateStr = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    let me, clsLabel = 'Moto3';
    if (slot.version === 3) {
      for (const c of CLASS_IDS) { const f = slot.classes[c].riders.find(r => r.isPlayer); if (f) { me = f; clsLabel = CLASSES[c].label; } }
    } else me = slot.riders.find(r => r.isPlayer);
    const row = document.createElement('div');
    row.className = 'saved-game-row';
    const title = slot.mode === 'watch' ? '📺 Mode Menonton'
      : `#${esc(me.number)} ${esc(me.name)} <span class="cls-pill" style="--cc:${(CLASSES[clsLabel.toLowerCase()] || CLASSES.moto3).color}">${clsLabel}</span>`;
    row.innerHTML = `
      <div class="saved-game-info">
        <div class="saved-game-name">${title}</div>
        <div class="saved-game-meta">${slot.phase === 'retired' ? '🏁 PENSIUN · ' : ''}${slot.year} · Ronde ${Math.min(slot.currentRound, TOTAL_ROUNDS)}/${TOTAL_ROUNDS} · ${dateStr}</div>
      </div>
      <div class="saved-game-actions">
        <button class="btn-sg-load">${slot.phase === 'retired' ? '📜 LIHAT' : '▶ LANJUT'}</button>
        <button class="btn-sg-del">✕</button>
      </div>`;
    row.querySelector('.btn-sg-load').onclick = () => { CS = migrateSave(slot); migrateCalendar(); ensureGrid(); if (CS.mode !== 'watch' && CS.trainPts == null) CS.trainPts = 3; saveGame(); VIEW_CLS = isWatch() ? 'motogp' : playerCls(); continueCareer(); };
    row.querySelector('.btn-sg-del').onclick = () => { if (confirm('Hapus save ini?')) { deleteSave(slot.id); renderSavedGamesList(); } };
    panel.appendChild(row);
  });
}

function continueCareer() {
  if (CS.phase === 'retired') { renderCareerSummary(); return; }
  if (CS.phase === 'transfer') { renderTransferScreen(); return; }
  renderChampionshipScreen();
}

// ─────────────────────────────────────────────────────────────
//  SETUP
// ─────────────────────────────────────────────────────────────
function setSetupMode(mode) {
  SETUP_MODE = mode;
  const watch = mode === 'watch';
  document.querySelectorAll('#mode-pick .mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  document.querySelectorAll('[data-career-only]').forEach(el => el.classList.toggle('hidden', watch));
  document.getElementById('my-rider-title').textContent = watch ? '📺 PENGATURAN MENONTON' : '⭐ PEMBALAP ANDA';
  document.getElementById('setup-desc').innerHTML = watch
    ? 'Grid 2026 Moto3, Moto2 &amp; MotoGP terisi otomatis. Sebelum tiap sirkuit, pilih kelas yang ingin Anda tonton — kelas lain tetap berjalan di latar belakang.'
    : 'Grid 2026 Moto3, Moto2 &amp; MotoGP terisi otomatis. Anda tinggal isi <strong>nama, nomor &amp; usia</strong> — motor dikendarai AI.';
  document.querySelector('#start-btn span:last-child').textContent = watch ? 'MULAI MENONTON' : 'MULAI KARIER';
  buildSetupUI();
}

function buildSetupUI() {
  const watch = SETUP_MODE === 'watch';
  const pcls = watch ? 'motogp' : 'moto3';
  document.getElementById('grid-preview-title').textContent = watch
    ? 'GRID MOTOGP · TIM DIURUTKAN DARI YANG TERKUAT · RATING & USIA'
    : 'GRID MOTO3 (KELAS AWAL ANDA) · TIM DIURUTKAN DARI YANG TERKUAT · RATING & USIA';
  const grid = document.getElementById('grid-preview');
  grid.innerHTML = '';
  const myName = document.getElementById('my-name').value.trim();
  const myNum  = document.getElementById('my-number').value.trim();
  [...BASE_TEAMS[pcls]].sort((a, b) => b.rating - a.rating).forEach((team, ti) => {
    const riders = BASE_RIDERS[pcls].filter(r => r[4] === team.id);
    const card = document.createElement('div');
    card.className = 'gp-team' + (!watch && team.id === PLAYER_TEAM ? ' gp-team-me' : '');
    card.style.setProperty('--tc', team.color);
    const rows = riders.map(([name, number, nat, skill, , birth]) => `
      <div class="gp-rider">
        <span class="gp-num" style="background:${team.color};color:${textOn(team.color)}">${number}</span>
        <span class="gp-name">${esc(name)} <small>${natHtml(nat)} · ${START_YEAR - birth} th</small></span>
        <span class="gp-skill">${skill}</span>
      </div>`).join('');
    const meRow = !watch && team.id === PLAYER_TEAM ? `
      <div class="gp-rider gp-me">
        <span class="gp-num" style="background:${team.color};color:${textOn(team.color)}">${myNum ? esc(myNum) : '?'}</span>
        <span class="gp-name">${myName ? esc(myName) : '<i>Pembalap Anda</i>'} <small>⭐ ANDA</small></span>
        <span class="gp-skill">${PLAYER_START_SKILL}</span>
      </div>` : '';
    card.innerHTML = `
      <div class="gp-team-head"><span class="gp-rank">${ti + 1}</span><span class="gp-team-name">${team.name}</span><span class="gp-bike">${team.bike}</span></div>
      <div class="gp-bar"><div style="width:${(team.rating - 60) / 40 * 100}%;background:${team.color}"></div><span>TIM ${team.rating}</span></div>
      ${rows}${meRow}`;
    grid.appendChild(card);
  });
  checkSetupReady();
}

function checkSetupReady() {
  const name = document.getElementById('my-name').value.trim();
  const num  = parseInt(document.getElementById('my-number').value, 10);
  const used = BASE_RIDERS.moto3.map(r => r[1]);
  const note = document.getElementById('my-rider-note');
  const ok = SETUP_MODE === 'watch' || (!!name && num >= 1 && num <= 99 && !used.includes(num));
  if (SETUP_MODE === 'watch') {
    note.innerHTML = 'Anda menjadi penonton: semua kelas berjalan sepanjang musim, termasuk transfer dan promosi pembalap. Di balapan, pilih pembalap mana pun untuk diikuti kamera.';
    document.getElementById('start-btn').disabled = false;
    document.getElementById('setup-hint').textContent = 'Siap menonton musim 2026';
    return;
  }
  document.getElementById('setup-hint').textContent = 'Isi nama dan nomor motor (1–99, belum dipakai) untuk memulai';
  if (num && used.includes(num)) note.innerHTML = `⚠️ Nomor <b>${num}</b> sudah dipakai ${esc(BASE_RIDERS.moto3.find(r => r[1] === num)[0])} di Moto3.`;
  else note.innerHTML = `Anda mulai di <b>Moto3 · CIP Green Power</b> (tim terlemah) dengan rating <b>${PLAYER_START_SKILL}</b>. Tampil bagus → naik ke <b>Moto2</b> lalu <b>MotoGP</b>. Kapan pensiun, Anda yang tentukan.`;
  document.getElementById('start-btn').disabled = !ok;
}

// ─────────────────────────────────────────────────────────────
//  HASIL BALAPAN — dipakai race utama & simulasi latar belakang
// ─────────────────────────────────────────────────────────────
function awardRace(cls, round, finishIds, dnfIds, gridOf, fastestId) {
  finishIds.forEach((id, i) => {
    const r = riderOf(id); const pts = POINTS[i] || 0;
    r.pts += pts; r.career.pts += pts; r.career.starts++;
    if (i === 0) { r.wins++; r.career.wins++; }
    if (i < 3) { r.podiums++; r.career.podiums++; }
    r.results.push({ round, pos: i + 1, pts, grid: gridOf[id] });
    teamOf(r.teamId).pts += pts;
  });
  const wet = avgWet(raceWeather(cls, round));
  dnfIds.forEach(id => {
    const r = riderOf(id); r.dnf++; r.career.starts++;
    const inj = rollInjury(r, round, wet);
    r.results.push({ round, pos: null, pts: 0, grid: gridOf[id], dnf: true, inj: inj || undefined });
  });
  const poleId = Object.keys(gridOf).find(id => gridOf[id] === 1);
  if (poleId !== undefined) { const p = riderOf(Number(poleId)); p.poles++; p.career.poles++; }
  C(cls).results.push({ round, winnerId: finishIds[0], order: finishIds, dnf: dnfIds, fastestId });
}

// ── Kualifikasi ──
// Hasil kualifikasi per ronde & kelas disimpan di CS.quali; dari sesi yang ditonton,
// atau disimulasikan otomatis saat dibutuhkan (balapan / kelas latar belakang).
function qualiStore() {
  if (!CS.quali || CS.quali.season !== CS.season) CS.quali = { season: CS.season, data: {} };
  return CS.quali.data;
}
function qualiDone(cls, round) { const d = qualiStore()[round]; return !!(d && d[cls]); }
function simQuali(cls, round) {
  const lapReal = CIRCUITS[round].realLap * CLASSES[cls].lapFactor;
  const w = qualiWet(round);
  return gridRiders(cls).map(r => ({ id: r.id, time: lapReal * (1 + (95 - racePerf(r, round, { wet: w })) * PERF_K + gauss() * 0.0028 * (1 + w)) * (1 + 0.085 * w) }))
    .sort((a, b) => a.time - b.time);
}
function setQuali(cls, round, list, watched) {
  if (list[0] && !list[0].noTime) checkLapRecord('quali', round, cls, list[0].time, list[0].id);
  const d = qualiStore(); (d[round] = d[round] || {})[cls] = { list, watched: !!watched };
}
function qualiFor(cls, round) {
  const d = qualiStore();
  let q = d[round] && d[round][cls];
  if (!q) { setQuali(cls, round, simQuali(cls, round), false); q = d[round][cls]; }
  // pembalap yang tidak ada di daftar (mis. baru bergabung) ditaruh di belakang
  const ids = new Set(gridRiders(cls).map(r => r.id));
  const list = q.list.filter(x => ids.has(x.id));
  const maxT = list.length ? list[list.length - 1].time : 100;
  gridRiders(cls).forEach(r => { if (!list.some(x => x.id === r.id)) list.push({ id: r.id, time: maxT + 1 + Math.random() }); });
  return { list, watched: q.watched };
}

function quickRace(cls, round) {
  const riders = gridRiders(cls);
  const quali = qualiFor(cls, round).list;
  const gridOf = {}; quali.forEach((q, i) => { gridOf[q.id] = i + 1; });
  const W = raceWeather(cls, round), aw = avgWet(W), mixed = W.type === 'rain' || W.type === 'drying';
  const res = riders.map(r => {
    const a = ensureAttrs(r);
    const perf = racePerf(r, round, { wet: aw }) + a.overtake * 0.08 + a.tyre * 0.1 * (CIRCUITS[round].wear || 1), form = gauss() * 2.0 * (1 + aw * 0.5);
    let t = lapsFor(cls, round) * (1 + (95 - perf - form) * PERF_K) * (1 + 0.085 * aw) + gauss() * 0.002 + gridOf[r.id] * 0.0006;
    if (mixed) t += Math.abs(gauss()) * 0.012;          // untung-rugi waktu masuk pit
    if (Math.random() < clamp(0.35 * (1 + (85 - r.skill) / 30), 0.1, 0.7)) t += rand(0.015, 0.04);
    const crash = Math.random() < clamp(0.04 * (1 + (85 - r.skill) / 25), 0.015, 0.09) * (1 + 1.3 * aw - a.wet * 0.05 * aw) + (mixed ? 0.02 : 0);
    return { id: r.id, t, crash };
  });
  const fin = res.filter(x => !x.crash).sort((a, b) => a.t - b.t);
  awardRace(cls, round, fin.map(x => x.id), res.filter(x => x.crash).map(x => x.id), gridOf, fin[0]?.id);
}

// ─────────────────────────────────────────────────────────────
//  CHAMPIONSHIP SCREEN (dengan tab kelas)
// ─────────────────────────────────────────────────────────────
function renderChampionshipScreen() {
  stopRaceLoop();
  showScreen('championship-screen');
  const watch = isWatch();
  const myCls = watch ? null : playerCls();
  if (!VIEW_CLS) VIEW_CLS = myCls || 'motogp';
  const cls = VIEW_CLS;
  const final = CS.currentRound >= TOTAL_ROUNDS;
  const me = playerRider();
  document.getElementById('champ-title').textContent = final ? `🏆 AKHIR MUSIM ${CS.year}` : `MUSIM ${CS.year}`;
  document.getElementById('champ-progress-label').textContent = watch
    ? `Ronde ${CS.currentRound}/${TOTAL_ROUNDS} · 📺 Mode menonton · ${lapsLabel()}`
    : `Ronde ${CS.currentRound}/${TOTAL_ROUNDS} · Anda: ${CLASSES[myCls].label}, ${teamOf(me.teamId).name}, usia ${ageOf(me)} · ${lapsLabel()}`;

  // tabs
  const tabs = document.getElementById('class-tabs');
  tabs.innerHTML = CLASS_IDS.map(c => `<button class="cls-tab ${c === cls ? 'active' : ''}" data-cls="${c}" style="--cc:${CLASSES[c].color}">
      ${CLASSES[c].label}${c === myCls ? ' <span class="me-tag">ANDA</span>' : ''}</button>`).join('');
  tabs.querySelectorAll('.cls-tab').forEach(b => b.onclick = () => { VIEW_CLS = b.dataset.cls; renderChampionshipScreen(); });

  // drivers
  const el = document.getElementById('driver-standings'); el.innerHTML = '';
  const hdr = document.createElement('div'); hdr.className = 'drv-row drv-head';
  hdr.innerHTML = `<div></div><div></div><div>PEMBALAP</div><div>USIA</div><div title="Rating">RTG</div><div>WIN</div><div>POD</div><div style="text-align:right">PTS</div>`;
  el.appendChild(hdr);
  const sorted = standings(cls);
  const leaderPts = sorted[0].pts;
  document.getElementById('ach-btn').classList.toggle('hidden', watch);
  if (!watch && cls === myCls) { const gb = document.createElement('div'); gb.innerHTML = goalsHtml(final, true); el.appendChild(gb.firstElementChild); }
  const rival = playerRival();
  if (rival && cls === myCls) {
    const box = document.createElement('div'); box.className = 'rival-strip';
    box.innerHTML = h2hHtml(me, rival, '⚔️ RIVAL MUSIM INI', true);
    el.appendChild(box);
  } else if (C(cls).results.length && sorted[1] && (watch || cls !== myCls)) {
    const box = document.createElement('div'); box.className = 'rival-strip';
    box.innerHTML = h2hHtml(sorted[0], sorted[1], final ? '🏆 DUEL GELAR' : '🏆 PEREBUTAN GELAR', true);
    el.appendChild(box);
  }
  const out = C(cls).riders.filter(r => r.injury > 0);
  if (out.length && !final) {
    const strip = document.createElement('div'); strip.className = 'inj-strip';
    strip.innerHTML = '🚑 Absen: ' + out.map(r => { const sub = C(cls).riders.find(x => x.sub && x.subActive && x.subFor === r.id);
      return `<b>${esc(surname(r.name))}</b> (${injuryLabel(r.injury)} lagi${sub ? `, diganti ${esc(surname(sub.name))}` : ''})`; }).join(' · ');
    el.appendChild(strip);
  }
  sorted.forEach((r, i) => {
    const team = teamOf(r.teamId);
    const row = document.createElement('div');
    row.className = 'drv-row' + (r.isPlayer ? ' drv-me' : '') + (i === 0 ? ' drv-leader' : '');
    row.dataset.teamId = r.teamId;
    row.dataset.rider = r.id; row.classList.add('rider-link');
    row.innerHTML = `
      <div class="driver-row-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num sm" style="background:${team.color};color:${textOn(team.color)}">${r.number}</div>
      <div class="drv-name">${r.isPlayer ? '★ ' : ''}${esc(r.name)} <small class="nat">${natHtml(r.nat)}</small>${r.injury > 0 ? ` <span class="inj-tag" title="Cedera, absen ${injuryLabel(r.injury)} lagi">🚑 ${r.injury}</span>` : ''}${r.sub ? ` <span class="sub-tag" title="Pembalap pengganti">${r.subActive ? 'PENGGANTI' : 'eks-pengganti'}</span>` : ''}${r.career.titles.length ? ` <small class="nat">🏆×${r.career.titles.length}</small>` : ''}<small>${team.name}</small></div>
      <div class="driver-stat">${ageOf(r)}</div>
      <div class="driver-stat">${r.skill}</div>
      <div class="driver-stat gold">${r.wins}</div>
      <div class="driver-stat">${r.podiums}</div>
      <div class="driver-pts">${r.pts}<small>${i ? '-' + (leaderPts - r.pts) : ''}</small></div>`;
    el.appendChild(row);
  });

  // teams
  const tl = document.getElementById('team-standings'); tl.innerHTML = '';
  [...C(cls).teams].sort((a, b) => b.pts - a.pts || b.rating - a.rating).forEach((t, i) => {
    const riders = gridRiders(cls).filter(r => r.teamId === t.id);
    const row = document.createElement('div');
    row.className = 'constructor-row' + (riders.some(r => r.isPlayer) ? ' drv-me' : '');
    row.innerHTML = `
      <div class="constructor-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div style="width:6px;height:30px;border-radius:3px;background:${t.color};box-shadow:0 0 8px ${t.color}"></div>
      <div class="constructor-name">${t.name}<small>${t.bike} · rating tim ${t.rating} · ${riders.map(r => esc(surname(r.name))).join(' & ')}</small></div>
      <div class="constructor-pts">${t.pts}</div>`;
    row.addEventListener('mouseenter', () => document.querySelectorAll('#driver-standings .drv-row[data-team-id]').forEach(d => d.classList.add(d.dataset.teamId === t.id ? 'hl' : 'dim')));
    row.addEventListener('mouseleave', () => document.querySelectorAll('#driver-standings .drv-row').forEach(d => d.classList.remove('hl', 'dim')));
    tl.appendChild(row);
  });

  // calendar
  const cl = document.getElementById('circuit-results-list'); cl.innerHTML = '';
  CIRCUITS.forEach((c, i) => {
    const res = C(cls).results.find(r => r.round === i);
    const row = document.createElement('div'); row.className = 'circuit-result-row';
    let right = '<span class="circuit-result-pending">—</span>';
    if (res) {
      const w = riderOf(res.winnerId), t = w ? teamOf(w.teamId) : null;
      const myRes = me && me.results.find(x => x.round === i);
      right = `<div class="circuit-result-winner">${w ? `<div class="circuit-result-dot" style="background:${t.color}"></div><span>${esc(surname(w.name))}</span>` : ''}
        <span class="my-res">${cls === myCls && myRes ? (myRes.dnf ? 'Anda: DNF' : 'Anda: P' + myRes.pos) : ''}</span></div>`;
    } else if (i === CS.currentRound) right = `<span class="now-tag">▶ BERIKUTNYA</span>`;
    row.innerHTML = `<div class="circuit-result-round">${i + 1}</div><div class="circuit-result-name">${c.name} <small>${c.country}</small></div>${right}`;
    cl.appendChild(row);
  });

  renderHistoryList(document.getElementById('career-history'));

  // banner & footer
  const banner = document.getElementById('final-champion-banner');
  const footer = document.getElementById('champ-footer'); footer.innerHTML = '';
  if (final) {
    banner.classList.remove('hidden');
    banner.innerHTML = `<div class="fb-label">JUARA DUNIA ${CS.year}</div><div class="fb-champs">` + CLASS_IDS.map(c => {
      const ch = standings(c)[0], t = teamOf(ch.teamId);
      return `<div class="fb-champ ${ch.isPlayer ? 'is-me' : ''}" style="--cc:${CLASSES[c].color}">
        <div class="fb-cls">${CLASSES[c].label}</div>
        <div class="podium-token" style="background:${t.color};color:${textOn(t.color)}">${ch.number}</div>
        <div class="fb-name">${ch.isPlayer ? '★ ' : ''}${esc(ch.name)}</div><div class="fb-sub">${t.short} · ${ch.pts} pts</div></div>`;
    }).join('') + `</div><div class="fb-me">${watch ? '' : standings(myCls)[0].isPlayer ? `🎉 ANDA JUARA DUNIA ${CLASSES[myCls].label.toUpperCase()}!` : `Anda finis P${standings(myCls).indexOf(me) + 1} di ${CLASSES[myCls].label} dengan ${me.pts} poin`}</div>`;
    footer.appendChild(btn('btn-continue-race', '🔁 AKHIR MUSIM: TRANSFER & PROMOSI', () => { prepareSeasonEnd(); renderTransferScreen(); }));
    footer.appendChild(btn('btn-to-home', '🏠 MAIN MENU', renderHome));
  } else {
    banner.classList.add('hidden');
    const c = CIRCUITS[CS.currentRound];
    const grp = (label, kinds) => {
      const g = document.createElement('div'); g.className = 'session-group';
      g.innerHTML = `<span class="watch-label">${label}</span>`;
      kinds.forEach(([k, fn, extra]) => {
        const b = btn('btn-continue-race btn-watch', CLASSES[k].label.toUpperCase() + (extra || ''), fn);
        b.style.setProperty('--cc', CLASSES[k].color); g.appendChild(b);
      });
      footer.appendChild(g);
    };
    const order = ['motogp', 'moto2', 'moto3'];
    const done = (k) => qualiDone(k, CS.currentRound) ? ' ✓' : '';
    const ttl = document.createElement('div'); ttl.className = 'session-title';
    const rnd = CS.currentRound, wxi = (k) => ' ' + WEATHER_TXT[raceWeather(k, rnd).type][0];
    ttl.innerHTML = `📍 <b>${c.name}</b> <small>${c.country}</small>`; footer.appendChild(ttl);
    grp(`⏱ Kualifikasi ${qualiWet(rnd) ? '🌧️' : '☀️'}`, order.map(k => [k, () => { VIEW_CLS = k; startQualiSession(k); }, done(k)]));
    if (watch) grp('🏁 Balapan', order.map(k => [k, () => { VIEW_CLS = k; startRound(k); }, wxi(k)]));
    else {
      const g = document.createElement('div'); g.className = 'session-group';
      const W = raceWeather(myCls, rnd);
      if (playerInjured()) {
        g.innerHTML = `<span class="watch-label">🚑 Anda cedera (${injuryLabel(me.injury)} lagi)</span>`;
        g.appendChild(btn('btn-continue-race btn-watch', `📺 TONTON ${CLASSES[myCls].label.toUpperCase()}`, () => { VIEW_CLS = myCls; startRound(myCls); }));
        g.appendChild(btn('btn-continue-race', '⏩ LEWATI RONDE', skipInjuredRound));
      } else {
        g.appendChild(btn('btn-continue-race', `🏁 BALAPAN ${CLASSES[myCls].label.toUpperCase()} ${WEATHER_TXT[W.type][0]}`, () => { VIEW_CLS = null; startRound(); }));
        g.title = 'Prakiraan: ' + WEATHER_TXT[W.type][1];
      }
      footer.appendChild(g);
      footer.appendChild(btn('btn-to-home btn-train' + (CS.trainPts ? ' has-pts' : ''), `🏋️ LATIHAN${CS.trainPts ? ` (${CS.trainPts})` : ''}`, openTraining));
    }
    footer.appendChild(btn('btn-to-home', '🏠 MENU', renderHome));
  }
}
function btn(cls, html, fn) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.onclick = fn; return b; }

function renderHistoryList(el) {
  document.getElementById('history-title').textContent = isWatch() ? '🏆 RIWAYAT JUARA DUNIA' : '📜 RIWAYAT KARIER';
  if (isWatch()) {
    el.innerHTML = CS.history.length ? CS.history.map(h => `
      <div class="circuit-result-row hist-row"><div class="circuit-result-round">${h.year}</div>
        <div class="hist-champs">${CLASS_IDS.slice().reverse().map(c => {
          const r = allRiders().find(x => x.name === h.champs[c]);
          return `<div><span class="cls-pill" style="--cc:${CLASSES[c].color}">${CLASSES[c].label}</span> <span class="${r ? 'rider-link' : ''}" ${r ? `data-rider="${r.id}"` : ''}>${esc(h.champs[c] || '—')}</span></div>`;
        }).join('')}</div></div>`).join('')
      : '<div class="circuit-result-pending" style="padding:6px 2px">Musim pertama — juara dunia tiap musim akan tercatat di sini.</div>';
    return;
  }
  el.innerHTML = CS.history.length ? CS.history.map(h => `
    <div class="circuit-result-row"><div class="circuit-result-round">${h.year}</div>
      <span class="cls-pill" style="--cc:${CLASSES[h.cls].color}">${CLASSES[h.cls].label}</span>
      <div class="circuit-result-name">${h.pos === 1 ? '🏆 JUARA DUNIA' : 'P' + h.pos} · ${h.pts} pts · ${h.wins} win <small>${esc(h.team)}</small></div></div>`).join('')
    : '<div class="circuit-result-pending" style="padding:6px 2px">Musim pertama karier Anda.</div>';
}

// ─────────────────────────────────────────────────────────────
//  AKHIR MUSIM
// ─────────────────────────────────────────────────────────────
function ageDelta(age) {
  if (age <= 19) return randInt(0, 3);
  if (age <= 22) return randInt(0, 2);
  if (age <= 26) return randInt(-1, 1);
  if (age <= 30) return randInt(-1, 1);
  if (age <= 33) return randInt(-2, 0);
  return randInt(-3, -1);
}

function prepareSeasonEnd() {
  if (CS.phase !== 'season') return;
  healAll();   // musim baru: semua pulih, pembalap pengganti kembali jadi pembalap tes
  const news = [];
  const N = (cls, icon, text) => news.push({ cls, icon, text });
  const stand = {};
  CLASS_IDS.forEach(c => { stand[c] = standings(c); stand[c].forEach((r, i) => { r._pos = i + 1; r._cls = c; }); });
  // riwayat per musim untuk setiap pembalap (ditampilkan di popup profil)
  CLASS_IDS.forEach(c => stand[c].forEach(r => {
    const t = teamOf(r.teamId);
    (r.seasons = r.seasons || []).push({ year: CS.year, cls: c, team: t.name, color: t.color, pos: r._pos, pts: r.pts,
      wins: r.wins, podiums: r.podiums, poles: r.poles, dnf: r.dnf, skill: r.skill, champ: r._pos === 1 });
  }));
  const me = playerRider(), myCls = me ? playerCls() : null;
  const goalRes = me ? settleGoals() : null;
  if (me) checkSeasonAchievements(goalRes);
  const nextYear = CS.year + 1;
  const nextAge = (r) => nextYear - r.birth;
  const moved = new Set();
  // Nilai pasar pembalap: kemampuan (skill) jadi faktor utama, ditambah potensi usia dan hasil musim ini.
  const valueOf = (r) => {
    const a = nextAge(r);
    const potential = a <= 19 ? 4 : a <= 22 ? 2.5 : a <= 25 ? 1 : a >= 33 ? -4 : a >= 30 ? -2 : 0;
    const n = C(classOf(r)).riders.length;
    const season = r._pos ? (1 - (r._pos - 1) / Math.max(1, n - 1)) * 6 : 0;   // 0..6
    return r.skill + potential + season + (r.wins ? 1 : 0);
  };
  const avgSkill = (c) => C(c).riders.reduce((t, r) => t + r.skill, 0) / C(c).riders.length;

  // ── juara & riwayat ──
  const champs = {};
  CLASS_IDS.forEach(c => {
    const ch = stand[c][0]; champs[c] = ch.name; ch.career.titles.push({ year: CS.year, cls: c });
    N(c, '🏆', `<b>${esc(ch.name)}</b> Juara Dunia ${CLASSES[c].label} ${CS.year} (${ch.pts} poin, ${ch.wins} kemenangan).`);
  });
  CS.history.push(me ? { year: CS.year, season: CS.season, cls: myCls, team: teamOf(me.teamId).name, pos: me._pos, pts: me.pts, wins: me.wins, podiums: me.podiums, poles: me.poles, dnf: me.dnf, age: ageOf(me), champs }
    : { year: CS.year, season: CS.season, champs });

  allRiders().forEach(ensureContract);
  const expiring = (r) => r.contract <= CS.year;
  const sign = (r, years) => { r.contract = nextYear + years - 1; };
  const vac = { moto3: [], moto2: [], motogp: [] };
  const leave = (r, icon, text) => { vac[r._cls].push(r.teamId); archiveRider(r); removeRider(r); moved.add(r.id); N(r._cls, icon, text); };

  // ── 1. Pensiun (berdasarkan usia) ──
  allRiders().filter(r => !r.isPlayer).forEach(r => {
    const a = nextAge(r); let p = 0;
    if (r._cls === 'motogp') p = a >= 34 ? 0.2 + (a - 34) * 0.15 : 0;
    else if (r._cls === 'moto2') p = a >= 29 ? 0.3 + (a - 29) * 0.2 : 0;
    else p = a >= 24 ? 0.5 : 0;
    if (r.protected && a < 33) p = 0;
    if (Math.random() < p) leave(r, '👋', `<b>${esc(r.name)}</b> (${a - 1} th) ${r._cls === 'motogp' ? 'mengumumkan <b>pensiun</b>' : `meninggalkan ${CLASSES[r._cls].label}`}${r.career.titles.length ? ` dengan ${r.career.titles.length} gelar juara` : ''}.`);
  });

  // ── 2. Kehilangan kursi (3 terbawah, 20%) ──
  CLASS_IDS.forEach(c => stand[c].slice(-3).forEach(r => {
    if (r.isPlayer || r.protected || moved.has(r.id) || !expiring(r) || Math.random() > 0.3) return;
    leave(r, '⬇️', `<b>${esc(r.name)}</b> tidak diperpanjang kontraknya oleh ${teamOf(r.teamId).name}.`);
  }));
  // MotoGP minimal 2 kursi kosong supaya bintang Moto2 bisa naik
  while (vac.motogp.length < 2) {
    const ok = (r) => !r.isPlayer && !r.protected && !moved.has(r.id) && C('motogp').riders.includes(r);
    const rev = [...stand.motogp].reverse();
    const cand = rev.find(r => ok(r) && expiring(r)) || rev.find(ok);
    if (!cand) break;
    leave(cand, '⬇️', expiring(cand) ? `<b>${esc(cand.name)}</b> tidak diperpanjang kontraknya oleh ${teamOf(cand.teamId).name}.`
      : `<b>${esc(cand.name)}</b> diputus kontraknya lebih awal oleh ${teamOf(cand.teamId).name}.`);
  }

  // ── 2b. Talenta mendesak: pembalap kelas bawah yang skill-nya sudah setara kelas atas
  //        membuat tim kelas atas melepas pembalap ber-nilai terendah (maks. 2 per kelas).
  const prospects = (from, to) => C(from).riders.filter(r => !r.isPlayer && !moved.has(r.id) && nextAge(r) <= 25
    && r.skill >= avgSkill(to) - 3).sort((a, b) => valueOf(b) - valueOf(a));
  [['moto2', 'motogp'], ['moto3', 'moto2']].forEach(([from, to]) => {
    let made = 0;
    for (const pr of prospects(from, to)) {
      if (made >= 2 || vac[to].length >= prospects(from, to).length) break;
      const weakest = C(to).riders.filter(r => !r.isPlayer && !r.protected && !moved.has(r.id) && expiring(r))
        .sort((a, b) => valueOf(a) - valueOf(b))[0];
      if (!weakest || valueOf(weakest) >= valueOf(pr) - 2) break;
      leave(weakest, '⬇️', `<b>${esc(weakest.name)}</b> dilepas ${teamOf(weakest.teamId).name} — tim memilih talenta ${CLASSES[from].label} yang lebih menjanjikan.`);
      made++;
    }
  });

  // ── 3. Promosi berantai: Moto2 → MotoGP, lalu Moto3 → Moto2 ──
  //  Kursi terbaik diberikan ke pembalap ber-nilai pasar tertinggi (skill + potensi + hasil), bukan hanya posisi.
  const promote = (from, to) => {
    vac[to].sort((a, b) => teamOf(b).rating - teamOf(a).rating);
    const floor = avgSkill(to) - 8;
    // kontrak habis, atau 3 besar (tim kelas atas membayar klausul pelepasan)
    const cands = C(from).riders.filter(r => !r.isPlayer && !moved.has(r.id) && (r._pos <= 10 || r.skill >= floor) && (expiring(r) || r._pos <= 3))
      .sort((a, b) => valueOf(b) - valueOf(a));
    while (vac[to].length && cands.length) {
      const r = cands.shift(), teamId = vac[to].shift(), old = r.teamId;
      const why = r._pos <= 3 ? `P${r._pos} ${CLASSES[from].label}` : `rating ${r.skill}, P${r._pos} ${CLASSES[from].label}`;
      const buyout = !expiring(r);
      moveRider(r, to, teamId); moved.add(r.id); vac[from].push(old); sign(r, 2);
      r.skill = clamp(r.skill - 3, 60, 97); // adaptasi motor baru
      N(to, '⬆️', `<b>${esc(r.name)}</b> (${why}) naik kelas ke <b>${CLASSES[to].label}</b> bersama ${teamOf(teamId).name} — kontrak 2 tahun${buyout ? ', lewat klausul pelepasan' : ''}.`);
    }
  };
  promote('moto2', 'motogp');
  promote('moto3', 'moto2');
  // sisa kursi Moto2 → rookie dari Moto2 European/JuniorGP
  vac.moto2.forEach(tid => { const r = makeRookie('moto2', tid, 18, 20, 74, 79); moved.add(r.id); sign(r, 2); N('moto2', '🆕', `Rookie <b>${esc(r.name)}</b> (#${r.number}, ${natHtml(r.nat)}, ${nextAge(r)} th) dari Moto2 European Championship bergabung dengan ${teamOf(tid).name}.`); });
  vac.moto2 = [];
  vac.moto3.forEach(tid => { const r = makeRookie('moto3', tid, 15, 17, 69, 77); moved.add(r.id); sign(r, 2); N('moto3', '🆕', `Rookie <b>${esc(r.name)}</b> (#${r.number}, ${natHtml(r.nat)}, ${nextAge(r)} th) dari JuniorGP bergabung dengan ${teamOf(tid).name}.`); });
  vac.moto3 = [];

  // ── 4. Bursa transfer dalam kelas: tim kuat memburu pembalap ber-nilai tinggi ──
  //  Tim diurutkan dari yang terkuat. Bila ada pembalap di tim lebih lemah yang nilainya
  //  jelas di atas pembalap terlemah tim itu, mereka bertukar kursi.
  CLASS_IDS.forEach(c => {
    const tr = teamsByRating(c), rank = (id) => tr.findIndex(t => t.id === id);
    tr.forEach(t => {
      const mine = C(c).riders.filter(x => x.teamId === t.id);
      const out = mine.filter(x => !x.isPlayer && !x.protected && !moved.has(x.id)).sort((a, b) => valueOf(a) - valueOf(b))[0];
      if (!out) return;
      const target = C(c).riders.filter(x => !x.isPlayer && !moved.has(x.id) && expiring(x) && rank(x.teamId) > rank(t.id) && valueOf(x) >= valueOf(out) + 3)
        .sort((a, b) => valueOf(b) - valueOf(a))[0];
      if (!target || Math.random() > 0.8) return;
      const from = target.teamId; target.teamId = out.teamId; out.teamId = from; moved.add(target.id); moved.add(out.id);
      sign(target, randInt(2, 3)); sign(out, randInt(1, 2));
      const reason = target._pos <= 5 ? `P${target._pos} musim ini` : `rating ${target.skill}${nextAge(target) <= 22 ? `, usia ${nextAge(target)}` : ''}`;
      N(c, '🔁', `<b>${t.name}</b> merekrut <b>${esc(target.name)}</b> (${reason}, kontrak s/d ${target.contract}); <b>${esc(out.name)}</b> pindah ke ${teamOf(from).name}.`);
    });
  });
  // ── 4b. Perpanjangan kontrak untuk yang bertahan ──
  CLASS_IDS.forEach(c => C(c).riders.forEach(r => {
    if (r.isPlayer || moved.has(r.id) || !expiring(r)) return;
    const yrs = r._pos <= 5 && nextAge(r) <= 30 ? randInt(2, 3) : randInt(1, 2);
    sign(r, yrs);
    if (r._pos <= 3) N(c, '✍️', `<b>${esc(r.name)}</b> memperpanjang kontrak dengan ${teamOf(r.teamId).name} hingga ${r.contract}.`);
  }));

  // ── 5. Tawaran untuk pemain (mode karier) — juga berdasarkan nilai pasar ──
  const offers = [];
  if (me) {
    const myTr = teamsByRating(myCls), myRank = myTr.findIndex(t => t.id === me.teamId);
    const nxt = CLASSES[myCls].next, myAge = nextAge(me), myVal = valueOf(me);
    const seatIn = (cls, teamId) => C(cls).riders.filter(x => x.teamId === teamId && !x.isPlayer && !x.protected).sort((a, b) => valueOf(a) - valueOf(b))[0];
    const free = expiring(me), buyoutOk = me._pos <= 3;
    const yrs = () => me._pos <= 3 ? randInt(2, 3) : randInt(1, 2);
    if (nxt && (free || buyoutOk)) {
      const byPos = myCls === 'moto3'
        ? (me._pos <= 3 ? 0.95 : me._pos <= 6 ? 0.65 : me._pos <= 10 ? 0.35 : (myAge >= 20 && me._pos <= 15 ? 0.2 : 0))
        : (me._pos <= 3 ? 0.9 : me._pos <= 6 ? 0.55 : me._pos <= 10 ? 0.2 : 0);
      const gap = me.skill - avgSkill(nxt);                  // skill Anda dibanding rata-rata kelas atas
      const bySkill = gap >= -2 ? 0.8 : gap >= -5 ? 0.45 : 0;
      if (Math.random() < Math.max(byPos, bySkill)) {
        const tr = teamsByRating(nxt);
        const strong = me._pos === 1 || gap >= 2;
        const pool = strong ? tr.slice(0, Math.ceil(tr.length * 0.6)) : tr.slice(Math.floor(tr.length / 2));
        shuffle(pool).slice(0, (me._pos <= 3 || gap >= 2) && Math.random() < 0.5 ? 2 : 1).forEach(t => {
          const seat = seatIn(nxt, t.id); if (seat) offers.push({ cls: nxt, teamId: t.id, replaceId: seat.id, status: 'open', promo: true, years: 2, buyout: !free });
        });
      }
    }
    // tim lebih kuat di kelas yang sama tertarik bila nilai Anda di atas pembalap terlemah mereka
    const interested = myTr.filter((t, i) => i < myRank).filter(t => { const st = seatIn(myCls, t.id); return st && valueOf(st) < myVal - 1; });
    const nSame = !interested.length || !free ? 0 : Math.random() < 0.85 ? (interested.length > 1 && (me._pos <= 3 || Math.random() < 0.3) ? 2 : 1) : 0;
    interested.sort((a, b) => b.rating - a.rating + (Math.random() - 0.5) * 8).slice(0, nSame)
      .forEach(t => offers.push({ cls: myCls, teamId: t.id, replaceId: seatIn(myCls, t.id).id, status: 'open', promo: false, years: yrs() }));
    // tim sendiri menawarkan perpanjangan bila kontrak habis
    if (free) offers.push({ cls: myCls, teamId: me.teamId, status: 'open', renew: true, years: me._pos <= 10 ? 2 : 1 });
  }

  // ── 6. Perkembangan skill (usia) & rating tim ──
  const oldSkill = me ? me.skill : 0;
  const before = new Map(allRiders().map(r => [r.id, r.skill]));
  allRiders().forEach(r => {
    let d = ageDelta(nextAge(r));
    if (r.isPlayer) d += 1 + (r._pos <= 10 ? 1 : 0) + (r.wins > 0 ? 1 : 0); // bakat + hasil
    else if (r._pos && r._pos <= 5) d += 1;
    // makin dekat puncak, makin sulit berkembang (persaingan di papan atas tetap ketat)
    if (d > 0 && r.skill >= 88) d = Math.max(0, d - 1 - (r.skill >= 91 ? 1 : 0));
    if (!r.isPlayer && r.skill >= 92 && Math.random() < 0.4) d -= 1;
    r.skill = clamp(r.skill + d, 60, 97);
    // atribut AI ikut berkembang: muda menguat di satu bidang, tua mulai menurun
    if (!r.isPlayer) {
      const a = ensureAttrs(r), k = pick(ATTRS)[0], age = nextAge(r);
      if (age <= 23 && Math.random() < 0.5) a[k] = Math.min(ATTR_MAX, a[k] + 1);
      else if (age >= 31 && Math.random() < 0.4) a[k] = Math.max(ATTR_MIN, a[k] - 1);
    }
  });
  CLASS_IDS.forEach(c => {
    const maxPts = Math.max(...C(c).teams.map(x => x.pts));
    // rating motor bergerak acak, tapi perlahan kembali ke rata-rata kelas agar jarak tim tidak terus melebar
    const base = BASE_TEAMS[c].reduce((t, x) => t + x.rating, 0) / BASE_TEAMS[c].length;
    C(c).teams.forEach(t => {
      t.oldRating = t.rating;
      t.rating = clamp(t.rating + randInt(-2, 2) + (t.pts === maxPts ? 1 : 0) + Math.round((base - t.rating) * 0.2), 68, 96);
    });
  });
  CS.news = news; CS.offers = offers;
  CS.myProgress = me ? { old: oldSkill, now: me.skill, age: nextAge(me) } : null;
  if (me) {   // poin latihan musim dingin: makin bagus hasilnya, makin banyak
    const gain = 2 + (me._pos <= 10 ? 1 : 0) + (me._pos <= 3 ? 1 : 0) + (me.wins > 0 ? 1 : 0);
    CS.trainPts = (CS.trainPts || 0) + gain; CS.myProgress.train = gain + (goalRes ? goalRes.done : 0); CS.myProgress.goals = goalRes;
  }
  allRiders().forEach(r => { delete r._pos; delete r._cls; });
  // pembalap yang paling berkembang (ditampilkan di layar transfer)
  CS.risers = allRiders().filter(r => before.has(r.id) && !r.isPlayer).map(r => ({ id: r.id, d: r.skill - before.get(r.id) }))
    .sort((a, b) => b.d - a.d).slice(0, 6);
  CS.phase = 'transfer';
  saveGame();
}

// ─────────────────────────────────────────────────────────────
//  TRANSFER SCREEN
// ─────────────────────────────────────────────────────────────
function renderTransferScreen() {
  stopRaceLoop();
  showScreen('transfer-screen');
  const watch = isWatch();
  document.getElementById('offers-title').textContent = watch ? '🔭 PEMBALAP PALING BERKEMBANG' : '📨 TAWARAN UNTUK ANDA';
  document.getElementById('progress-title').classList.toggle('hidden', watch);
  document.getElementById('my-progress').classList.toggle('hidden', watch);
  document.getElementById('retire-btn').classList.toggle('hidden', watch);
  if (watch) { renderWatchTransfer(); return; }
  const me = playerRider(), myCls = playerCls(), myTeam = teamOf(me.teamId);
  const age = CS.year + 1 - me.birth;
  document.getElementById('transfer-sub').textContent = `Menuju musim ${CS.year + 1} · usia Anda ${age} tahun`;

  const ol = document.getElementById('offers-list'); ol.innerHTML = '';
  if (!CS.offers.length) ol.innerHTML = `<div class="offer-card empty">Belum ada tawaran tahun ini. Anda tetap di <b>${CLASSES[myCls].label} · ${myTeam.name}</b> (kontrak s/d ${ensureContract(me)}).<br><small>${CLASSES[myCls].next ? `Finis di 6 besar untuk menarik tim ${CLASSES[CLASSES[myCls].next].label}, atau jauh di atas level tim Anda untuk tim yang lebih kuat.` : 'Finis jauh di atas level tim Anda untuk menarik tim yang lebih kuat.'}</small></div>`;
  CS.offers.forEach((o, i) => {
    const t = teamOf(o.teamId), seat = riderOf(o.replaceId);
    const yrsTxt = o.years ? `📝 Kontrak <b>${o.years} tahun</b> (s/d ${CS.year + o.years})${o.buyout ? ' · tim membayar klausul pelepasan Anda' : ''}` : '';
    if (o.renew) {
      const card = document.createElement('div');
      card.className = 'offer-card ' + o.status; card.style.setProperty('--tc', t.color);
      card.innerHTML = `<div class="offer-head"><span class="offer-dot" style="background:${t.color}"></span><b>${t.name}</b>
          <span class="cls-pill" style="--cc:${CLASSES[o.cls].color}">✍️ PERPANJANG</span></div>
        <div class="offer-body">Tim Anda saat ini menawarkan perpanjangan kontrak.<br>${yrsTxt}<br><small>Bila tidak ada tawaran yang diterima, Anda otomatis bertahan 1 musim.</small></div>
        <div class="offer-actions">${o.status === 'open' ? '<button class="btn-accept">✔ TERIMA</button><button class="btn-reject">✕ TOLAK</button>'
          : o.status === 'accepted' ? '<span class="pos-gain">✔ Kontrak diperpanjang!</span>' : o.status === 'void' ? '<span class="pos-same">Gugur (Anda menerima tawaran lain)</span>' : '<span class="pos-loss">✕ Ditolak</span>'}</div>`;
      if (o.status === 'open') {
        card.querySelector('.btn-accept').onclick = () => acceptOffer(i);
        card.querySelector('.btn-reject').onclick = () => { o.status = 'rejected'; saveGame(); renderTransferScreen(); };
      }
      ol.appendChild(card); return;
    }
    const card = document.createElement('div');
    card.className = 'offer-card ' + o.status + (o.promo ? ' promo' : '');
    card.style.setProperty('--tc', t.color);
    card.innerHTML = `
      <div class="offer-head"><span class="offer-dot" style="background:${t.color}"></span><b>${t.name}</b>
        <span class="cls-pill" style="--cc:${CLASSES[o.cls].color}">${o.promo ? '⬆️ NAIK KE ' : ''}${CLASSES[o.cls].label}</span></div>
      <div class="offer-body">
        Rating tim <b>${t.rating}</b> <span class="vs">vs</span> tim Anda <b>${myTeam.rating}</b>${o.promo ? ` <small>(kelas lebih tinggi)</small>` : ' ' + deltaHtml(t.rating - myTeam.rating)}<br>
        ${seat ? `Menggantikan <b>${esc(seat.name)}</b> (${seat.pts} pts) — ${o.promo ? 'dia akan kehilangan kursinya.' : `dia pindah ke ${myTeam.name}.`}` : ''}
        ${yrsTxt ? '<br>' + yrsTxt : ''}
        ${o.promo ? '<br><small>⚠️ Motor lebih kencang & lawan lebih berat: rating Anda turun 2 saat adaptasi.</small>' : ''}
      </div>
      <div class="offer-actions">${o.status === 'open' ? `<button class="btn-accept">✔ TERIMA</button><button class="btn-reject">✕ TOLAK</button>`
        : o.status === 'accepted' ? '<span class="pos-gain">✔ DITERIMA — kontrak ditandatangani!</span>' : o.status === 'void' ? '<span class="pos-same">Gugur (Anda menerima tawaran lain)</span>' : '<span class="pos-loss">✕ Ditolak</span>'}</div>`;
    if (o.status === 'open') {
      card.querySelector('.btn-accept').onclick = () => acceptOffer(i);
      card.querySelector('.btn-reject').onclick = () => { o.status = 'rejected'; saveGame(); renderTransferScreen(); };
    }
    ol.appendChild(card);
  });

  const p = CS.myProgress;
  const retireHint = age >= 40 ? '<br><b class="pos-loss">Usia 40: musim ini adalah akhir karier Anda — silakan pensiun.</b>'
    : age >= 34 ? '<br><small>Usia 34+: kemampuan mulai menurun tiap musim. Mungkin saatnya memikirkan pensiun?</small>' : '';
  document.getElementById('my-progress').innerHTML = `
    <div class="offer-card"><div class="offer-body">
      ⭐ <b>${esc(me.name)}</b> #${me.number} · ${age} tahun · <b>${CLASSES[myCls].label}</b> · ${myTeam.name}<br>
      Rating pembalap: <b>${p.old}</b> → <b>${me.skill}</b> ${deltaHtml(me.skill - p.old)}${retireHint}
      <br>📝 Kontrak: <b>${me.contract >= CS.year + 1 ? `s/d ${me.contract}` : 'habis'}</b> <small>— tim lain hanya bisa merekrut Anda saat kontrak habis (kecuali promosi kelas untuk pembalap 3 besar).</small>
      ${p.goals ? `<br>🎯 Target tim: <b>${p.goals.done}/${p.goals.total}</b> tercapai` : ''}
      ${p.train ? `<br>🏋️ +${p.train} poin latihan · total <b>${CS.trainPts || 0}</b> belum dipakai <button class="btn-train-open" onclick="openTraining()">LATIHAN</button>` : ''}
    </div></div>`;

  // news per kelas, kelas pemain di atas
  const order = [myCls, ...CLASS_IDS.filter(c => c !== myCls)];
  document.getElementById('transfer-news').innerHTML = order.map(c => {
    const items = CS.news.filter(n => n.cls === c);
    return `<div class="news-cls" style="--cc:${CLASSES[c].color}">${CLASSES[c].label}</div>` +
      (items.length ? items.map(n => `<div class="news-row"><span>${n.icon}</span><div>${n.text}</div></div>`).join('') : '<div class="news-row"><span>🔒</span><div>Tidak ada perubahan.</div></div>');
  }).join('');

  const startBtn = document.getElementById('start-season-btn');
  startBtn.disabled = age >= 40;
  startBtn.style.opacity = age >= 40 ? .4 : 1;
}

function renderTransferNews(first) {
  const order = [first, ...CLASS_IDS.filter(c => c !== first)];
  document.getElementById('transfer-news').innerHTML = order.map(c => {
    const items = CS.news.filter(n => n.cls === c);
    return `<div class="news-cls" style="--cc:${CLASSES[c].color}">${CLASSES[c].label}</div>` +
      (items.length ? items.map(n => `<div class="news-row"><span>${n.icon}</span><div>${n.text}</div></div>`).join('') : '<div class="news-row"><span>🔒</span><div>Tidak ada perubahan.</div></div>');
  }).join('');
}

function renderWatchTransfer() {
  document.getElementById('transfer-sub').textContent = `Menuju musim ${CS.year + 1} · 📺 Mode menonton`;
  const risers = (CS.risers || []).map(x => ({ r: riderOf(x.id), d: x.d })).filter(x => x.r);
  document.getElementById('offers-list').innerHTML = risers.length ? risers.map(({ r, d }) => {
    const t = teamOf(r.teamId);
    return `<div class="offer-card rider-link" data-rider="${r.id}" style="--tc:${t.color}"><div class="offer-head"><span class="offer-dot" style="background:${t.color}"></span>
      <b>${esc(r.name)}</b><span class="cls-pill" style="--cc:${CLASSES[t.cls].color}">${CLASSES[t.cls].label}</span></div>
      <div class="offer-body">Rating <b>${r.skill}</b> ${deltaHtml(d)} · usia ${CS.year + 1 - r.birth} · ${t.name}</div></div>`;
  }).join('') : '<div class="offer-card empty">Tidak ada data perkembangan.</div>';
  renderTransferNews('motogp');
  const startBtn = document.getElementById('start-season-btn');
  startBtn.disabled = false; startBtn.style.opacity = 1;
}

function acceptOffer(i) {
  const o = CS.offers[i];
  const me = playerRider(), oldCls = playerCls(), oldTeam = me.teamId;
  const seat = riderOf(o.replaceId);
  if (o.years) me.contract = CS.year + o.years;
  if (o.renew) {
    CS.news.unshift({ cls: o.cls, icon: '✍️', text: `<b>${esc(me.name)}</b> memperpanjang kontrak dengan ${teamOf(o.teamId).name} hingga ${me.contract}.` });
  } else if (o.promo) {
    if (seat) { archiveRider(seat); removeRider(seat); CS.news.unshift({ cls: o.cls, icon: '⬇️', text: `<b>${esc(seat.name)}</b> kehilangan kursi di ${teamOf(o.teamId).name} untuk memberi tempat bagi Anda.` }); }
    moveRider(me, o.cls, o.teamId);
    me.skill = clamp(me.skill - 2, 60, 97);
    const rk = oldCls === 'moto3' ? makeRookie('moto3', oldTeam, 15, 17, 69, 77) : makeRookie(oldCls, oldTeam, 18, 20, 74, 79);
    rk.contract = CS.year + 2;
    CS.news.unshift({ cls: oldCls, icon: '🆕', text: `Rookie <b>${esc(rk.name)}</b> (#${rk.number}) mengisi kursi yang Anda tinggalkan di ${teamOf(oldTeam).name}.` });
    CS.news.unshift({ cls: o.cls, icon: '⭐', text: `<b>${esc(me.name)}</b> resmi <b>naik ke ${CLASSES[o.cls].label}</b> bersama ${teamOf(o.teamId).name}!` });
  } else {
    me.teamId = o.teamId; if (seat) { seat.teamId = oldTeam; seat.contract = CS.year + 1; }
    CS.news.unshift({ cls: o.cls, icon: '⭐', text: `<b>${esc(me.name)}</b> bergabung dengan <b>${teamOf(o.teamId).name}</b>!${seat ? ` ${esc(seat.name)} pindah ke ${teamOf(oldTeam).name}.` : ''}` });
  }
  o.status = 'accepted';
  CS.offers.forEach((x, j) => { if (j !== i && x.status === 'open') x.status = 'void'; });
  saveGame();
  showToast(`✔ Kontrak ${o.years || ''} tahun: ${CLASSES[o.cls].label} · ${teamOf(o.teamId).name}`);
  renderTransferScreen();
}

function startNewSeason() {
  CS.offers.forEach(o => { if (o.status === 'open') o.status = 'rejected'; });
  const me = playerRider();
  if (me && ensureContract(me) <= CS.year) me.contract = CS.year + 1;   // tanpa kesepakatan baru: bertahan 1 musim
  CS.season++; CS.year++;
  CS.currentRound = 0;
  CLASS_IDS.forEach(c => {
    C(c).results = [];
    C(c).riders.forEach(r => { r.pts = 0; r.wins = 0; r.podiums = 0; r.poles = 0; r.dnf = 0; r.results = []; });
    C(c).teams.forEach(t => { t.pts = 0; delete t.oldRating; });
  });
  CS.phase = 'season'; CS.news = null; CS.offers = null; CS.myProgress = null;
  VIEW_CLS = isWatch() ? 'motogp' : playerCls();
  checkClassAchievements();
  saveGame();
  renderChampionshipScreen();
}

// ─────────────────────────────────────────────────────────────
//  PENSIUN & RINGKASAN KARIER
// ─────────────────────────────────────────────────────────────
function retirePlayer() {
  const me = playerRider();
  if (!confirm(`Yakin ${me.name} pensiun sekarang? Karier akan berakhir dan tidak bisa dilanjutkan.`)) return;
  CS.phase = 'retired';
  archiveRider(playerRider());
  CS.retiredYear = CS.year;
  CS.offers?.forEach(o => { if (o.status === 'open') o.status = 'rejected'; });
  saveGame();
  renderCareerSummary();
}

function renderCareerSummary() {
  stopRaceLoop();
  showScreen('career-screen');
  const me = playerRider(), H = CS.history;
  const team = teamOf(me.teamId);
  const titles = me.career.titles;
  const first = H[0], last = H[H.length - 1];
  const tCount = (c) => titles.filter(t => t.cls === c).length;
  const classesRaced = [...new Set(H.map(h => h.cls))];
  const best = {}; classesRaced.forEach(c => { best[c] = Math.min(...H.filter(h => h.cls === c).map(h => h.pos)); });
  const teams = [...new Set(H.map(h => h.team))];
  const verdict = titles.some(t => t.cls === 'motogp') ? '👑 LEGENDA MOTOGP'
    : tCount('moto2') || tCount('moto3') ? '🏆 JUARA DUNIA'
    : me.career.wins >= 10 ? '🔥 PEMENANG SERI' : me.career.wins > 0 ? '🏁 PEMENANG GRAND PRIX'
    : me.career.podiums > 0 ? '🥉 PEMBALAP PODIUM' : '🛵 PEJUANG GRID';
  document.getElementById('career-content').innerHTML = `
    <div class="cs-hero" style="--tc:${team.color}">
      <div class="cs-num" style="background:${team.color};color:${textOn(team.color)}">${me.number}</div>
      <div>
        <div class="cs-name">${esc(me.name)}</div>
        <div class="cs-sub">${natHtml(me.nat)} · ${first ? first.year : CS.year}–${last ? last.year : CS.year} · ${H.length} musim · pensiun di usia ${CS.year - me.birth}</div>
        <div class="cs-verdict">${verdict}</div>
      </div>
    </div>
    <div class="cs-stats">
      ${[['Gelar MotoGP', tCount('motogp')], ['Gelar Moto2', tCount('moto2')], ['Gelar Moto3', tCount('moto3')],
         ['Kemenangan', me.career.wins], ['Podium', me.career.podiums], ['Pole', me.career.poles],
         ['Start', me.career.starts], ['Total poin', me.career.pts], ['Tim', teams.length]]
        .map(([l, v]) => `<div class="cs-stat"><b>${v}</b><span>${l}</span></div>`).join('')}
    </div>
    <div class="cs-best">${classesRaced.map(c => `<span class="cls-pill" style="--cc:${CLASSES[c].color}">${CLASSES[c].label}: terbaik ${best[c] === 1 ? '🏆 JUARA' : 'P' + best[c]}</span>`).join(' ')}</div>
    <div class="champ-section-title" style="margin-top:22px">📜 MUSIM DEMI MUSIM</div>
    <div class="cs-table">
      <div class="cs-row cs-head"><div>TAHUN</div><div>USIA</div><div>KELAS</div><div>TIM</div><div>POS</div><div>WIN</div><div>POD</div><div>PTS</div></div>
      ${H.map(h => `<div class="cs-row ${h.pos === 1 ? 'cs-title' : ''}"><div>${h.year}</div><div>${h.age ?? '—'}</div>
        <div><span class="cls-pill" style="--cc:${CLASSES[h.cls].color}">${CLASSES[h.cls].label}</span></div>
        <div>${esc(h.team)}</div><div>${h.pos === 1 ? '🏆' : 'P' + h.pos}</div><div>${h.wins}</div><div>${h.podiums}</div><div>${h.pts}</div></div>`).join('')}
    </div>`;
}


// ─────────────────────────────────────────────────────────────
//  PROFIL PEMBALAP (popup riwayat karier) — klik nama pembalap di mana saja
// ─────────────────────────────────────────────────────────────
function showRiderCard(id) {
  const r = riderOf(Number(id)); if (!r) return;
  const t = teamOf(r.teamId), cls = classOf(r), cr = r.career;
  const pos = standings(cls).indexOf(r) + 1;
  const titles = cr.titles.map(x => `${CLASSES[x.cls].label} ${x.year}`);
  const stat = (v, l) => `<div class="rc-stat"><b>${v}</b><span>${l}</span></div>`;
  const rows = [...(r.seasons || [])].reverse().map(x => `
    <tr class="${x.champ ? 'rc-champ' : ''}"><td>${x.year}</td><td><span class="cls-pill" style="--cc:${CLASSES[x.cls].color}">${CLASSES[x.cls].label}</span></td>
      <td><i class="rc-dot" style="background:${x.color}"></i>${esc(x.team)}</td><td>${x.champ ? '🏆 ' : ''}P${x.pos}</td><td>${x.pts}</td><td>${x.wins}</td><td>${x.podiums}</td><td>${x.skill}</td></tr>`).join('');
  const done = C(cls).results.length;
  const now = `<tr class="rc-now"><td>${CS.year}</td><td><span class="cls-pill" style="--cc:${CLASSES[cls].color}">${CLASSES[cls].label}</span></td>
    <td><i class="rc-dot" style="background:${t.color}"></i>${esc(t.name)}</td><td>${done ? 'P' + pos : '—'}</td><td>${r.pts}</td><td>${r.wins}</td><td>${r.podiums}</td><td>${r.skill}</td></tr>`;
  const box = document.getElementById('rider-card');
  box.querySelector('.rc-body').innerHTML = `
    <div class="rc-head" style="--tc:${t.color}">
      <div class="podium-token rc-num" style="background:${t.color};color:${textOn(t.color)}">${r.number}</div>
      <div><div class="rc-name">${r.isPlayer ? '★ ' : ''}${esc(r.name)} <small>${natHtml(r.nat)}</small></div>
        <div class="rc-sub">${CLASSES[cls].label} · ${esc(t.name)} · usia ${ageOf(r)} · rating ${r.skill} · ${contractText(r)}${r.injury > 0 ? ` · <span class="inj-tag">🚑 cedera, absen ${injuryLabel(r.injury)} lagi</span>` : ''}${r.sub ? ' · <span class="sub-tag">pembalap pengganti</span>' : ''}</div></div>
    </div>
    ${titles.length ? `<div class="rc-titles">🏆 Juara Dunia: ${titles.join(' · ')}</div>` : ''}
    <div class="rc-attrs">${ATTRS.map(([k, label, icon]) => { const v = attrVal(r, k), o = ensureAttrs(r)[k];
      return `<div class="rc-attr"><span>${icon} ${label}</span><div class="rc-bar"><i style="width:${(v - 40) / 59 * 100}%;background:${o >= 3 ? '#4cdf7a' : o <= -3 ? '#ff6b6b' : '#6fa8ff'}"></i></div><b>${v}</b></div>`; }).join('')}</div>
    <div class="rc-stats">${stat(cr.starts, 'Start')}${stat(cr.wins, 'Menang')}${stat(cr.podiums, 'Podium')}${stat(cr.poles, 'Pole')}${stat(cr.pts, 'Poin')}${stat(titles.length, 'Gelar')}</div>
    <div class="rc-table-wrap"><table class="rc-table"><thead><tr><th>Tahun</th><th>Kelas</th><th>Tim</th><th>Pos</th><th>Poin</th><th>Win</th><th>Pod</th><th>RTG</th></tr></thead>
      <tbody>${now}${rows}</tbody></table></div>
    <div class="rc-note">Riwayat tercatat sejak musim ${START_YEAR}. Baris pertama = musim berjalan${done ? ` (${done}/${TOTAL_ROUNDS} ronde)` : ''}.</div>
    <div class="rc-h2h"><label>⚔️ Head-to-head musim ini vs <select id="rc-h2h-sel">${standings(cls).filter(x => x !== r).map(x =>
      `<option value="${x.id}">${x.isPlayer ? '★ ' : ''}${esc(x.name)}</option>`).join('')}</select></label><div id="rc-h2h-out"></div></div>`;
  const sel = box.querySelector('#rc-h2h-sel');
  const me = playerRider(), def = r.isPlayer ? playerRival() : (me && classOf(me) === cls && me !== r ? me : standings(cls).find(x => x !== r));
  if (def) sel.value = def.id;
  const draw = () => { const o = riderOf(Number(sel.value)); box.querySelector('#rc-h2h-out').innerHTML = o ? h2hHtml(r, o) : ''; };
  sel.onchange = draw; draw();
  box.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-rider]');
  if (el && !el.closest('.tower')) { showRiderCard(el.dataset.rider); return; }
  const box = document.getElementById('rider-card');
  if (box && !box.classList.contains('hidden') && (e.target === box || e.target.closest('.rc-close'))) box.classList.add('hidden');
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.getElementById('rider-card')?.classList.add('hidden'); });


// ─────────────────────────────────────────────────────────────
//  LATIHAN (mode karier): bagikan poin latihan ke atribut
// ─────────────────────────────────────────────────────────────
let TRAIN_SESSION = null;   // poin yang dipakai sejak modal dibuka (bisa dibatalkan)
function openTraining() {
  const me = playerRider(); if (!me) return;
  TRAIN_SESSION = {};
  renderTraining();
  document.getElementById('train-modal').classList.remove('hidden');
}
function renderTraining() {
  const me = playerRider(), a = ensureAttrs(me), pts = CS.trainPts || 0;
  document.getElementById('train-body').innerHTML = `
    <div class="ig-title">🏋️ LATIHAN PEMBALAP</div>
    <div class="ig-sub">Poin tersisa: <b class="train-pts">${pts}</b> · 1 poin = +1 atribut (maks. +${ATTR_MAX} di atas rating ${me.skill}). Poin bertambah tiap akhir musim sesuai hasil Anda.</div>
    <div class="train-list">${ATTRS.map(([k, label, icon]) => `
      <div class="train-row"><span class="train-lbl">${icon} ${label}</span>
        <div class="rc-bar"><i style="width:${(attrVal(me, k) - 40) / 59 * 100}%"></i></div>
        <b>${attrVal(me, k)}</b><small>${a[k] >= 0 ? '+' : ''}${a[k]}</small>
        <button data-k="${k}" data-d="-1" ${TRAIN_SESSION[k] ? '' : 'disabled'}>−</button>
        <button data-k="${k}" data-d="1" ${pts && a[k] < ATTR_MAX ? '' : 'disabled'}>+</button></div>`).join('')}</div>
    <div class="train-help">🛑 Pengereman & 🌀 Menikung: lebih cepat di sirkuit yang sesuai · ⚔️ Menyalip: lebih mudah melewati lawan · 🛞 Manajemen ban: ban lebih awet · 🌧️ Trek basah: lebih cepat saat hujan</div>`;
  document.querySelectorAll('#train-body button[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k, d = Number(b.dataset.d);
    a[k] += d; CS.trainPts -= d; TRAIN_SESSION[k] = (TRAIN_SESSION[k] || 0) + d;
    saveGame(); renderTraining();
  });
}
document.addEventListener('click', (e) => {
  const m = document.getElementById('train-modal');
  if (m && !m.classList.contains('hidden') && (e.target === m || e.target.closest('.train-close'))) {
    m.classList.add('hidden');
    if (document.getElementById('championship-screen').classList.contains('active')) renderChampionshipScreen();
    if (document.getElementById('transfer-screen').classList.contains('active')) renderTransferScreen();
  }
});
