/**
 * ════════════════════════════════════════════════════════
 *  CAREER — state 3 kelas, save/load, setup, klasemen,
 *  akhir musim (pensiun, promosi, rookie, transfer), pensiun pemain.
 * ════════════════════════════════════════════════════════
 */
'use strict';

let CS = null;          // state karier
let VIEW_CLS = null;    // kelas yang sedang dilihat di layar klasemen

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
function perfOf(r) { return r.skill * 0.55 + teamOf(r.teamId).rating * 0.45; }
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
  const r = newRider({ name, nat, number: freeNumber(cls), skill: randInt(skMin, skMax), birth: CS.year + 1 - randInt(ageMin, ageMax), teamId });
  C(cls).riders.push(r);
  return r;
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
  const laps = parseInt(document.getElementById('race-laps').value, 10);
  CS = {
    id: `career_${Date.now()}`, version: 3,
    season: 1, year: START_YEAR, currentRound: 0, laps,
    nextRiderId: 0, usedNames: [], classes: null,
    history: [], phase: 'season', news: null, offers: null, myProgress: null,
  };
  CS.classes = freshClasses();
  addBaseRiders(CS.classes, CLASS_IDS);
  CS.classes.moto3.riders.push(newRider({ name, number: num, nat, skill: PLAYER_START_SKILL, teamId: PLAYER_TEAM, birth: START_YEAR - age, isPlayer: true }));
  VIEW_CLS = 'moto3';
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
  if (!slots.length) { panel.innerHTML = '<div class="saved-games-empty">Belum ada karier yang tersimpan</div>'; return; }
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
    row.innerHTML = `
      <div class="saved-game-info">
        <div class="saved-game-name">#${esc(me.number)} ${esc(me.name)} <span class="cls-pill" style="--cc:${(CLASSES[clsLabel.toLowerCase()] || CLASSES.moto3).color}">${clsLabel}</span></div>
        <div class="saved-game-meta">${slot.phase === 'retired' ? '🏁 PENSIUN · ' : ''}${slot.year} · Ronde ${Math.min(slot.currentRound, TOTAL_ROUNDS)}/${TOTAL_ROUNDS} · ${dateStr}</div>
      </div>
      <div class="saved-game-actions">
        <button class="btn-sg-load">${slot.phase === 'retired' ? '📜 LIHAT' : '▶ LANJUT'}</button>
        <button class="btn-sg-del">✕</button>
      </div>`;
    row.querySelector('.btn-sg-load').onclick = () => { CS = migrateSave(slot); VIEW_CLS = playerCls(); continueCareer(); };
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
function buildSetupUI() {
  const grid = document.getElementById('grid-preview');
  grid.innerHTML = '';
  const myName = document.getElementById('my-name').value.trim();
  const myNum  = document.getElementById('my-number').value.trim();
  BASE_TEAMS.moto3.forEach((team, ti) => {
    const riders = BASE_RIDERS.moto3.filter(r => r[4] === team.id);
    const card = document.createElement('div');
    card.className = 'gp-team' + (team.id === PLAYER_TEAM ? ' gp-team-me' : '');
    card.style.setProperty('--tc', team.color);
    const rows = riders.map(([name, number, nat, skill, , birth]) => `
      <div class="gp-rider">
        <span class="gp-num" style="background:${team.color};color:${textOn(team.color)}">${number}</span>
        <span class="gp-name">${esc(name)} <small>${nat} · ${START_YEAR - birth} th</small></span>
        <span class="gp-skill">${skill}</span>
      </div>`).join('');
    const meRow = team.id === PLAYER_TEAM ? `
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
  const ok = !!name && num >= 1 && num <= 99 && !used.includes(num);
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
  dnfIds.forEach(id => { const r = riderOf(id); r.dnf++; r.career.starts++; r.results.push({ round, pos: null, pts: 0, grid: gridOf[id], dnf: true }); });
  const poleId = Object.keys(gridOf).find(id => gridOf[id] === 1);
  if (poleId !== undefined) { const p = riderOf(Number(poleId)); p.poles++; p.career.poles++; }
  C(cls).results.push({ round, winnerId: finishIds[0], order: finishIds, dnf: dnfIds, fastestId });
}

function quickRace(cls, round) {
  const riders = C(cls).riders;
  const quali = riders.map(r => ({ id: r.id, q: (95 - perfOf(r)) + gauss() * 2.2 })).sort((a, b) => a.q - b.q);
  const gridOf = {}; quali.forEach((q, i) => { gridOf[q.id] = i + 1; });
  const res = riders.map(r => {
    const perf = perfOf(r), form = gauss() * 2.0;
    let t = CS.laps * (1 + (95 - perf - form) * PERF_K) + gauss() * 0.002 + gridOf[r.id] * 0.0006;
    if (Math.random() < clamp(0.35 * (1 + (85 - r.skill) / 30), 0.1, 0.7)) t += rand(0.015, 0.04);
    const crash = Math.random() < clamp(0.04 * (1 + (85 - r.skill) / 25), 0.015, 0.09);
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
  const myCls = playerCls();
  if (!VIEW_CLS) VIEW_CLS = myCls;
  const cls = VIEW_CLS;
  const final = CS.currentRound >= TOTAL_ROUNDS;
  const me = playerRider();
  document.getElementById('champ-title').textContent = final ? `🏆 AKHIR MUSIM ${CS.year}` : `MUSIM ${CS.year}`;
  document.getElementById('champ-progress-label').textContent =
    `Ronde ${CS.currentRound}/${TOTAL_ROUNDS} · Anda: ${CLASSES[myCls].label}, ${teamOf(me.teamId).name}, usia ${ageOf(me)} · ${CS.laps} lap/balapan`;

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
  sorted.forEach((r, i) => {
    const team = teamOf(r.teamId);
    const row = document.createElement('div');
    row.className = 'drv-row' + (r.isPlayer ? ' drv-me' : '') + (i === 0 ? ' drv-leader' : '');
    row.dataset.teamId = r.teamId;
    row.innerHTML = `
      <div class="driver-row-pos ${i < 3 ? 'pos-' + (i + 1) : ''}">${i + 1}</div>
      <div class="res-num sm" style="background:${team.color};color:${textOn(team.color)}">${r.number}</div>
      <div class="drv-name">${r.isPlayer ? '★ ' : ''}${esc(r.name)} <small class="nat">${esc(r.nat)}</small>${r.career.titles.length ? ` <small class="nat">🏆×${r.career.titles.length}</small>` : ''}<small>${team.name}</small></div>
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
    const riders = C(cls).riders.filter(r => r.teamId === t.id);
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
      const myRes = me.results.find(x => x.round === i);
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
    }).join('') + `</div><div class="fb-me">${standings(myCls)[0].isPlayer ? `🎉 ANDA JUARA DUNIA ${CLASSES[myCls].label.toUpperCase()}!` : `Anda finis P${standings(myCls).indexOf(me) + 1} di ${CLASSES[myCls].label} dengan ${me.pts} poin`}</div>`;
    footer.appendChild(btn('btn-continue-race', '🔁 AKHIR MUSIM: TRANSFER & PROMOSI', () => { prepareSeasonEnd(); renderTransferScreen(); }));
    footer.appendChild(btn('btn-to-home', '🏠 MAIN MENU', renderHome));
  } else {
    banner.classList.add('hidden');
    const c = CIRCUITS[CS.currentRound];
    footer.appendChild(btn('btn-continue-race', `🏁 BALAPAN ${CLASSES[myCls].label.toUpperCase()} — ${c.name.toUpperCase()}`, () => { VIEW_CLS = null; startRound(); }));
    footer.appendChild(btn('btn-to-home', '🏠 MAIN MENU', renderHome));
  }
}
function btn(cls, html, fn) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.onclick = fn; return b; }

function renderHistoryList(el) {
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
  const news = [];
  const N = (cls, icon, text) => news.push({ cls, icon, text });
  const stand = {};
  CLASS_IDS.forEach(c => { stand[c] = standings(c); stand[c].forEach((r, i) => { r._pos = i + 1; r._cls = c; }); });
  const me = playerRider(), myCls = playerCls();
  const nextYear = CS.year + 1;
  const nextAge = (r) => nextYear - r.birth;
  const moved = new Set();

  // ── juara & riwayat ──
  const champs = {};
  CLASS_IDS.forEach(c => {
    const ch = stand[c][0]; champs[c] = ch.name; ch.career.titles.push({ year: CS.year, cls: c });
    N(c, '🏆', `<b>${esc(ch.name)}</b> Juara Dunia ${CLASSES[c].label} ${CS.year} (${ch.pts} poin, ${ch.wins} kemenangan).`);
  });
  CS.history.push({ year: CS.year, season: CS.season, cls: myCls, team: teamOf(me.teamId).name, pos: me._pos, pts: me.pts, wins: me.wins, podiums: me.podiums, poles: me.poles, dnf: me.dnf, age: ageOf(me), champs });

  const vac = { moto3: [], moto2: [], motogp: [] };
  const leave = (r, icon, text) => { vac[r._cls].push(r.teamId); removeRider(r); moved.add(r.id); N(r._cls, icon, text); };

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
    if (r.isPlayer || r.protected || moved.has(r.id) || Math.random() > 0.2) return;
    leave(r, '⬇️', `<b>${esc(r.name)}</b> kehilangan kursi di ${teamOf(r.teamId).name}.`);
  }));
  // MotoGP minimal 2 kursi kosong supaya bintang Moto2 bisa naik
  while (vac.motogp.length < 2) {
    const cand = [...stand.motogp].reverse().find(r => !r.isPlayer && !r.protected && !moved.has(r.id) && C('motogp').riders.includes(r));
    if (!cand) break;
    leave(cand, '⬇️', `<b>${esc(cand.name)}</b> tidak diperpanjang kontraknya oleh ${teamOf(cand.teamId).name}.`);
  }

  // ── 3. Promosi berantai: Moto2 → MotoGP, lalu Moto3 → Moto2 ──
  const promote = (from, to, maxPos) => {
    vac[to].sort((a, b) => teamOf(b).rating - teamOf(a).rating);
    const cands = stand[from].filter(r => !r.isPlayer && !moved.has(r.id) && C(from).riders.includes(r) && r._pos <= maxPos);
    while (vac[to].length && cands.length) {
      const r = cands.shift(), teamId = vac[to].shift(), old = r.teamId;
      moveRider(r, to, teamId); moved.add(r.id); vac[from].push(old);
      r.skill = clamp(r.skill - 3, 60, 97); // adaptasi motor baru
      N(to, '⬆️', `<b>${esc(r.name)}</b> (P${r._pos} ${CLASSES[from].label}) naik kelas ke <b>${CLASSES[to].label}</b> bersama ${teamOf(teamId).name}.`);
    }
  };
  promote('moto2', 'motogp', 8);
  promote('moto2', 'motogp', 28);   // sisa kursi diisi pembalap Moto2 terbaik berikutnya
  promote('moto3', 'moto2', 10);
  // sisa kursi Moto2 → rookie dari Moto2 European/JuniorGP
  vac.moto2.forEach(tid => { const r = makeRookie('moto2', tid, 18, 20, 74, 79); moved.add(r.id); N('moto2', '🆕', `Rookie <b>${esc(r.name)}</b> (#${r.number}, ${r.nat}, ${nextAge(r)} th) dari Moto2 European Championship bergabung dengan ${teamOf(tid).name}.`); });
  vac.moto2 = [];
  vac.moto3.forEach(tid => { const r = makeRookie('moto3', tid, 15, 17, 69, 77); moved.add(r.id); N('moto3', '🆕', `Rookie <b>${esc(r.name)}</b> (#${r.number}, ${r.nat}, ${nextAge(r)} th) dari JuniorGP bergabung dengan ${teamOf(tid).name}.`); });
  vac.moto3 = [];

  // ── 4. Transfer dalam kelas ──
  CLASS_IDS.forEach(c => {
    const tr = teamsByRating(c), rank = (id) => tr.findIndex(t => t.id === id);
    const present = C(c).riders.filter(r => !moved.has(r.id) && !r.isPlayer);
    present.forEach(r => {
      if (moved.has(r.id)) return;
      const expected = rank(r.teamId) * 2 + 1.5;
      if (expected - r._pos >= 5 && Math.random() < 0.35) {
        for (const t of shuffle(tr.filter(t => rank(t.id) < rank(r.teamId)))) {
          const out = C(c).riders.filter(x => x.teamId === t.id && !x.isPlayer && !moved.has(x.id) && x._pos > r._pos).sort((a, b) => b._pos - a._pos)[0];
          if (!out) continue;
          const from = r.teamId; r.teamId = out.teamId; out.teamId = from; moved.add(r.id); moved.add(out.id);
          N(c, '🔁', `<b>${esc(r.name)}</b> (P${r._pos}) direkrut <b>${t.name}</b>; <b>${esc(out.name)}</b> pindah ke ${teamOf(from).name}.`);
          break;
        }
      } else if (r._pos > 3 && Math.random() < 0.04) {
        const o = pick(present.filter(x => !moved.has(x.id) && x.teamId !== r.teamId && Math.abs(rank(x.teamId) - rank(r.teamId)) <= 2)) ;
        if (!o) return;
        const from = r.teamId; r.teamId = o.teamId; o.teamId = from; moved.add(r.id); moved.add(o.id);
        N(c, '🤝', `Tukar kursi: <b>${esc(r.name)}</b> ke ${teamOf(r.teamId).name}, <b>${esc(o.name)}</b> ke ${teamOf(o.teamId).name}.`);
      }
    });
  });

  // ── 5. Tawaran untuk pemain ──
  const offers = [];
  const myTr = teamsByRating(myCls), myRank = myTr.findIndex(t => t.id === me.teamId);
  const over = (myRank * 2 + 1.5) - me._pos;
  const nxt = CLASSES[myCls].next, myAge = nextAge(me);
  const seatIn = (cls, teamId) => C(cls).riders.filter(x => x.teamId === teamId && !x.isPlayer && !x.protected).sort((a, b) => a.pts - b.pts)[0];
  if (nxt) {
    const p = myCls === 'moto3'
      ? (me._pos <= 3 ? 0.95 : me._pos <= 6 ? 0.65 : me._pos <= 10 ? 0.35 : (myAge >= 20 && me._pos <= 15 ? 0.2 : 0))
      : (me._pos <= 3 ? 0.9 : me._pos <= 6 ? 0.55 : me._pos <= 10 ? 0.2 : 0);
    if (Math.random() < p) {
      const tr = teamsByRating(nxt);
      const pool = me._pos === 1 ? tr.slice(0, Math.ceil(tr.length * 0.6)) : tr.slice(Math.floor(tr.length / 2));
      shuffle(pool).slice(0, me._pos <= 3 && Math.random() < 0.5 ? 2 : 1).forEach(t => {
        const seat = seatIn(nxt, t.id); if (seat) offers.push({ cls: nxt, teamId: t.id, replaceId: seat.id, status: 'open', promo: true });
      });
    }
  }
  let nSame = 0;
  if (me._pos <= 3) nSame = randInt(0, 1);
  else if (over >= 5) nSame = Math.random() < 0.85 ? 1 : 0;
  else if (over >= 2) nSame = Math.random() < 0.55 ? 1 : 0;
  else if (Math.random() < 0.1) nSame = 1;
  // pencari bakat: pembalap muda yang skill-nya sudah di atas rata-rata grid tapi tertahan motor lemah
  const avgSkill = C(myCls).riders.reduce((s, r) => s + r.skill, 0) / C(myCls).riders.length;
  if (!nSame && myAge <= 23 && me.skill >= avgSkill && Math.random() < 0.45) nSame = 1;
  const reach = me._pos <= 3 ? 0 : me._pos <= 6 ? 1 : me._pos <= 10 ? 3 : 5;
  let pool = myTr.filter((t, i) => i < myRank && i >= reach);
  if (!pool.length) pool = myTr.filter((t, i) => i < myRank);
  shuffle(pool).slice(0, nSame).forEach(t => { const seat = seatIn(myCls, t.id); if (seat) offers.push({ cls: myCls, teamId: t.id, replaceId: seat.id, status: 'open', promo: false }); });

  // ── 6. Perkembangan skill (usia) & rating tim ──
  const oldSkill = me.skill;
  allRiders().forEach(r => {
    let d = ageDelta(nextAge(r));
    if (r.isPlayer) d += 1 + (r._pos <= 10 ? 1 : 0) + (r.wins > 0 ? 1 : 0); // bakat + hasil
    else if (r._pos && r._pos <= 5) d += 1;
    r.skill = clamp(r.skill + d, 60, 97);
  });
  CLASS_IDS.forEach(c => {
    const maxPts = Math.max(...C(c).teams.map(x => x.pts));
    C(c).teams.forEach(t => { t.oldRating = t.rating; t.rating = clamp(t.rating + randInt(-2, 2) + (t.pts === maxPts ? 1 : 0), 68, 96); });
  });
  allRiders().forEach(r => { delete r._pos; delete r._cls; });

  CS.news = news; CS.offers = offers;
  CS.myProgress = { old: oldSkill, now: me.skill, age: myAge };
  CS.phase = 'transfer';
  saveGame();
}

// ─────────────────────────────────────────────────────────────
//  TRANSFER SCREEN
// ─────────────────────────────────────────────────────────────
function renderTransferScreen() {
  stopRaceLoop();
  showScreen('transfer-screen');
  const me = playerRider(), myCls = playerCls(), myTeam = teamOf(me.teamId);
  const age = CS.year + 1 - me.birth;
  document.getElementById('transfer-sub').textContent = `Menuju musim ${CS.year + 1} · usia Anda ${age} tahun`;

  const ol = document.getElementById('offers-list'); ol.innerHTML = '';
  if (!CS.offers.length) ol.innerHTML = `<div class="offer-card empty">Belum ada tawaran tahun ini. Anda tetap di <b>${CLASSES[myCls].label} · ${myTeam.name}</b>.<br><small>${CLASSES[myCls].next ? `Finis di 6 besar untuk menarik tim ${CLASSES[CLASSES[myCls].next].label}, atau jauh di atas level tim Anda untuk tim yang lebih kuat.` : 'Finis jauh di atas level tim Anda untuk menarik tim yang lebih kuat.'}</small></div>`;
  CS.offers.forEach((o, i) => {
    const t = teamOf(o.teamId), seat = riderOf(o.replaceId);
    const card = document.createElement('div');
    card.className = 'offer-card ' + o.status + (o.promo ? ' promo' : '');
    card.style.setProperty('--tc', t.color);
    card.innerHTML = `
      <div class="offer-head"><span class="offer-dot" style="background:${t.color}"></span><b>${t.name}</b>
        <span class="cls-pill" style="--cc:${CLASSES[o.cls].color}">${o.promo ? '⬆️ NAIK KE ' : ''}${CLASSES[o.cls].label}</span></div>
      <div class="offer-body">
        Rating tim <b>${t.rating}</b> <span class="vs">vs</span> tim Anda <b>${myTeam.rating}</b>${o.promo ? ` <small>(kelas lebih tinggi)</small>` : ' ' + deltaHtml(t.rating - myTeam.rating)}<br>
        ${seat ? `Menggantikan <b>${esc(seat.name)}</b> (${seat.pts} pts) — ${o.promo ? 'dia akan kehilangan kursinya.' : `dia pindah ke ${myTeam.name}.`}` : ''}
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

function acceptOffer(i) {
  const o = CS.offers[i];
  const me = playerRider(), oldCls = playerCls(), oldTeam = me.teamId;
  const seat = riderOf(o.replaceId);
  if (o.promo) {
    if (seat) { removeRider(seat); CS.news.unshift({ cls: o.cls, icon: '⬇️', text: `<b>${esc(seat.name)}</b> kehilangan kursi di ${teamOf(o.teamId).name} untuk memberi tempat bagi Anda.` }); }
    moveRider(me, o.cls, o.teamId);
    me.skill = clamp(me.skill - 2, 60, 97);
    const rk = oldCls === 'moto3' ? makeRookie('moto3', oldTeam, 15, 17, 69, 77) : makeRookie(oldCls, oldTeam, 18, 20, 74, 79);
    CS.news.unshift({ cls: oldCls, icon: '🆕', text: `Rookie <b>${esc(rk.name)}</b> (#${rk.number}) mengisi kursi yang Anda tinggalkan di ${teamOf(oldTeam).name}.` });
    CS.news.unshift({ cls: o.cls, icon: '⭐', text: `<b>${esc(me.name)}</b> resmi <b>naik ke ${CLASSES[o.cls].label}</b> bersama ${teamOf(o.teamId).name}!` });
  } else {
    me.teamId = o.teamId; if (seat) seat.teamId = oldTeam;
    CS.news.unshift({ cls: o.cls, icon: '⭐', text: `<b>${esc(me.name)}</b> bergabung dengan <b>${teamOf(o.teamId).name}</b>!${seat ? ` ${esc(seat.name)} pindah ke ${teamOf(oldTeam).name}.` : ''}` });
  }
  o.status = 'accepted';
  CS.offers.forEach((x, j) => { if (j !== i && x.status === 'open') x.status = 'void'; });
  saveGame();
  showToast(`✔ Kontrak baru: ${CLASSES[o.cls].label} · ${teamOf(o.teamId).name}`);
  renderTransferScreen();
}

function startNewSeason() {
  CS.offers.forEach(o => { if (o.status === 'open') o.status = 'rejected'; });
  CS.season++; CS.year++;
  CS.currentRound = 0;
  CLASS_IDS.forEach(c => {
    C(c).results = [];
    C(c).riders.forEach(r => { r.pts = 0; r.wins = 0; r.podiums = 0; r.poles = 0; r.dnf = 0; r.results = []; });
    C(c).teams.forEach(t => { t.pts = 0; delete t.oldRating; });
  });
  CS.phase = 'season'; CS.news = null; CS.offers = null; CS.myProgress = null;
  VIEW_CLS = playerCls();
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
        <div class="cs-sub">${esc(me.nat)} · ${first ? first.year : CS.year}–${last ? last.year : CS.year} · ${H.length} musim · pensiun di usia ${CS.year - me.birth}</div>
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
