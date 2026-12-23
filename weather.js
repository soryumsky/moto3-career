/**
 * ════════════════════════════════════════════════════════
 *  CUACA & BALAPAN BASAH (flag-to-flag)
 *  · Cuaca ditentukan per ronde (kualifikasi) dan per kelas (balapan),
 *    berdasarkan peluang hujan tiap sirkuit (CIRCUITS[i].rain).
 *  · Jenis balapan: kering · basah · hujan turun di tengah balapan ·
 *    trek mengering. Saat cuaca berubah, bendera putih: pembalap boleh
 *    masuk pit dan ganti motor (ban slick ↔ ban hujan).
 *  · Atribut "Trek basah" pembalap sangat berpengaruh saat hujan.
 * ════════════════════════════════════════════════════════
 */
'use strict';

const PIT_REAL = 26;          // detik nyata yang hilang untuk ganti motor (pit lane + lompat motor)
const PIT_LANE_SPEED = 0.25;  // kecepatan relatif di pit lane
const WET_CROSS = 0.42;       // titik basah di mana ban hujan mulai lebih cepat dari slick

function weatherStore() {
  if (!CS.weather || CS.weather.season !== CS.season) CS.weather = { season: CS.season, data: {} };
  return CS.weather.data;
}
function weatherFor(round) {
  const d = weatherStore();
  if (d[round]) return d[round];
  const p = CIRCUITS[round].rain || 0;
  const w = { quali: Math.random() < p * 0.9 ? 1 : 0, race: {} };
  CLASS_IDS.forEach(cls => {
    const x = Math.random();
    let type = 'dry', at = 0;
    if (x < p * 0.4) type = 'wet';
    else if (x < p * 0.75) { type = 'rain'; at = rand(0.2, 0.7); }        // hujan turun di tengah balapan
    else if (x < p) { type = 'drying'; at = rand(0.15, 0.55); }           // basah lalu mengering
    w.race[cls] = { type, at };
  });
  return (d[round] = w);
}
const raceWeather = (cls, round) => weatherFor(round).race[cls];
const qualiWet = (round) => weatherFor(round).quali;
// tingkat basah rata-rata (untuk simulasi cepat)
function avgWet(W) { return W.type === 'wet' ? 1 : W.type === 'rain' ? (1 - W.at) * 0.85 : W.type === 'drying' ? W.at + 0.15 : 0; }

const WEATHER_TXT = {
  dry: ['☀️', 'Cerah'], wet: ['🌧️', 'Hujan'], rain: ['🌦️', 'Kemungkinan hujan'], drying: ['🌤️', 'Basah, akan mengering'],
};
function forecastHtml(round, cls) {
  const q = qualiWet(round), W = raceWeather(cls, round), [ri, rt] = WEATHER_TXT[W.type];
  return `<span class="wx-fc" title="Prakiraan cuaca">⏱ ${q ? '🌧️ basah' : '☀️ kering'} · 🏁 ${ri} ${rt}</span>`;
}

// ── balapan yang ditonton ──
function weatherInit() {
  if (RS.session === 'quali') {
    RS.W = { type: qualiWet(RS.round) ? 'wet' : 'dry', at: 0 };
  } else RS.W = raceWeather(RS.cls, RS.round);
  RS.wet = wetAt(0);
  RS.wetAnnounced = RS.wet > 0.5 ? 2 : 0;
  RS.flagShown = false;
  const tyre = RS.wet > WET_CROSS ? 'rain' : 'slick';
  RS.riders.forEach(r => {
    r.tyreType = tyre; r.inPit = 0; r.pitReq = false; r.pits = 0;
    r.pitThresh = rand(WET_CROSS - 0.08, WET_CROSS + 0.22);   // AI: seberapa cepat bereaksi
    r.dryThresh = rand(WET_CROSS - 0.25, WET_CROSS - 0.05);
  });
  renderWeatherFx();
  const tag = document.getElementById('weather-tag');
  const [ic, tx] = WEATHER_TXT[RS.W.type];
  tag.textContent = RS.session === 'quali' ? (RS.W.type === 'wet' ? '🌧️ BASAH' : '☀️ KERING') : `${ic} ${tx.toUpperCase()}`;
  document.getElementById('pit-btn')?.remove();
  if (RS.session !== 'quali' && (RS.W.type === 'rain' || RS.W.type === 'drying') && RS.riders.some(r => r.isPlayer)) {
    const b = document.createElement('button');
    b.id = 'pit-btn'; b.className = 'strat-btn pit-btn'; b.title = 'Masuk pit & ganti motor (P)';
    b.innerHTML = '<span>🔧</span><em>Pit</em>';
    b.onclick = requestPlayerPit;
    document.getElementById('strat-bar').appendChild(b);
    updatePitBtn();
  }
}
function wetAt(leaderD) {
  const W = RS.W; if (!W) return 0;
  if (W.type === 'wet') return 1;
  if (W.type === 'dry') return 0;
  const x = leaderD - W.at * RS.laps;
  if (W.type === 'rain') return clamp(x / 1.4, 0, 1);
  return 1 - clamp(x / 2.6, 0, 1);    // drying
}
// pengali kecepatan dari kondisi trek & ban
function gripFactor(r) {
  const w = RS.wet;
  let g = r.tyreType === 'rain' ? 1 - 0.07 * (1 - w) - 0.085 * w : 1 - 0.36 * Math.pow(w, 1.6);
  return g * (1 + (r.attr?.wet || 0) * w * PERF_K);
}
// pengali risiko crash
function wetRisk(r) {
  const w = RS.wet;
  return 1 + 1.3 * w + (r.tyreType === 'slick' ? 7 * Math.max(0, w - 0.3) : 0) - (r.attr?.wet || 0) * 0.05 * w;
}
// pengali keausan ban (ban hujan cepat habis di trek kering)
function wetWear(r) { return r.tyreType === 'rain' && RS.wet < 0.3 ? 4 : 1; }
const rightTyre = () => (RS.wet > WET_CROSS ? 'rain' : 'slick');

function weatherStep(dt, verbose) {
  if (!RS.W || RS.W.type === 'dry') return;
  let L = 0; for (const r of RS.riders) if (!r.crashed && r.d > L) L = r.d;
  const prev = RS.wet;
  RS.wet = wetAt(L);
  if (Math.abs(RS.wet - prev) > 0.002 || !RS.fxShown) renderWeatherFx();
  if (RS.session === 'quali') return;
  // pengumuman
  if (RS.W.type === 'rain') {
    if (RS.wetAnnounced < 1 && RS.wet > 0.03) {
      RS.wetAnnounced = 1;
      updatePitBtn();
      addMoment('rain', '🌧️ Hujan mulai turun — bendera putih', [RS.order[0]]);
      if (verbose) { addLog('🌧️ <b>Hujan mulai turun!</b> Bendera putih dikibarkan — <b>flag-to-flag</b>: pembalap boleh masuk pit untuk ganti ke motor ban hujan.', 'log-warn'); AUDIO.play('warn'); showToast('🌧️ Hujan turun! Bendera putih'); }
    }
    if (RS.wetAnnounced < 2 && RS.wet > 0.6) { RS.wetAnnounced = 2; if (verbose) addLog('🌧️ Trek kini <b>basah total</b> — ban slick sangat berbahaya!', 'log-warn'); }
  } else if (RS.W.type === 'drying') {
    if (RS.wetAnnounced < 3 && RS.wet < 0.97) {
      RS.wetAnnounced = 3;
      updatePitBtn();
      if (verbose) { addLog('🌤️ <b>Hujan berhenti</b>, garis balap mulai mengering. Bendera putih — pembalap boleh ganti ke motor ban slick.', 'log-warn'); AUDIO.play('warn'); showToast('🌤️ Trek mulai mengering'); }
    }
  }
  // keputusan pit AI + peringatan pemain
  const target = rightTyre();
  for (const r of RS.riders) {
    if (r.crashed || r.finished || r.inPit > 0 || r.pitReq || r.tyreType === target) continue;
    if (r.isPlayer) {
      const bad = r.tyreType === 'slick' ? RS.wet > 0.85 : RS.wet < 0.1;
      if (bad) { r.pitReq = true; if (verbose) addLog('📻 Tim memanggil Anda <b>masuk pit</b> — kondisi trek sudah tidak cocok dengan ban Anda!', 'log-me'); updatePitBtn(); }
      else if (!r.pitHint && verbose) { r.pitHint = true; addLog('📻 Kondisi trek berubah. Tekan <b>🔧 Pit</b> untuk ganti motor saat waktunya tepat.', 'log-me'); }
      continue;
    }
    const go = r.tyreType === 'slick' ? RS.wet > r.pitThresh : RS.wet < r.dryThresh;
    if (go) {
      r.pitReq = true;
      if (verbose && (r.rank <= 5 || r.id === RS.followId)) addLog(`🔧 ${nm(r)} memutuskan masuk pit untuk ganti motor.`);
    }
  }
  // pembalap di pit lane
  for (const r of RS.riders) {
    if (r.inPit <= 0 || r.crashed || r.finished) continue;
    r.inPit -= dt;
    r.d += r.baseV * PIT_LANE_SPEED * dt;
    if (r.inPit <= 0) {
      r.inPit = 0; r.laneT = rand(-1, 1);
      if (verbose && (r.isPlayer || r.rank <= 6 || r.id === RS.followId)) addLog(`🏍️ ${nm(r)} keluar pit dengan motor ban ${r.tyreType === 'rain' ? 'hujan 🌧️' : 'slick ☀️'} (P${r.rank}).`);
    }
  }
}
// dipanggil saat pembalap melewati garis finis (dari simStep)
function maybeEnterPit(r, verbose) {
  if (!r.pitReq || r.finished || r.crashed) return false;
  r.pitReq = false; r.pits++;
  r.inPit = PIT_REAL / RS.scale / (1 - PIT_LANE_SPEED);
  r.tyreType = r.tyreType === 'rain' ? 'slick' : 'rain';
  r.tyre = 100; r.tyreWarn = 0; r.lane = r.laneT = 2.7;
  if (verbose && (r.isPlayer || r.rank <= 8 || r.id === RS.followId)) addLog(`🔧 ${nm(r)} masuk pit — <b>ganti motor</b>.`, r.isPlayer ? 'log-me' : '');
  if (r.isPlayer) updatePitBtn();
  return true;
}
// pit hanya masuk akal ke arah perubahan cuaca, setelah bendera putih
function pitAllowed(me) {
  if (!RS.W) return false;
  if (RS.W.type === 'rain') return me.tyreType === 'slick' && RS.wetAnnounced >= 1;
  if (RS.W.type === 'drying') return me.tyreType === 'rain' && RS.wetAnnounced >= 3;
  return false;
}
function requestPlayerPit() {
  const me = RS.riders.find(r => r.isPlayer);
  if (!me || me.crashed || me.finished || me.inPit > 0) return;
  if (!pitAllowed(me) && !me.pitReq) { showToast(RS.W.type === 'rain' && me.tyreType === 'slick' ? '🔧 Tunggu hujan turun dulu' : RS.W.type === 'drying' && me.tyreType === 'rain' ? '🔧 Tunggu trek mulai mengering' : '🔧 Motor Anda sudah sesuai kondisi'); return; }
  me.pitReq = !me.pitReq;
  addLog(me.pitReq ? '📻 Anda akan <b>masuk pit</b> di akhir lap ini.' : '📻 Rencana masuk pit dibatalkan.', 'log-me');
  updatePitBtn();
}
function updatePitBtn() {
  const b = document.getElementById('pit-btn'); if (!b) return;
  const me = RS.riders.find(r => r.isPlayer); if (!me) return;
  b.classList.toggle('active', !!me.pitReq);
  b.querySelector('em').textContent = me.inPit > 0 ? 'Di pit' : me.pitReq ? 'Lap ini' : `Pit · ${me.tyreType === 'rain' ? '🌧️' : '☀️'}`;
  b.disabled = me.crashed || me.finished || me.inPit > 0;
  b.classList.toggle('pit-ready', pitAllowed(me) && !me.pitReq);
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && !/input|select|textarea/i.test(e.target.tagName) && document.getElementById('pit-btn')) requestPlayerPit();
});

// ── visual: hujan & trek basah ──
function renderWeatherFx() {
  RS.fxShown = true;
  const w = RS.wet || 0, W = RS.W || { type: 'dry' };
  // intensitas hujan yang turun (beda dengan tingkat basah trek: saat mengering hujan sudah berhenti)
  const fall = W.type === 'wet' ? 1 : W.type === 'rain' ? w : W.type === 'drying' ? clamp((w - 0.97) * 33, 0, 1) : 0;
  const fx = document.getElementById('rain-fx');
  if (fx) { fx.style.opacity = (fall > 0.02 ? 0.3 + fall * 0.7 : 0).toFixed(2); fx.classList.toggle('hidden', fall <= 0.02); }
  const svg = document.getElementById('track-svg');
  if (svg) svg.style.setProperty('--wet', w.toFixed(2));
  if (svg) svg.classList.toggle('trk-wet', w > 0.02);
  AUDIO.setRain(fall);
}
