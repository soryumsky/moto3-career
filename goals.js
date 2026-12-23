/**
 * ════════════════════════════════════════════════════════
 *  TARGET MUSIM & PENCAPAIAN — khusus mode karier
 *  · Tiap musim tim memberi 3 target sesuai kekuatan tim & pembalap.
 *    Tiap target yang tercapai = +1 poin latihan di akhir musim.
 *  · Pencapaian (achievement) terbuka sepanjang karier.
 * ════════════════════════════════════════════════════════
 */
'use strict';

// ── Target musim ──
function seasonGoals() {
  const me = playerRider(); if (!me || isWatch()) return null;
  if (CS.goals && CS.goals.season === CS.season && CS.goals.cls === playerCls()) return CS.goals;
  const cls = playerCls(), n = C(cls).riders.length;
  const teamRank = teamsByRating(cls).findIndex(t => t.id === me.teamId);
  const skillRank = [...C(cls).riders].sort((a, b) => b.skill - a.skill).indexOf(me);
  const exp = Math.round((teamRank * 2 + skillRank) / 3) + 1;          // perkiraan posisi akhir
  const target = clamp(exp + 2, 1, n - 2);
  const list = [{ id: 'pos', target, text: target === 1 ? 'Juara dunia' : `Finis ${target} besar klasemen` }];
  if (exp <= 3) list.push({ id: 'wins', target: 2, text: 'Menang minimal 2 balapan' });
  else if (exp <= 9) list.push({ id: 'podiums', target: 1, text: 'Raih minimal 1 podium' });
  else list.push({ id: 'points', target: Math.round(TOTAL_ROUNDS * 0.4), text: `Finis di zona poin ${Math.round(TOTAL_ROUNDS * 0.4)}×` });
  const mate = C(cls).riders.find(r => r.teamId === me.teamId && r !== me && !r.sub);
  if (mate) list.push({ id: 'mate', mateId: mate.id, text: `Kalahkan rekan setim (${surname(mate.name)}) di klasemen` });
  else list.push({ id: 'finishes', target: Math.round(TOTAL_ROUNDS * 0.8), text: `Finis ${Math.round(TOTAL_ROUNDS * 0.8)} balapan` });
  CS.goals = { season: CS.season, cls, list };
  return CS.goals;
}
// status satu target: { done, txt (progres) }
function goalStatus(g, final) {
  const me = playerRider(), cls = playerCls();
  const pos = standings(cls).indexOf(me) + 1;
  const res = me.results;
  switch (g.id) {
    case 'pos': return { done: pos <= g.target, txt: `sekarang P${pos}`, sure: final };
    case 'wins': return { done: me.wins >= g.target, txt: `${me.wins}/${g.target}`, sure: me.wins >= g.target || final };
    case 'podiums': return { done: me.podiums >= g.target, txt: `${me.podiums}/${g.target}`, sure: me.podiums >= g.target || final };
    case 'points': { const k = res.filter(x => x.pts > 0).length; return { done: k >= g.target, txt: `${k}/${g.target}`, sure: k >= g.target || final }; }
    case 'finishes': { const k = res.filter(x => !x.dnf).length; return { done: k >= g.target, txt: `${k}/${g.target}`, sure: k >= g.target || final }; }
    case 'mate': { const m = riderOf(g.mateId); if (!m) return { done: true, txt: '', sure: final };
      return { done: me.pts > m.pts || (me.pts === m.pts && pos < standings(cls).indexOf(m) + 1), txt: `${me.pts}–${m.pts} poin`, sure: final }; }
  }
  return { done: false, txt: '' };
}
function goalsHtml(final, compact) {
  const G = seasonGoals(); if (!G) return '';
  if (compact) return `<div class="goals-box goals-compact" onclick="openAchievements()" title="Lihat target & pencapaian"><span class="h2h-title">🎯 TARGET</span>${G.list.map(g => {
    const st = goalStatus(g, final), ic = st.done ? (st.sure ? '✅' : '🟢') : final ? '❌' : '⬜';
    return `<span class="h2h-chip ${st.done ? 'goal-ok' : ''}">${ic} ${g.text} <small>${st.txt}</small></span>`; }).join('')}</div>`;
  return `<div class="goals-box"><div class="h2h-title">🎯 TARGET TIM MUSIM ${CS.year}</div>${G.list.map(g => {
    const s = goalStatus(g, final);
    const ic = s.done ? (s.sure ? '✅' : '🟢') : final ? '❌' : '⬜';
    return `<div class="goal-row ${s.done ? 'goal-ok' : ''}"><span>${ic}</span><span>${g.text}</span><small>${s.txt}</small></div>`;
  }).join('')}<div class="goal-note">Tiap target tercapai = +1 poin latihan di akhir musim.</div></div>`;
}
// dipanggil di akhir musim (prepareSeasonEnd) sebelum data musim di-reset
function settleGoals() {
  const G = seasonGoals(); if (!G) return null;
  const done = G.list.filter(g => goalStatus(g, true).done).length;
  CS.trainPts = (CS.trainPts || 0) + done;
  return { done, total: G.list.length };
}

// ── Pencapaian ──
const ACHIEVEMENTS = [
  ['points', '🔟', 'Poin pertama', 'Finis di zona poin'],
  ['podium', '🍾', 'Naik podium', 'Finis 3 besar'],
  ['win', '🥇', 'Kemenangan pertama', 'Menangi sebuah balapan'],
  ['pole', '⏱', 'Pole position', 'Start dari posisi terdepan'],
  ['hattrick', '🎩', 'Hattrick', 'Pole, kemenangan & lap tercepat di balapan yang sama'],
  ['comeback', '🚀', 'Comeback', 'Menang dari start P10 atau lebih belakang'],
  ['rain', '🌧️', 'Raja hujan', 'Menang di trek basah'],
  ['flag', '🏁', 'Flag-to-flag', 'Menang di balapan dengan cuaca berubah'],
  ['streak', '🔥', 'Tak terbendung', 'Menang 3 balapan berturut-turut'],
  ['wins10', '💯', '10 kemenangan', 'Total 10 kemenangan sepanjang karier'],
  ['wins25', '👑', '25 kemenangan', 'Total 25 kemenangan sepanjang karier'],
  ['record', '🏅', 'Pemecah rekor', 'Pecahkan rekor lap'],
  ['recovery', '💪', 'Bangkit dari cedera', 'Naik podium di balapan pertama setelah cedera'],
  ['rival', '⚔️', 'Rival tumbang', 'Finis di depan rival di klasemen akhir'],
  ['goals', '🎯', 'Profesional', 'Capai semua target tim dalam satu musim'],
  ['promo2', '⬆️', 'Naik ke Moto2', 'Promosi ke Moto2'],
  ['promo3', '🚀', 'Kelas utama', 'Promosi ke MotoGP'],
  ['champ_moto3', '🏆', 'Juara Moto3', 'Juara dunia Moto3'],
  ['champ_moto2', '🏆', 'Juara Moto2', 'Juara dunia Moto2'],
  ['champ_motogp', '🏆', 'Juara MotoGP', 'Juara dunia MotoGP'],
  ['triple', '💎', 'Triple crown', 'Juara dunia di ketiga kelas'],
];
function unlock(id) {
  if (isWatch() || !playerRider()) return;
  CS.ach = CS.ach || {};
  if (CS.ach[id]) return;
  CS.ach[id] = CS.year;
  const a = ACHIEVEMENTS.find(x => x[0] === id); if (!a) return;
  (CS.achQueue = CS.achQueue || []).push(id);
  setTimeout(flushAchToasts, 400);
}
function flushAchToasts() {
  const q = CS.achQueue || []; if (!q.length) return;
  const id = q.shift(), a = ACHIEVEMENTS.find(x => x[0] === id);
  showToast(`🏅 Pencapaian: ${a[1]} ${a[2]}`); AUDIO.play('bell');
  if (q.length) setTimeout(flushAchToasts, 2600);
}
// setelah balapan pemain (ditonton)
function checkRaceAchievements(cls, round, finishers, fastestId) {
  const me = playerRider(); if (!me || isWatch()) return;
  const last = me.results[me.results.length - 1];
  if (!last || last.round !== round) return;
  const W = raceWeather(cls, round);
  if (last.grid === 1) unlock('pole');
  if (last.dnf) return;
  if (last.pts > 0) unlock('points');
  if (last.pos <= 3) { unlock('podium'); if (me.wasInjured) unlock('recovery'); }
  me.wasInjured = false;
  if (last.pos === 1) {
    unlock('win');
    if (last.grid === 1 && fastestId === me.id) unlock('hattrick');
    if (last.grid >= 10) unlock('comeback');
    if (W.type === 'wet') unlock('rain');
    if (W.type === 'rain' || W.type === 'drying') unlock('flag');
    const res = me.results.slice(-3);
    if (res.length === 3 && res.every(x => x.pos === 1)) unlock('streak');
  }
  if (me.career.wins >= 10) unlock('wins10');
  if (me.career.wins >= 25) unlock('wins25');
}
function checkSeasonAchievements(goalRes) {
  const me = playerRider(); if (!me || isWatch()) return;
  const cls = playerCls(), st = standings(cls);
  if (st[0] === me) unlock('champ_' + cls);
  const T = new Set(me.career.titles.map(t => t.cls));
  if (T.size === 3) unlock('triple');
  const rv = playerRival(); if (rv && st.indexOf(me) < st.indexOf(rv)) unlock('rival');
  if (goalRes && goalRes.done === goalRes.total) unlock('goals');
}
function checkClassAchievements() {
  if (isWatch() || !playerRider()) return;
  const c = playerCls();
  if (c === 'moto2' || c === 'motogp') unlock('promo2');
  if (c === 'motogp') unlock('promo3');
}

function openAchievements() {
  const got = CS.ach || {};
  const n = ACHIEVEMENTS.filter(a => got[a[0]]).length;
  document.getElementById('ach-body').innerHTML = `<div class="ig-title">🏅 PENCAPAIAN <small>${n}/${ACHIEVEMENTS.length}</small></div>
    ${goalsHtml(CS.currentRound >= TOTAL_ROUNDS)}
    <div class="ach-grid">${ACHIEVEMENTS.map(([id, ic, name, desc]) => `<div class="ach ${got[id] ? 'ach-on' : ''}">
      <span class="ach-ic">${got[id] ? ic : '🔒'}</span><div><b>${name}</b><small>${desc}${got[id] ? ` · ${got[id]}` : ''}</small></div></div>`).join('')}</div>`;
  document.getElementById('ach-modal').classList.remove('hidden');
}
document.addEventListener('click', (e) => {
  const m = document.getElementById('ach-modal');
  if (m && !m.classList.contains('hidden') && (e.target === m || e.target.closest('.ach-close'))) m.classList.add('hidden');
});
