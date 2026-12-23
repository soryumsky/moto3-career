/**
 * ════════════════════════════════════════════════════════
 *  AUDIO — musik latar & efek suara, semuanya disintesis
 *  dengan Web Audio API (tanpa file audio, tetap jalan offline).
 *   · Musik latar  : loop elektronik prosedural (bass, drum, pad, arpeggio)
 *   · Suara motor  : mesin pembalap yang diikuti kamera — putaran naik di
 *                    lurus (pindah gigi), turun di tikungan; beda tiap kelas
 *   · Efek         : lampu start, crash, menyalip, lap terakhir, finis, penonton
 * ════════════════════════════════════════════════════════
 */
'use strict';

const AUDIO = (() => {
  const SETTINGS_KEY = 'rtm_audio';
  const st = Object.assign({ music: true, sfx: true }, (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; } })());
  let ctx = null, master, musicBus, sfxBus, noiseBuf, unlocked = false;
  let screen = 'home-screen';

  const save = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(st)); } catch { /* abaikan */ } };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const now = () => ctx.currentTime;

  // ── inisialisasi (harus dari gesture pengguna: aturan autoplay browser) ──
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolumes(true);
    return true;
  }
  function unlock() {
    if (!init()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!unlocked) { unlocked = true; if (st.music) Music.start(); }
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume();
  });

  function applyVolumes(instant) {
    if (!ctx) return;
    const race = screen === 'race-screen';
    const m = st.music ? (race ? 0.32 : 0.75) : 0;
    const s = st.sfx ? 1 : 0;
    musicBus.gain.setTargetAtTime(m, now(), instant ? 0.01 : 0.4);
    sfxBus.gain.setTargetAtTime(s, now(), instant ? 0.01 : 0.15);
  }

  // ── blok bangunan suara ──
  function noise(dur, t0 = now()) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.05);
    return src;
  }
  function env(g, t0, a, peak, dec, sus = 0.0001) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t0 + a + dec);
  }
  function tone(freq, dur, { type = 'sine', vol = 0.2, t0 = now(), attack = 0.005, bus = sfxBus, slideTo = null } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env(g, t0, attack, vol, dur);
    o.connect(g).connect(bus); o.start(t0); o.stop(t0 + attack + dur + 0.05);
  }

  // ═════════════════════════════════════════════
  //  MUSIK LATAR — loop prosedural 112 BPM (A minor)
  // ═════════════════════════════════════════════
  const Music = (() => {
    const BPM = 112, STEP = 60 / BPM / 4;            // 1 step = 1/16 not
    const CHORDS = [                                  // akar bass, nada akor
      { root: 45, tones: [57, 60, 64] },              // Am
      { root: 41, tones: [53, 57, 60] },              // F
      { root: 48, tones: [55, 60, 64] },              // C
      { root: 43, tones: [55, 59, 62] },              // G
    ];
    const ARP = [0, 1, 2, 3, 2, 1, 0, 1, 0, 2, 3, 2, 1, 2, 0, 2];
    const BASS = { 0: 0, 3: 0, 6: 0, 8: 0, 10: 12, 11: 0, 14: 0 };
    let timer = null, nextT = 0, step = 0, bus = null;

    function kick(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      env(g, t, 0.002, 0.55, 0.22); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.3);
    }
    function snare(t) {
      const n = noise(0.2, t), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'highpass'; f.frequency.value = 1400;
      env(g, t, 0.002, 0.22, 0.16); n.connect(f).connect(g).connect(bus);
      tone(190, 0.08, { type: 'triangle', vol: 0.12, t0: t, bus });
    }
    function hat(t, v) {
      const n = noise(0.06, t), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'highpass'; f.frequency.value = 7000;
      env(g, t, 0.001, v, 0.04); n.connect(f).connect(g).connect(bus);
    }
    function synth(m, t, dur, type, vol, cutoff) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = type; o.frequency.value = mtof(m);
      f.type = 'lowpass'; f.frequency.value = cutoff;
      env(g, t, 0.006, vol, dur); o.connect(f).connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.1);
    }
    function pad(ch, t, dur) {
      ch.tones.forEach((m, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = (i - 1) * 6;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.035, t + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
      });
    }
    function schedule(s, t) {
      const bar = Math.floor(s / 16), pos = s % 16, ch = CHORDS[bar % 4];
      const section = bar % 16;                        // 0–3 intro, 4–15 penuh
      if (pos === 0) pad(ch, t, STEP * 16);
      if (pos === 0 || pos === 8 || (pos === 10 && bar % 2)) kick(t);
      if (pos === 4 || pos === 12) snare(t);
      if (pos % 2 === 0) hat(t, pos % 4 === 2 ? 0.07 : 0.035);
      if (BASS[pos] !== undefined) synth(ch.root + BASS[pos], t, STEP * 1.6, 'sawtooth', 0.13, 420);
      if (section >= 4) {
        const tones = [...ch.tones, ch.tones[0] + 12];
        const up = section >= 12 ? 12 : 0;             // bagian akhir: arpeggio satu oktaf lebih tinggi
        synth(tones[ARP[pos]] + up, t, STEP * 0.9, 'square', 0.045, 2600);
      }
    }
    function tick() {
      while (nextT < ctx.currentTime + 0.15) { schedule(step, nextT); step++; nextT += STEP; }
    }
    return {
      start() {
        if (!ctx || timer) return;
        bus = ctx.createGain(); bus.gain.value = 1; bus.connect(musicBus);
        step = 0; nextT = ctx.currentTime + 0.1;
        timer = setInterval(tick, 30); tick();
      },
      stop() {
        if (!timer) return;
        clearInterval(timer); timer = null;
        const b = bus; b.gain.setTargetAtTime(0.0001, now(), 0.15); setTimeout(() => b.disconnect(), 800);
      },
    };
  })();

  // ═════════════════════════════════════════════
  //  SUARA MOTOR
  // ═════════════════════════════════════════════
  // Karakter mesin: Moto3 satu silinder 250cc (melengking & kasar), Moto2 tiga silinder,
  // MotoGP V4 1000cc (berat & bergemuruh).
  const PROFILES = {
    moto3:  { fmin: 78, fmax: 215, sub: 0.25, buzz: 0.7, drive: 3.0, vol: 0.30, am: 0.45 },
    moto2:  { fmin: 66, fmax: 190, sub: 0.45, buzz: 0.45, drive: 3.5, vol: 0.32, am: 0.3 },
    motogp: { fmin: 52, fmax: 172, sub: 0.75, buzz: 0.35, drive: 5.0, vol: 0.34, am: 0.35 },
  };
  let eng = null;

  function shaperCurve(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }

  function engineStart(cls) {
    if (!ctx) return;
    engineStop(true);
    const P = PROFILES[cls] || PROFILES.moto3;
    const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(sfxBus);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 2.5; filter.frequency.value = 900;
    const shaper = ctx.createWaveShaper(); shaper.curve = shaperCurve(P.drive); shaper.oversample = '2x';
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    const am = ctx.createGain(); am.gain.value = 1;
    mix.connect(am).connect(shaper).connect(filter).connect(out);
    const mk = (type, mult, vol, det = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.detune.value = det; g.gain.value = vol; o.connect(g).connect(mix); o.start();
      return { o, mult };
    };
    const oscs = [mk('sawtooth', 1, 0.6), mk('square', 0.5, P.sub), mk('sawtooth', 2, P.buzz * 0.5, 7)];
    // denyut pembakaran (amplitudo naik-turun mengikuti putaran mesin)
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.type = 'sine'; lfoG.gain.value = P.am; lfo.connect(lfoG).connect(am.gain); lfo.start();
    // suara rombongan motor lain di sekitar (latar)
    const packOut = ctx.createGain(); packOut.gain.value = 0.0001;
    const packF = ctx.createBiquadFilter(); packF.type = 'bandpass'; packF.frequency.value = 700; packF.Q.value = 0.6;
    const packShaper = ctx.createWaveShaper(); packShaper.curve = shaperCurve(2.5);
    packShaper.connect(packF).connect(packOut).connect(sfxBus);
    const pack = [0, 1, 2].map(i => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; g.gain.value = 0.25; o.connect(g).connect(packShaper); o.start();
      return { o, rpm: 0.4 + i * 0.2, dir: 1, rate: 0.25 + Math.random() * 0.3 };
    });
    eng = { P, out, filter, oscs, lfo, pack, packOut, rpm: 0.22, gear: 1, thr: 0, blipT: 0, startBoost: 0, nodes: [...oscs.map(x => x.o), lfo, ...pack.map(x => x.o)] };
  }

  function engineStop(instant) {
    if (!eng) return;
    const e = eng; eng = null;
    const t = instant ? 0.02 : 0.25;
    e.out.gain.setTargetAtTime(0.0001, now(), t / 3); e.packOut.gain.setTargetAtTime(0.0001, now(), t / 3);
    setTimeout(() => { e.nodes.forEach(o => { try { o.stop(); } catch { /* sudah berhenti */ } }); e.out.disconnect(); e.packOut.disconnect(); }, t * 1000 + 200);
  }

  // kelengkungan lintasan di depan pembalap: 0 = lurus, 1 = tikungan tajam
  let curvCache = null;
  function curvature() {
    if (curvCache && curvCache.src === RS.samples) return curvCache.c;
    const S = RS.samples, N = S.length, c = new Float32Array(N), k = Math.max(3, Math.round(N / 80));
    const ang = (i) => { const a = S[(i + N) % N], b = S[(i + 1 + N) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    for (let i = 0; i < N; i++) {
      let d = ang(i + k) - ang(i - k);
      while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      c[i] = Math.min(1, Math.abs(d) / 1.0);
    }
    curvCache = { src: S, c };
    return c;
  }
  function cornerAhead(d) {
    const c = curvature(), N = c.length;
    const i0 = Math.floor((d - Math.floor(d)) * N), from = Math.round(N / 300), to = Math.round(N / 28);
    let m = 0;
    for (let k = from; k < to; k += 2) m = Math.max(m, c[(i0 + k) % N] * (1 - 0.4 * k / to));
    return m;
  }

  function engineUpdate(dtReal) {
    if (!eng || typeof RS === 'undefined' || !RS.riders || !RS.samples || !RS.samples.length) return;
    const e = eng, P = e.P, t = now();
    const fol = riderRS(RS.followId) || RS.riders.find(r => r.isPlayer) || riderRS(RS.order[0]);
    if (!fol) return;
    const focus = RS.followId != null || fol.isPlayer;
    const dt = dtReal * Math.min(Math.max(RS.speed, 1), 2);
    let vol = P.vol * (focus ? 1 : 0.6), target = 1;

    if (fol.crashed) { vol = 0; }
    else if (!RS.started) {                         // di grid: idle sambil memainkan gas
      e.blipT -= dtReal;
      if (e.blipT <= 0) { e.thr = 1; e.blipT = 0.5 + Math.random() * 0.9; }
      e.thr = Math.max(0, e.thr - dtReal * 3.5);
      target = 0.22 + e.thr * 0.6;
      e.rpm += (target - e.rpm) * Math.min(1, dtReal * 9);
      e.gear = 1;
    } else if (fol.finished || fol.waiting || RS.speed === 0) {    // finis / pause: kembali idle
      e.thr = 0; e.rpm += (0.2 - e.rpm) * Math.min(1, dtReal * 2);
      vol *= fol.finished ? Math.max(0.15, 1 - (RS.t - fol.finishT) / 6) : 0.4;
    } else {
      const corner = cornerAhead(fol.d) + (fol.mistakeT > 0 ? 0.6 : 0);
      const braking = corner > 0.45;
      e.thr += ((braking ? 0.1 : 1) - e.thr) * Math.min(1, dt * 6);
      if (!braking) {
        e.rpm += dt * 1.25 / (0.55 + e.gear * 0.32);
        if (e.rpm >= 0.97) {
          if (e.gear < 6) { e.gear++; e.rpm = 0.58 + e.gear * 0.035; }
          else e.rpm = 0.95 + Math.random() * 0.03;     // limiter
        }
      } else {
        const tgtGear = corner > 0.8 ? 2 : corner > 0.6 ? 3 : 4;
        e.rpm -= dt * 0.9;
        if (e.rpm < 0.55 && e.gear > tgtGear) { e.gear--; e.rpm = Math.min(0.9, e.rpm + 0.24); }   // blip turun gigi
        e.rpm = Math.max(0.35, e.rpm);
      }
      // menit-menit pertama setelah start: suara rombongan penuh
      e.startBoost = Math.max(0, 1 - RS.t / 5);
    }

    const f = P.fmin + (P.fmax - P.fmin) * e.rpm;
    e.oscs.forEach(x => x.o.frequency.setTargetAtTime(f * x.mult, t, 0.025));
    e.lfo.frequency.setTargetAtTime(f / 4, t, 0.03);
    e.filter.frequency.setTargetAtTime(500 + e.rpm * 2600 + e.thr * 1500, t, 0.04);
    e.out.gain.setTargetAtTime(Math.max(0.0001, vol * (0.5 + 0.5 * e.thr)), t, fol.crashed ? 0.05 : 0.08);

    // rombongan: makin ramai bila banyak motor dekat pembalap yang diikuti
    let near = 0;
    if (RS.started) RS.riders.forEach(r => { if (r !== fol && !r.crashed && !r.finished && !r.waiting && Math.abs(r.d - fol.d) < 0.035) near++; });
    const packVol = RS.speed === 0 ? 0.02 : 0.05 + Math.min(1, near / 5) * 0.12 + e.startBoost * 0.2 + (RS.started ? 0 : 0.06);
    e.packOut.gain.setTargetAtTime(packVol, t, 0.3);
    e.pack.forEach(p => {
      p.rpm += p.dir * p.rate * dtReal * (RS.speed ? 1 : 0.2);
      if (p.rpm > 0.95) { p.rpm = 0.6; } else if (p.rpm < 0.3) p.dir = 1;
      if (Math.random() < dtReal * 0.4) p.dir = -p.dir;
      p.o.frequency.setTargetAtTime(P.fmin * 1.05 + (P.fmax - P.fmin) * p.rpm, t, 0.05);
    });
  }

  // ═════════════════════════════════════════════
  //  EFEK SUARA
  // ═════════════════════════════════════════════
  const Sfx = {
    click() { tone(1500, 0.03, { type: 'triangle', vol: 0.06 }); },
    light() { tone(660, 0.22, { type: 'square', vol: 0.09 }); },
    go() { tone(990, 0.5, { type: 'square', vol: 0.1 }); Sfx.crowd(1.8, 0.16); },
    crash(focus) {
      const v = focus ? 0.5 : 0.22, t = now();
      const n = noise(0.9, t), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(4000, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.8);
      env(g, t, 0.005, v, 0.8); n.connect(f).connect(g).connect(sfxBus);
      tone(90, 0.35, { vol: v * 0.9, slideTo: 40 });
      [0.12, 0.28, 0.41].forEach((d, i) => {               // gesekan & benturan motor yang terlempar
        const n2 = noise(0.12, t + d), f2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
        f2.type = 'bandpass'; f2.frequency.value = 1800 - i * 400; env(g2, t + d, 0.004, v * 0.5, 0.1);
        n2.connect(f2).connect(g2).connect(sfxBus);
      });
    },
    whoosh() {
      const t = now(), n = noise(0.45, t), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.2); f.frequency.exponentialRampToValueAtTime(700, t + 0.42);
      env(g, t, 0.05, 0.16, 0.38); n.connect(f).connect(g).connect(sfxBus);
    },
    bell() { [0, 0.45].forEach(d => { tone(880, 1.1, { vol: 0.12, t0: now() + d }); tone(1320, 0.9, { vol: 0.06, t0: now() + d }); }); },
    warn() { tone(520, 0.1, { type: 'square', vol: 0.07 }); tone(520, 0.1, { type: 'square', vol: 0.07, t0: now() + 0.16 }); },
    finish() {
      [60, 64, 67, 72, 76].forEach((m, i) => tone(mtof(m), i === 4 ? 0.9 : 0.16, { type: 'square', vol: 0.07, t0: now() + i * 0.12 }));
      Sfx.crowd(3.2, 0.22);
    },
    crowd(dur, vol) {
      const t = now(), n = noise(dur + 0.3, t), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f).connect(g).connect(sfxBus);
    },
  };
  const play = (name, ...a) => { if (ctx && unlocked && st.sfx && Sfx[name]) Sfx[name](...a); };

  // klik tombol
  document.addEventListener('click', (e) => { if (e.target.closest('button, .mode-btn, .cls-tab')) play('click'); });

  // ── antarmuka pengaturan ──
  function refreshUI() {
    document.querySelectorAll('[data-audio-toggle]').forEach(b => {
      const k = b.dataset.audioToggle, on = st[k];
      b.classList.toggle('off', !on);
      const lbl = b.querySelector('.au-lbl');
      if (lbl) lbl.textContent = k === 'music' ? `Musik: ${on ? 'ON' : 'OFF'}` : `Efek suara: ${on ? 'ON' : 'OFF'}`;
      b.querySelector('.au-ico').textContent = k === 'music' ? (on ? '🎵' : '🔇') : (on ? '🔊' : '🔈');
    });
  }
  function toggle(k) {
    st[k] = !st[k]; save(); unlock();
    if (k === 'music') { if (st.music) Music.start(); }
    applyVolumes(); refreshUI();
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-audio-toggle]'); if (b) toggle(b.dataset.audioToggle); });
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || /input|select|textarea/i.test(e.target.tagName)) return;
    const anyOn = st.music || st.sfx;
    st.music = st.sfx = !anyOn; save(); unlock(); if (st.music) Music.start(); applyVolumes(); refreshUI();
  });
  document.addEventListener('DOMContentLoaded', refreshUI);

  // ── suara hujan: noise yang difilter, kerasnya mengikuti intensitas hujan ──
  let rain = null;
  function setRain(level) {
    if (!ctx || !unlocked) return;
    if (level <= 0.01) { if (rain) { const r = rain; rain = null; r.g.gain.setTargetAtTime(0.0001, now(), 0.3); setTimeout(() => { try { r.src.stop(); } catch { /* */ } }, 1500); } return; }
    if (!rain) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      src.connect(hp).connect(lp).connect(g).connect(sfxBus); src.start();
      rain = { src, g };
    }
    rain.g.gain.setTargetAtTime(0.05 + level * 0.11, now(), 0.4);
  }

  return {
    play, refreshUI, setRain,
    onScreen(id) { screen = id; if (id !== 'race-screen') { engineStop(); setRain(0); } applyVolumes(); },
    raceStart(cls) { if (ctx) engineStart(cls); },
    raceStop() { engineStop(); setRain(0); },
    update: engineUpdate,
    _debug: () => eng && { rpm: +eng.rpm.toFixed(2), gear: eng.gear, thr: +eng.thr.toFixed(2), ctx: ctx.state },
  };
})();
