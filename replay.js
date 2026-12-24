/**
 * ════════════════════════════════════════════════════════
 *  REPLAY MOMEN PENTING
 *  Selama balapan, posisi semua pembalap direkam tiap 0,2 detik simulasi.
 *  Momen penting (crash, pergantian pimpinan, duel pemain/rival, hujan,
 *  kemenangan) dicatat dan bisa diputar ulang dari layar hasil.
 * ════════════════════════════════════════════════════════
 */
'use strict';

const SNAP_DT = 0.2;          // jarak antar rekaman (detik simulasi)
const REPLAY_BEFORE = 3.5, REPLAY_AFTER = 2.5, REPLAY_SPEED = 0.6;

function replayReset() { RS.snaps = []; RS.snapT = -1; RS.moments = []; RS.replay = null; }
function snapshot() {
  const n = RS.riders.length, f = new Float32Array(n * 3);
  RS.riders.forEach((r, i) => {
    f[i * 3] = r.vd ?? r.d; f[i * 3 + 1] = r.vl ?? r.lane;
    f[i * 3 + 2] = (r.crashed ? 1 : 0) | (r.finished ? 2 : 0) | (r.pit ? 4 : 0);
  });
  RS.snaps.push({ t: RS.t, f });
  RS.snapT = RS.t;
}
function recordStep() { if (RS.session === 'race' && RS.snaps && RS.t - RS.snapT >= SNAP_DT) snapshot(); }
function addMoment(type, text, ids) {
  if (RS.session !== 'race' || !RS.moments) return;
  // jangan catat momen yang sama berdekatan
  if (RS.moments.some(m => m.type === type && Math.abs(m.t - RS.t) < 2 && m.ids[0] === ids[0])) return;
  RS.moments.push({ t: RS.t, type, text, ids, lap: Math.max(1, Math.min(RS.laps, Math.floor(riderRS(ids[0])?.d || 0) + 1)) });
}
// daftar momen yang ditampilkan: semua crash, hujan & finis; pergantian pimpinan & duel dibatasi
function keyMoments() {
  const pole = RS.riders.find(r => r.grid === 1);
  const start = RS.snaps && RS.snaps.length > 20 && pole ? [{ t: REPLAY_BEFORE, type: 'start', text: '🚦 Start balapan', ids: [pole.id], lap: 1 }] : [];
  const M = [...start, ...(RS.moments || [])];
  const must = M.filter(m => ['start', 'crash', 'finish', 'rain'].includes(m.type));
  const rest = M.filter(m => !must.includes(m));
  const pickRest = rest.length > 10 ? rest.filter((m, i) => i % Math.ceil(rest.length / 10) === 0 || i === rest.length - 1) : rest;
  return [...must, ...pickRest].sort((a, b) => a.t - b.t);
}
function renderMoments() {
  const el = document.getElementById('result-moments');
  const L = keyMoments();
  el.innerHTML = L.length ? L.map((m, i) => `<button class="moment" data-i="${i}"><span class="mo-lap">L${m.lap}</span><span class="mo-txt">${m.text}</span><span class="mo-play">▶</span></button>`).join('')
    : '<div class="hof-empty">Tidak ada momen terekam.<br><small>Momen penting dicatat saat balapan ditonton (tidak saat dilewati ⏭).</small></div>';
  el.querySelectorAll('.moment').forEach(b => b.onclick = () => startReplay(L[Number(b.dataset.i)]));
}

function startReplay(m) {
  if (!RS.snaps || RS.snaps.length < 2) return;
  stopRaceLoop();
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('follow-tag').classList.add('hidden');
  const t0 = Math.max(RS.snaps[0].t, m.t - REPLAY_BEFORE), t1 = Math.min(RS.snaps[RS.snaps.length - 1].t, m.t + REPLAY_AFTER);
  RS.replay = { t: t0, t0, t1, focus: m.ids[0], last: performance.now(), idx: 0 };
  const ban = document.getElementById('replay-banner');
  ban.innerHTML = `<span class="rp-rec">● REPLAY</span><span class="rp-txt">${m.text}</span><button class="rp-close" title="Tutup replay">✕</button>`;
  ban.classList.remove('hidden');
  ban.querySelector('.rp-close').onclick = endReplay;
  document.getElementById('race-screen').classList.add('replaying');
  requestAnimationFrame(replayLoop);
}
function endReplay() {
  if (!RS.replay) return;
  RS.replay = null;
  document.getElementById('replay-banner').classList.add('hidden');
  document.getElementById('race-screen').classList.remove('replaying');
  RS.view = { x: 0, y: 0, w: 1000, h: 600 };
  document.getElementById('track-svg').setAttribute('viewBox', '0 0 1000 600');
  RS.riders.forEach(r => { const g = document.getElementById(`rider-${r.id}`); if (g) g.style.opacity = r.crashed ? '0' : r.finished ? '0.25' : ''; });
  document.getElementById('result-overlay').classList.remove('hidden');
  setResultTab('moments');
}
function replayLoop(now) {
  const R = RS.replay; if (!R) return;
  if (!document.getElementById('race-screen').classList.contains('active')) { RS.replay = null; return; }
  const dt = Math.min(0.1, (now - R.last) / 1000); R.last = now;
  R.t += dt * REPLAY_SPEED;   // gerak lambat
  if (R.t >= R.t1) { endReplay(); return; }
  const S = RS.snaps;
  while (R.idx < S.length - 2 && S[R.idx + 1].t <= R.t) R.idx++;
  while (R.idx > 0 && S[R.idx].t > R.t) R.idx--;
  const A = S[R.idx], B = S[R.idx + 1] || A, k = B.t > A.t ? clamp((R.t - A.t) / (B.t - A.t), 0, 1) : 0;
  let focusP = null;
  RS.riders.forEach((r, i) => {
    const g = document.getElementById(`rider-${r.id}`); if (!g) return;
    const flags = A.f[i * 3 + 2];
    let d = A.f[i * 3] + (B.f[i * 3] - A.f[i * 3]) * k, lane = A.f[i * 3 + 1] + (B.f[i * 3 + 1] - A.f[i * 3 + 1]) * k;
    if (flags & 2) d = RS.laps + Math.max(0, R.t - r.finishT) * r.baseV * 0.4;
    const p = trackPoint(d, lane);
    g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})${flags & 4 ? ' scale(0.72)' : ''}`);
    g.style.opacity = flags & 1 ? '0.35' : '';
    g.classList.toggle('rp-crashed', !!(flags & 1));
    if (r.id === R.focus) focusP = p;
  });
  if (focusP) {
    const svg = document.getElementById('track-svg'), tgt = { x: focusP.x - 210, y: focusP.y - 126, w: 420, h: 252 };
    const kk = Math.min(1, dt * 5);
    for (const key of ['x', 'y', 'w', 'h']) RS.view[key] += (tgt[key] - RS.view[key]) * kk;
    svg.setAttribute('viewBox', `${RS.view.x.toFixed(1)} ${RS.view.y.toFixed(1)} ${RS.view.w.toFixed(1)} ${RS.view.h.toFixed(1)}`);
  }
  document.getElementById('race-clock').textContent = fmtClock(R.t * RS.scale);
  requestAnimationFrame(replayLoop);
}
