/**
 * ════════════════════════════════════════════════════════
 *  TATA LETAK VISUAL PEMBALAP DI LINTASAN
 *  Simulasi menghitung jarak (d) tiap pembalap; modul ini menentukan
 *  di mana ia DIGAMBAR supaya rombongan tetap rapi:
 *  · tiap motor mengikuti racing line (masuk ke sisi dalam tikungan),
 *  · motor tidak saling tumpuk: berbaris satu-satu atau berdampingan
 *    (maks. 2 sejajar), seperti rombongan di siaran MotoGP,
 *  · perpindahan posisi dihaluskan agar terlihat natural.
 *  Hanya tampilan — waktu, jarak & urutan tetap dari simulasi.
 * ════════════════════════════════════════════════════════
 */
'use strict';

const DOT_R = 7.5, DOT_R_ME = 9;
const SEP_PX = 16.5;          // jarak minimal antar pusat motor (px)
const SLOT = 1.2;             // posisi kiri/kanan saat berdampingan (lane; 1 lane = 7px)
const LANE_PX = 7;

// racing line: lane per sampel lintasan (positif = sisi kiri arah normal)
function buildRacingLine() {
  const S = RS.samples, N = S.length, k = Math.max(4, Math.round(N / 80));
  const head = (i) => { const a = S[((i - 1) % N + N) % N], b = S[((i + 1) % N + N) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let d = head(i + k) - head(i - k);
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    raw[i] = d;
  }
  // haluskan supaya perpindahan sisi terjadi bertahap (luar → apex dalam → luar)
  const w = Math.round(N / 60), out = new Float32Array(N);
  let acc = 0; for (let j = -w; j <= w; j++) acc += raw[(j + N) % N];
  for (let i = 0; i < N; i++) {
    out[i] = clamp(acc / (2 * w + 1) * 1.8, -1, 1) * SLOT;
    acc += raw[(i + w + 1) % N] - raw[(i - w + N) % N];
  }
  RS.rline = out;
}
function racingLane(d) {
  const R = RS.rline; if (!R) return 0;
  const N = R.length, f = ((d % 1) + 1) % 1 * N, i = Math.floor(f) % N;
  return R[i] + (R[(i + 1) % N] - R[i]) * (f - Math.floor(f));
}

// dipanggil tiap frame sebelum menggambar. Mengisi r.vd (d tampilan) & r.vl (lane tampilan).
function layoutRiders(dtReal, instant) {
  const L = RS.trackLen || 2500, sep = SEP_PX / L;
  const quali = RS.session === 'quali';
  const free = (r) => !r.crashed && !r.pit && !r.waiting && !r.home && !(r.finished && !quali);
  RS.riders.forEach(r => { if (!free(r)) { r.vd = r.finished && !quali ? null : r.d; r.vl = r.lane; r.doff = 0; } });
  if (!RS.started && !quali) {            // di grid: posisi grid apa adanya
    RS.riders.forEach(r => { r.vd = r.d; r.vl = r.lane; r.doff = 0; r.tl = r.lane; });
    return;
  }
  const list = RS.riders.filter(free).sort((a, b) => b.d - a.d);
  const placed = [];
  const kLane = instant ? 1 : Math.min(1, dtReal * 3.2), kOff = instant ? 1 : Math.min(1, dtReal * 2.5);
  for (const r of list) {
    const rl = racingLane(r.d), cur = r.tl ?? r.lane;
    const cands = [rl, cur, SLOT, -SLOT, 0];
    let best = null;
    for (const c of cands) {
      // geser ke belakang seperlunya agar tidak tumpang-tindih dengan yang sudah ditempatkan
      let d = r.d;
      for (let it = 0; it < 4; it++) {
        let moved = false;
        for (const p of placed) {
          const dl = Math.abs(p.lane - c) * LANE_PX;
          if (dl >= SEP_PX) continue;
          const need = Math.sqrt(SEP_PX * SEP_PX - dl * dl) / L;
          if (p.d - d < need && d - p.d < need) { d = p.d - need; moved = true; }
        }
        if (!moved) break;
      }
      // biaya: mundur (px) + menjauh dari racing line + pindah sisi mendadak
      const cost = (r.d - d) * L * 1.0 + Math.abs(c - rl) * LANE_PX * 0.55 + Math.abs(c - cur) * LANE_PX * 0.35;
      if (!best || cost < best.cost - 0.01) best = { c, d, cost };
    }
    r.tl = best.c;
    placed.push({ d: best.d, lane: best.c });
    // haluskan: lane & selisih jarak bergerak bertahap
    r.vl = (r.vl == null || instant) ? best.c : r.vl + (best.c - r.vl) * kLane;
    const off = best.d - r.d;
    r.doff = (r.doff == null || instant) ? off : r.doff + (off - r.doff) * kOff;
    if (r.doff > 0) r.doff = 0;
    r.vd = r.d + r.doff;
  }
}

// ── Label info yang mengikuti pembalap yang difokuskan ──
function tagRider() {
  if (RS.followId != null) return riderRS(RS.followId);
  if (RS.focus) return RS.riders.find(r => r.isPlayer) || null;
  return null;
}
function updateFollowTagContent() {
  const el = document.getElementById('follow-tag'); if (!el) return;
  const r = tagRider();
  if (!r || RS.replay) { el.classList.add('hidden'); return; }
  const team = teamOf(r.teamId), idx = RS.order.indexOf(r.id);
  let l2 = '', l3 = '';
  if (RS.session === 'quali') {
    l2 = r.waiting ? '🅿️ di garasi' : r.home ? `🏠 selesai · ${isFinite(r.bestLap) ? fmtTime(r.bestLap * RS.scale) : 'tanpa waktu'}`
      : r.pit ? '🛞 pit lane' : r.finished ? '↩️ in-lap' : r.lapIdx === 0 ? '⚪ out lap' : `🟢 lap cepat ${r.lapIdx}/${QUALI_FLYING}`;
    const pole = riderRS(RS.order[0]);
    l3 = isFinite(r.bestLap) ? `⏱ ${fmtTime(r.bestLap * RS.scale)}${pole && pole !== r && isFinite(pole.bestLap) ? ` <i>+${((r.bestLap - pole.bestLap) * RS.scale).toFixed(3)}</i>` : ' <i>pole</i>'}` : '⏱ belum ada waktu';
  } else if (r.crashed) l2 = '💥 CRASH';
  else if (r.finished) l2 = `🏁 finis P${idx + 1}`;
  else {
    const ahead = idx > 0 ? riderRS(RS.order[idx - 1]) : null, behind = riderRS(RS.order[idx + 1]);
    const gA = ahead && !ahead.crashed ? gapSeconds(r, ahead) : null, gB = behind && !behind.crashed ? gapSeconds(behind, r) : null;
    l2 = `${gA != null ? `▲ ${esc(surname(ahead.name))} <i>-${gA.toFixed(gA < 10 ? 3 : 1)}</i>` : '🏆 memimpin'}${gB != null ? ` · ▼ <i>+${gB.toFixed(gB < 10 ? 3 : 1)}</i>` : ''}`;
    l3 = r.pit ? '🔧 di pit' : `${STRATEGIES[r.strat].icon} ${STRATEGIES[r.strat].label} · 🛞 ${Math.round(r.tyre)}%${r.tyreType === 'rain' ? ' 🌧️' : ''}`;
  }
  el.style.setProperty('--tc', team.color);
  el.innerHTML = `<div class="ft-head"><b class="ft-pos">${r.crashed ? 'DNF' : 'P' + (idx + 1)}</b><span class="ft-num" style="background:${team.color};color:${textOn(team.color)}">${r.number}</span><span class="ft-name">${flagHtml(riderOf(r.id)?.nat)}${esc(surname(r.name)).toUpperCase()}</span></div>
    <div class="ft-l">${l2}</div>${l3 ? `<div class="ft-l ft-dim">${l3}</div>` : ''}`;
  el.classList.remove('hidden');
}
// posisi label mengikuti titik pembalap di layar (tiap frame)
function positionFollowTag() {
  const el = document.getElementById('follow-tag'); if (!el || el.classList.contains('hidden')) return;
  const r = tagRider(); if (!r) { el.classList.add('hidden'); return; }
  const g = document.getElementById(`rider-${r.id}`), wrap = el.parentElement;
  if (!g) return;
  const a = g.getBoundingClientRect(), w = wrap.getBoundingClientRect();
  if (!a.width) return;
  const cx = a.left + a.width / 2 - w.left, cy = a.top + a.height / 2 - w.top;
  const tw = el.offsetWidth, th = el.offsetHeight, gap = a.width / 2 + 8;
  let x = cx + gap, y = cy - th - gap * 0.4;
  if (x + tw > w.width - 4) x = cx - gap - tw;          // terlalu kanan → taruh di kiri
  if (y < 4) y = cy + gap * 0.6;                         // terlalu atas → taruh di bawah
  x = clamp(x, 4, w.width - tw - 4); y = clamp(y, 4, w.height - th - 4);
  el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
}
