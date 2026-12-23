/**
 * ════════════════════════════════════════════════════════
 *  PIT LANE & GARASI TIM
 *  Jalur pit sejajar lurus start/finish, dengan garasi (box) tiap tim.
 *  · Kualifikasi: pembalap menunggu di garasi timnya, keluar lewat pit
 *    lane, lalu kembali ke garasi setelah lap cepatnya (in-lap).
 *  · Balapan: saat flag-to-flag, pembalap masuk pit lane menuju garasi
 *    timnya, ganti motor, lalu kembali ke lintasan.
 *  Posisi dinyatakan dalam d (lap) relatif terhadap garis finis.
 * ════════════════════════════════════════════════════════
 */
'use strict';

const PL_LANE = 4.0;      // jarak pit lane dari tengah lintasan (satuan lane, 1 lane = 7px)
const BOX_LANE = 5.2;     // posisi berhenti di depan garasi
const GARAGE_LANE = 6.9;  // posisi gedung garasi
const PL_SPEED = 0.35;    // batas kecepatan pit lane (relatif kecepatan balap)
const PL_RAMP = 0.012;    // panjang jalur masuk/keluar pit lane (lap)

function buildPitLane(svg) {
  const S = RS.samples, N = S.length, L = RS.trackLen;
  const head = (i) => { const a = S[((i - 3) % N + N) % N], b = S[((i + 3) % N + N) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const h0 = head(0);
  const dev = (i) => { let d = head(i) - h0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
  // seberapa panjang lurus di sekitar garis finis
  let back = 0; while (back < N * 0.1 && dev(-back - 1) < 0.3) back++;
  let fwd = 0; while (fwd < N * 0.06 && dev(fwd + 1) < 0.3) fwd++;
  const inD = -clamp(back / N, 0.04, 0.09), outD = clamp(fwd / N, 0.025, 0.05);
  // sisi pit lane: yang paling jauh dari bagian lintasan lain
  const sideScore = (s) => {
    let min = Infinity;
    for (let rel = inD; rel <= outD; rel += 0.006) {
      const p = trackPoint(rel, s * (GARAGE_LANE + 1)), ci = Math.round(((rel % 1) + 1) % 1 * N);
      for (let j = 0; j < N; j += 3) {
        const di = Math.min(Math.abs(j - ci), N - Math.abs(j - ci));
        if (di < N * 0.03) continue;
        min = Math.min(min, Math.hypot(S[j][0] - p.x, S[j][1] - p.y));
      }
    }
    return min;
  };
  const s = sideScore(1) >= sideScore(-1) ? 1 : -1;
  const teams = C(RS.cls).teams;
  const a = inD + PL_RAMP + 0.004, b = outD - PL_RAMP - 0.004, step = (b - a) / teams.length;
  const box = {}; teams.forEach((t, i) => { box[t.id] = a + step * (i + 0.5); });
  RS.pit = { s, inD, outD, lane: s * PL_LANE, boxLane: s * BOX_LANE, box };

  // gambar: pit lane, garis pembatas, garasi
  const g = svgEl('g', { class: 'pit-g' }, svg);
  const pts = [];
  for (let rel = inD; rel <= outD + 1e-9; rel += 0.0015) pts.push(trackPoint(rel, pitLaneAt(rel, null, 0)));
  const dPath = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  svgEl('path', { d: dPath, class: 'pit-lane' }, g);
  const wall = [];
  for (let rel = inD + PL_RAMP; rel <= outD - PL_RAMP; rel += 0.002) wall.push(trackPoint(rel, s * (PL_LANE - 1.15)));
  svgEl('path', { d: wall.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '), class: 'pit-wall' }, g);
  const w = clamp(step * L * 0.82, 4, 13);
  teams.forEach(t => {
    const p = trackPoint(box[t.id], s * GARAGE_LANE);
    const r = svgEl('rect', { x: p.x - w / 2, y: p.y - 4.5, width: w, height: 9, rx: 1.5, class: 'pit-box', fill: t.color, transform: `rotate(${p.ang} ${p.x} ${p.y})` }, g);
    const tt = svgEl('title', {}, r); tt.textContent = t.name;
  });
  const lp = trackPoint(inD + PL_RAMP * 0.5, s * (GARAGE_LANE + 0.4));
  const lbl = svgEl('text', { x: lp.x, y: lp.y, class: 'pit-label' }, g); lbl.textContent = 'PIT';
}

// lane di pit lane untuk posisi rel (relatif garis finis); phase 'stop' = di depan garasi
function pitLaneAt(rel, phase, boxD) {
  const P = RS.pit, s = P.s;
  if (phase === 'stop') return P.boxLane;
  let lane = P.lane;
  if (phase && Math.abs(rel - boxD) < 0.006) lane = P.lane + (P.boxLane - P.lane) * (1 - Math.abs(rel - boxD) / 0.006);
  if (rel < P.inD + PL_RAMP) { const t = clamp((rel - P.inD) / PL_RAMP, 0, 1); lane = s * 1.6 + (lane - s * 1.6) * t; }
  if (rel > P.outD - PL_RAMP) { const t = clamp((P.outD - rel) / PL_RAMP, 0, 1); lane = s * 1.2 + (lane - s * 1.2) * t; }
  return lane;
}
const pitBoxOf = (r) => (RS.pit && RS.pit.box[r.teamId] != null ? RS.pit.box[r.teamId] : 0);

// Pembalap mulai masuk pit lane menuju garis finis ke-k
function enterPitLane(r, k, verbose, why) {
  r.pit = { phase: 'in', k, stopT: 0 };
  r.pitReq = false;
  if (verbose && why && (r.isPlayer || r.rank <= 8 || r.id === RS.followId)) addLog(why, r.isPlayer ? 'log-me' : '');
  if (r.isPlayer && typeof updatePitBtn === 'function') updatePitBtn();
}
// Gerak satu langkah di pit lane. Mengembalikan kecepatan (lap/detik) untuk langkah ini.
function pitMove(r, dt, verbose) {
  const P = RS.pit, st = r.pit, boxD = pitBoxOf(r);
  const vPit = r.baseV * PL_SPEED;
  let v = vPit;
  const rel = r.d - st.k;
  if (st.phase === 'in' && rel + vPit * dt >= boxD) {
    if (st.park) {                                         // kualifikasi: parkir di garasi
      r.d = st.k + boxD; r.lane = P.boxLane; r.pit = null; r.home = true; return 0;
    }
    // balapan: berhenti di garasi, ganti motor. Total waktu hilang ≈ PIT_REAL detik nyata.
    const span = P.outD - P.inD;
    st.phase = 'stop';
    st.stopT = Math.max(0.6, PIT_REAL / RS.scale - span * (1 / vPit - 1 / r.baseV));
    r.d = st.k + boxD;
    r.tyreType = r.tyreType === 'rain' ? 'slick' : 'rain';
    r.tyre = 100; r.tyreWarn = 0; r.pits = (r.pits || 0) + 1;
    if (verbose && (r.isPlayer || r.rank <= 8 || r.id === RS.followId)) addLog(`🔧 ${nm(r)} berhenti di garasi ${teamOf(r.teamId).name} — <b>ganti motor</b>.`, r.isPlayer ? 'log-me' : '');
    v = 0;
  } else if (st.phase === 'stop') {
    st.stopT -= dt; v = 0;
    if (st.stopT <= 0) st.phase = 'out';
  } else if (st.phase === 'out' && rel >= P.outD) {
    r.pit = null; r.lane = P.s * 1.2; r.laneT = rand(-1, 1);
    if (verbose && RS.session === 'race' && (r.isPlayer || r.rank <= 6 || r.id === RS.followId)) addLog(`🏍️ ${nm(r)} kembali ke lintasan dengan motor ban ${r.tyreType === 'rain' ? 'hujan 🌧️' : 'slick ☀️'} (P${r.rank}).`);
    if (r.isPlayer && typeof updatePitBtn === 'function') updatePitBtn();
    return r.baseV * PL_SPEED;
  }
  if (r.pit) r.lane = pitLaneAt(r.d + v * dt - st.k, st.phase === 'stop' ? 'stop' : st.phase, boxD);
  return v;
}
