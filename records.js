/**
 * ════════════════════════════════════════════════════════
 *  REKOR & HALL OF FAME
 *  · Rekor lap per sirkuit & kelas (balapan dan kualifikasi)
 *  · Rekor sepanjang masa: gelar, kemenangan, podium, pole, start
 *  · Hall of Fame: pembalap pensiun dengan gelar atau ≥ 10 kemenangan
 * ════════════════════════════════════════════════════════
 */
'use strict';

function recStore() {
  CS.records = CS.records || { lap: {}, qlap: {} };
  CS.alumni = CS.alumni || [];
  return CS.records;
}
// time = detik nyata. Mengembalikan true bila rekor baru.
function checkLapRecord(kind, round, cls, time, riderId) {
  if (!isFinite(time) || time <= 0) return false;
  const R = recStore()[kind === 'quali' ? 'qlap' : 'lap'];
  const key = CIRCUITS[round].name;
  const cur = R[key] && R[key][cls];
  if (cur && cur.time <= time) return false;
  const r = riderOf(riderId); if (!r) return false;
  (R[key] = R[key] || {})[cls] = { time, name: r.name, id: r.id, year: CS.year, nat: r.nat };
  if (cur && r.isPlayer && typeof unlock === 'function') unlock('record');
  return !!cur;   // rekor pertama di sirkuit ini tidak diumumkan sebagai "rekor baru"
}
// pembalap yang meninggalkan grid: simpan ringkasan untuk statistik sepanjang masa
function archiveRider(r) {
  if (!r || r.sub || !r.career || !r.career.starts) return;
  recStore();
  if (CS.alumni.some(a => a.id === r.id)) return;
  CS.alumni.push({ id: r.id, name: r.name, nat: r.nat, isPlayer: r.isPlayer, career: JSON.parse(JSON.stringify(r.career)),
    seasons: (r.seasons || []).length, from: r.seasons?.[0]?.year || CS.year, to: CS.year, retiredAge: CS.year - r.birth,
    best: bestClass(r) });
}
function bestClass(r) {
  const order = ['moto3', 'moto2', 'motogp'];
  return (r.seasons || []).reduce((b, s) => (order.indexOf(s.cls) > order.indexOf(b) ? s.cls : b), 'moto3');
}
// semua pembalap (aktif + alumni) sebagai entri statistik
function allTimeEntries() {
  recStore();
  const act = allRiders().filter(r => !r.sub && r.career.starts).map(r => ({ id: r.id, name: r.name, nat: r.nat, isPlayer: r.isPlayer, career: r.career, active: true, best: bestClass(r) }));
  return [...act, ...CS.alumni.filter(a => !act.some(x => x.id === a.id)).map(a => ({ ...a, active: false }))];
}

let REC_TAB = 'laps', REC_CLS = 'motogp';
function openRecords() {
  REC_CLS = VIEW_CLS || 'motogp';
  renderRecords();
  document.getElementById('records-modal').classList.remove('hidden');
}
function renderRecords() {
  const R = recStore();
  const tabs = [['laps', '⏱ Rekor lap'], ['stats', '📊 Sepanjang masa'], ['hof', '🏛️ Hall of Fame']];
  let body = '';
  if (REC_TAB === 'laps') {
    body = `<div class="rec-cls">${CLASS_IDS.map(c => `<button class="cls-tab ${c === REC_CLS ? 'active' : ''}" data-rcls="${c}" style="--cc:${CLASSES[c].color}">${CLASSES[c].label}</button>`).join('')}</div>
      <table class="rc-table rec-table"><thead><tr><th>Sirkuit</th><th>Lap balapan</th><th>Pemegang</th><th>Lap kualifikasi</th><th>Pemegang</th></tr></thead><tbody>
      ${CIRCUITS.map(c => { const a = R.lap[c.name]?.[REC_CLS], q = R.qlap[c.name]?.[REC_CLS];
        const who = (x) => x ? `<span class="${riderOf(x.id) ? 'rider-link' : ''}" data-rider="${x.id}">${esc(x.name)}</span> <small>${x.year}</small>` : '<span class="tw-dim">—</span>';
        return `<tr><td>${c.name}</td><td class="rec-time">${a ? fmtTime(a.time) : '—'}</td><td>${who(a)}</td><td class="rec-time">${q ? fmtTime(q.time) : '—'}</td><td>${who(q)}</td></tr>`; }).join('')}
      </tbody></table><div class="rc-note">Rekor lap balapan tercatat dari balapan yang ditonton; rekor kualifikasi dari semua sesi kualifikasi.</div>`;
  } else if (REC_TAB === 'stats') {
    const E = allTimeEntries();
    const top = (label, f) => {
      const L = E.filter(e => f(e) > 0).sort((a, b) => f(b) - f(a)).slice(0, 8);
      return `<div class="rec-col"><div class="rec-col-title">${label}</div>${L.length ? L.map((e, i) => `<div class="rec-item ${e.isPlayer ? 'rec-me' : ''}">
        <span class="rec-pos">${i + 1}</span><span class="rec-name ${e.active ? 'rider-link' : ''}" data-rider="${e.id}">${e.isPlayer ? '★ ' : ''}${esc(e.name)}${e.active ? '' : ' <small>(pensiun)</small>'}</span><b>${f(e)}</b></div>`).join('') : '<div class="tw-dim">Belum ada</div>'}</div>`;
    };
    body = `<div class="rec-grid">${top('🏆 Gelar juara', e => e.career.titles.length)}${top('🥇 Kemenangan', e => e.career.wins)}${top('🍾 Podium', e => e.career.podiums)}
      ${top('⏱ Pole position', e => e.career.poles)}${top('💯 Poin', e => e.career.pts)}${top('🏁 Start', e => e.career.starts)}</div>
      <div class="rc-note">Dihitung dari semua kelas sejak musim ${START_YEAR}.</div>`;
  } else {
    const H = (CS.alumni || []).filter(a => a.career.titles.length || a.career.wins >= 10)
      .sort((a, b) => b.career.titles.length - a.career.titles.length || b.career.wins - a.career.wins);
    body = H.length ? `<div class="hof-list">${H.map(a => `<div class="hof-card ${a.isPlayer ? 'rec-me' : ''}">
        <div class="hof-name">🏛️ ${a.isPlayer ? '★ ' : ''}${esc(a.name)} <small>${natHtml(a.nat)}</small></div>
        <div class="hof-sub">${a.from}–${a.to} · ${a.seasons} musim · pensiun usia ${a.retiredAge} · kelas tertinggi ${CLASSES[a.best].label}</div>
        <div class="hof-stats">🏆 ${a.career.titles.length} gelar${a.career.titles.length ? ` (${a.career.titles.map(t => `${CLASSES[t.cls].label} ${t.year}`).join(', ')})` : ''} · 🥇 ${a.career.wins} menang · 🍾 ${a.career.podiums} podium · ⏱ ${a.career.poles} pole · 🏁 ${a.career.starts} start</div>
      </div>`).join('')}</div>`
      : '<div class="hof-empty">Belum ada anggota Hall of Fame.<br><small>Pembalap yang pensiun dengan gelar juara dunia atau minimal 10 kemenangan akan diabadikan di sini.</small></div>';
  }
  document.getElementById('records-body').innerHTML = `<div class="ig-title">🏛️ REKOR &amp; HALL OF FAME</div>
    <div class="res-tabs rec-tabs">${tabs.map(([k, l]) => `<button class="res-tab ${k === REC_TAB ? 'active' : ''}" data-rtab="${k}">${l}</button>`).join('')}</div>${body}`;
  document.querySelectorAll('#records-body [data-rtab]').forEach(b => b.onclick = () => { REC_TAB = b.dataset.rtab; renderRecords(); });
  document.querySelectorAll('#records-body [data-rcls]').forEach(b => b.onclick = () => { REC_CLS = b.dataset.rcls; renderRecords(); });
}
document.addEventListener('click', (e) => {
  const m = document.getElementById('records-modal');
  if (m && !m.classList.contains('hidden') && (e.target === m || e.target.closest('.rec-close'))) m.classList.add('hidden');
});
