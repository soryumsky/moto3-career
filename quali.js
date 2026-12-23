/**
 * ════════════════════════════════════════════════════════
 *  SESI KUALIFIKASI — bisa ditonton untuk Moto3, Moto2, MotoGP
 *  Pembalap keluar pit bergiliran: 1 out lap lalu 2 lap cepat,
 *  kemudian kembali ke pit. Urutan live timing = waktu lap terbaik.
 *  Hasilnya menjadi grid balapan ronde ini (lihat qualiFor di career.js).
 * ════════════════════════════════════════════════════════
 */
'use strict';

const QUALI_FLYING = 2;      // jumlah lap cepat per pembalap
const QUALI_GAP = 1.5;       // jeda keluar pit antar pembalap (detik simulasi)

function startQualiSession(cls) {
  const round = CS.currentRound, circuit = CIRCUITS[round];
  stopRaceLoop();
  RS.session = 'quali';
  RS.cls = cls; RS.round = round; RS.circuit = circuit;
  const lapReal = circuit.realLap * CLASSES[cls].lapFactor;
  RS.scale = lapReal / SIM_LAP; RS.laps = QUALI_FLYING + 1;
  RS.t = 0; RS.finishedCount = 0; RS.done = false; RS.started = true;
  RS.fastest = { time: Infinity, id: null }; RS.lapCount = {}; RS.passCooldown = {};
  RS.focus = false; RS.followId = null; RS.lastFollowId = null; RS.view = { x: 0, y: 0, w: 1000, h: 600 };
  RS.poleId = null; RS.recAnnounced = false;

  // urutan keluar pit acak; pembalap lebih lambat cenderung keluar lebih awal
  const out = shuffle([...gridRiders(cls)]).sort((a, b) => (perfOf(a) - perfOf(b)) * 0.15 + (Math.random() - 0.5));
  RS.riders = out.map((r, i) => {
    const perf = racePerf(r, round), form = gauss() * 1.4;
    const lapSim = SIM_LAP * (1 + (95 - perf - form) * PERF_K);
    const lane = rand(-0.7, 0.7);
    return {
      id: r.id, name: r.name, number: r.number, teamId: r.teamId, isPlayer: r.isPlayer, skill: r.skill,
      grid: 0, baseV: 1 / lapSim, noise: 0, lane, laneT: lane, d: 0,
      exitT: i * QUALI_GAP + rand(0, 0.6), waiting: true, lapIdx: 0, lapNoise: 0,
      mistakeT: 0, passing: 0, crashed: false, crashT: 0, finished: false, finishT: 0,
      rank: i + 1, prevRank: i + 1, flash: 0, lapStart: 0, lastLap: null, bestLap: Infinity, lapsDone: 0,
      crashRate: clamp(0.03 * (1 + (85 - r.skill) / 25), 0.012, 0.07),
      mistakeRate: clamp(0.35 * (1 + (85 - r.skill) / 30), 0.1, 0.7),
      strat: 'normal', tyre: 100, tyreWarn: 0, stratLaps: {}, aggr: 0.5, nextDecide: 1e9, lastMsgT: -99,
    };
  });
  RS.order = RS.riders.map(r => r.id);

  // ── UI ──
  showScreen('race-screen');
  document.getElementById('race-circuit-name').textContent = `${circuit.name.toUpperCase()} · ${circuit.country.toUpperCase()}`;
  document.getElementById('race-season-label').textContent = `${CLASSES[cls].label} · ${CS.year}`;
  document.getElementById('race-round').textContent = round + 1;
  document.getElementById('race-total').textContent = TOTAL_ROUNDS;
  setSessionHeader(true);
  document.getElementById('race-log').innerHTML = '';
  document.getElementById('strat-bar').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('qual-overlay').classList.add('hidden');
  buildFollowSelect();
  setSpeed(1);
  buildTrackSVG(round);
  // semua pembalap mulai di garasi timnya
  RS.riders.forEach(r => { r.d = pitBoxOf(r); r.lane = r.laneT = RS.pit.boxLane; r.pit = null; r.home = false; });
  weatherInit();
  buildTower();
  renderFrame(true);
  updateTower(); updateMeCard();
  document.getElementById('race-clock').textContent = '0:00.0';
  addLog(`🟢 <b>Kualifikasi ${CLASSES[cls].label}</b> dimulai — pit lane dibuka! Tiap pembalap: 1 out lap + ${QUALI_FLYING} lap cepat.`, 'log-lap');
  AUDIO.raceStart(cls);
  RS.running = true;
  RS.lastTs = performance.now();
  RS.raf = requestAnimationFrame(loop);
}

function setSessionHeader(quali) {
  document.querySelector('.race-header .lap-counter').classList.toggle('hidden', quali);
  document.getElementById('session-tag').classList.toggle('hidden', !quali);
  document.getElementById('skip-btn').title = quali ? 'Langsung ke hasil kualifikasi' : 'Langsung ke hasil';
}

const qualiRelevant = (r) => r.isPlayer || r.id === RS.followId;

function qualiStep(dt, verbose) {
  RS.t += dt;
  const T = RS.t;
  for (const r of RS.riders) {
    if (r.crashed || r.home) continue;
    if (r.waiting) {
      if (T < r.exitT) continue;
      r.waiting = false; r.lapStart = T; r.lapIdx = 0;
      r.pit = { phase: 'out', k: 0, stopT: 0 };
      if (verbose && qualiRelevant(r)) addLog(`🛞 ${nm(r)} keluar dari garasi ${teamOf(r.teamId).name}.`);
    }
    if (r.pit) { r.d += pitMove(r, dt, false) * dt; continue; }      // di pit lane (keluar / kembali ke garasi)
    r.lane += (r.laneT - r.lane) * Math.min(1, dt * 1.5);
    if (r.finished) {                                    // in-lap: pelan kembali ke pit
      const prev = r.d, k = Math.floor(prev) + 1;
      r.d += r.baseV * 0.75 * gripFactor(r) * dt;
      if (prev < k + RS.pit.inD && r.d >= k + RS.pit.inD) r.pit = { phase: 'in', k, stopT: 0, park: true };
      continue;
    }
    const flying = r.lapIdx >= 1;
    let v = r.baseV * (flying ? 1 + r.lapNoise : 0.86) * gripFactor(r);
    if (flying && Math.random() < r.mistakeRate * 0.4 * dt / SIM_LAP) {
      r.mistakeT = rand(0.4, 1.1);
      if (verbose && (qualiRelevant(r) || r.rank <= 3)) addLog(`😬 ${nm(r)} melebar — lap cepatnya rusak!`, 'log-warn');
    }
    if (r.mistakeT > 0) { r.mistakeT -= dt; v *= 0.55; }
    if (flying && Math.random() < r.crashRate * 0.3 * wetRisk(r) * dt / SIM_LAP) { crashRider(r, verbose); continue; }
    r.d += v * dt;
    if (Math.floor(r.d) > r.lapIdx) {                  // melewati garis
      const tx = T - (r.d - Math.floor(r.d)) / Math.max(v, 1e-6);   // saat tepat melewati garis
      const lt = tx - r.lapStart; r.lapStart = tx;
      if (flying) {
        r.lastLap = lt;
        if (lt < r.bestLap) {
          const wasPole = RS.poleId != null ? riderRS(RS.poleId).bestLap : Infinity;
          r.bestLap = lt; r.flash = 1.2; r.flashUp = true;
          if (lt < wasPole) {
            RS.poleId = r.id;
            if (verbose && T > QUALI_GAP * 4) { addLog(`⏱ ${nm(r)} <b>pole sementara</b> ${fmtTime(lt * RS.scale)}`, 'log-purple'); AUDIO.play('whoosh'); }
            const rec = recStore().qlap[RS.circuit.name]?.[RS.cls];
            if (verbose && rec && lt * RS.scale < rec.time && !RS.recAnnounced) { RS.recAnnounced = true; addLog(`🏅 ${nm(r)} memecahkan <b>rekor lap kualifikasi</b> (${fmtTime(rec.time)} milik ${esc(surname(rec.name))})!`, 'log-purple'); }
          } else if (verbose && qualiRelevant(r)) addLog(`⏱ ${nm(r)} memperbaiki waktu: ${fmtTime(lt * RS.scale)}`, 'log-me');
        }
      }
      r.lapIdx++; r.lapsDone = r.lapIdx;
      r.lapNoise = gauss() * 0.0028 + (r.lapIdx === 2 ? 0.0006 : 0);   // lap kedua sedikit lebih cepat (grip naik)
      if (r.lapIdx > QUALI_FLYING) {
        r.finished = true; r.finishT = T; RS.finishedCount++;
        if (verbose && qualiRelevant(r)) addLog(`🏠 ${nm(r)} kembali ke pit — waktu terbaik ${isFinite(r.bestLap) ? fmtTime(r.bestLap * RS.scale) : '—'}.`);
      }
    }
  }
  // urutan: waktu terbaik; yang belum punya waktu di belakang
  RS.order = [...RS.riders].sort((a, b) => (a.bestLap - b.bestLap) || (a.exitT - b.exitT)).map(r => r.id);
  RS.order.forEach((id, i) => { const r = riderRS(id); r.prevRank = r.rank; r.rank = i + 1; if (r.flash > 0) r.flash -= dt; });
  if (RS.riders.every(r => r.home || r.crashed)) finishQuali();
}

function updateTowerQuali() {
  const pole = riderRS(RS.order[0]);
  RS.order.forEach((id, i) => {
    const rr = riderRS(id), row = document.getElementById(`tw-${id}`);
    const has = isFinite(rr.bestLap);
    row.style.transform = `translateY(${i * rowH()}px)`;
    row.querySelector('.tw-pos').textContent = has ? i + 1 : '–';
    let gap;
    if (rr.crashed && !has) gap = `<span class="tw-dnf">💥 CRASH</span>`;
    else if (!has) gap = `<span class="tw-dim">${rr.waiting ? 'di pit' : rr.lapIdx === 0 ? 'out lap' : 'lap cepat'}</span>`;
    else if (i === 0) gap = fmtTime(rr.bestLap * RS.scale);
    else gap = '+' + ((rr.bestLap - pole.bestLap) * RS.scale).toFixed(3);
    row.querySelector('.tw-gap').innerHTML = gap;
    row.querySelector('.tw-chg').innerHTML = '';
    const icon = rr.crashed ? '💥' : rr.waiting ? '' : rr.finished ? '🏠' : rr.lapIdx >= 1 ? '🟢' : '⚪';
    const st = row.querySelector('.tw-strat');
    if (st.textContent !== icon) {
      st.textContent = icon;
      st.title = { '💥': 'Crash', '🏠': 'Di pit (selesai)', '🟢': 'Lap cepat', '⚪': 'Out lap' }[icon] || '';
    }
    row.classList.toggle('tw-out', rr.crashed);
    row.classList.toggle('tw-fin', rr.finished || rr.waiting);
    if (rr.flash > 0) row.classList.add('flash-up'); else row.classList.remove('flash-up', 'flash-down');
  });
}

function updateMeCardQuali(me) {
  const team = teamOf(me.teamId), idx = RS.order.indexOf(me.id), has = isFinite(me.bestLap);
  const pole = riderRS(RS.order[0]);
  let status;
  if (me.crashed) status = '<span class="tw-dnf">💥 CRASH — sesi selesai</span>';
  else if (me.waiting) status = '🅿️ Menunggu di pit lane';
  else if (me.finished) status = '🏠 Sesi selesai, kembali ke pit';
  else if (me.lapIdx === 0) status = '⚪ Out lap — memanaskan ban';
  else status = `🟢 Lap cepat ${me.lapIdx}/${QUALI_FLYING}`;
  document.getElementById('me-card').innerHTML = `
    <div class="me-head" style="--tc:${team.color}">
      <div class="me-num" style="background:${team.color};color:${textOn(team.color)}">${me.number}</div>
      <div class="me-id"><div class="me-name">${me.isPlayer ? '★' : '🎯'} ${esc(me.name)}</div><div class="me-team">${team.name}</div></div>
      <div class="me-pos">${has ? 'P' + (idx + 1) : '—'}</div>
    </div>
    <div class="me-status">${status}<span class="me-strat">⏱ Kualifikasi</span></div>
    <div class="me-grid">
      <div><label>Lap terbaik</label><b>${has ? fmtTime(me.bestLap * RS.scale) : '—'}</b></div>
      <div><label>Gap ke pole</label><b>${has && pole !== me ? '+' + ((me.bestLap - pole.bestLap) * RS.scale).toFixed(3) : has ? 'POLE' : '—'}</b></div>
      <div><label>Lap terakhir</label><b>${me.lastLap ? fmtTime(me.lastLap * RS.scale) : '—'}</b></div>
      <div><label>Keluar pit</label><b>${me.waiting ? 'dalam ' + Math.ceil((me.exitT - RS.t) * RS.scale) + ' dtk' : 'sudah'}</b></div>
    </div>`;
}

function finishQuali() {
  if (RS.done) return;
  RS.done = true;
  const timed = RS.order.map(riderRS).filter(r => isFinite(r.bestLap));
  const slow = RS.order.map(riderRS).filter(r => !isFinite(r.bestLap));
  const lastT = timed.length ? timed[timed.length - 1].bestLap * RS.scale : RS.circuit.realLap * CLASSES[RS.cls].lapFactor * 1.02;
  const list = [...timed.map(r => ({ id: r.id, time: r.bestLap * RS.scale })),
    ...slow.map((r, i) => ({ id: r.id, time: lastT + 1 + i * 0.3, noTime: true }))];
  setQuali(RS.cls, RS.round, list, true);
  saveGame();
  setSpeed(1);
  updateTower(); updateMeCard();
  const pole = riderOf(list[0].id);
  addLog(`🏁 Sesi selesai! <b>Pole position: ${esc(pole.name)}</b> ${fmtTime(list[0].time)}`, 'log-finish');
  AUDIO.play('bell');
  setTimeout(() => showQualifying(list, 'session'), 900);
}

function skipQuali() {
  let guard = 0;
  while (!RS.done && guard++ < 100000) qualiStep(SUBSTEP, false);
  updateTower(); updateMeCard(); renderFrame(true);
}
