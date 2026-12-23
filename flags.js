/**
 * ════════════════════════════════════════════════════════
 *  BENDERA NEGARA
 *  Kode 3 huruf (gaya MotoGP) → emoji bendera. Di perangkat yang tidak
 *  bisa menampilkan emoji bendera (mis. Windows) dipakai bendera CSS sederhana.
 * ════════════════════════════════════════════════════════
 */
'use strict';

// kode: [ISO-2, nama, latar CSS cadangan]
const FLAGS = {
  INA: ['ID', 'Indonesia', 'linear-gradient(#ce1126 50%,#fff 50%)'],
  SPA: ['ES', 'Spanyol', 'linear-gradient(#aa151b 25%,#f1bf00 25% 75%,#aa151b 75%)'],
  ITA: ['IT', 'Italia', 'linear-gradient(90deg,#009246 33%,#fff 33% 66%,#ce2b37 66%)'],
  JPN: ['JP', 'Jepang', 'radial-gradient(circle,#bc002d 27%,#fff 29%)'],
  FRA: ['FR', 'Prancis', 'linear-gradient(90deg,#0055a4 33%,#fff 33% 66%,#ef4135 66%)'],
  POR: ['PT', 'Portugal', 'linear-gradient(90deg,#006600 40%,#ff0000 40%)'],
  GBR: ['GB', 'Inggris Raya', 'linear-gradient(90deg,transparent 42%,#c8102e 42% 58%,transparent 58%),linear-gradient(transparent 38%,#c8102e 38% 62%,transparent 62%),#012169'],
  GER: ['DE', 'Jerman', 'linear-gradient(#000 33%,#dd0000 33% 66%,#ffce00 66%)'],
  AUT: ['AT', 'Austria', 'linear-gradient(#ed2939 33%,#fff 33% 66%,#ed2939 66%)'],
  NED: ['NL', 'Belanda', 'linear-gradient(#ae1c28 33%,#fff 33% 66%,#21468b 66%)'],
  BEL: ['BE', 'Belgia', 'linear-gradient(90deg,#000 33%,#fdda24 33% 66%,#ef3340 66%)'],
  SUI: ['CH', 'Swiss', 'linear-gradient(90deg,transparent 42%,#fff 42% 58%,transparent 58%) center/62% 62% no-repeat,linear-gradient(transparent 42%,#fff 42% 58%,transparent 58%) center/62% 62% no-repeat,#d52b1e'],
  CZE: ['CZ', 'Ceko', 'linear-gradient(90deg,#11457e 30%,transparent 30%),linear-gradient(#fff 50%,#d7141a 50%)'],
  FIN: ['FI', 'Finlandia', 'linear-gradient(90deg,transparent 28%,#002f6c 28% 42%,transparent 42%),linear-gradient(#fff 40%,#002f6c 40% 60%,#fff 60%)'],
  DEN: ['DK', 'Denmark', 'linear-gradient(90deg,transparent 30%,#fff 30% 42%,transparent 42%),linear-gradient(transparent 43%,#fff 43% 57%,transparent 57%),#c8102e'],
  SWE: ['SE', 'Swedia', 'linear-gradient(90deg,transparent 30%,#fecc00 30% 42%,transparent 42%),linear-gradient(transparent 43%,#fecc00 43% 57%,transparent 57%),#006aa7'],
  NOR: ['NO', 'Norwegia', 'linear-gradient(90deg,transparent 30%,#00205b 30% 42%,transparent 42%),linear-gradient(transparent 43%,#00205b 43% 57%,transparent 57%),#ba0c2f'],
  POL: ['PL', 'Polandia', 'linear-gradient(#fff 50%,#dc143c 50%)'],
  HUN: ['HU', 'Hungaria', 'linear-gradient(#ce2939 33%,#fff 33% 66%,#477050 66%)'],
  IRL: ['IE', 'Irlandia', 'linear-gradient(90deg,#169b62 33%,#fff 33% 66%,#ff883e 66%)'],
  SMR: ['SM', 'San Marino', 'linear-gradient(#fff 50%,#5eb6e4 50%)'],
  AND: ['AD', 'Andorra', 'linear-gradient(90deg,#10069f 33%,#fedf00 33% 66%,#d50032 66%)'],
  TUR: ['TR', 'Turki', 'radial-gradient(circle at 42% 50%,#fff 20%,#e30a17 22%)'],
  USA: ['US', 'Amerika Serikat', 'linear-gradient(#3c3b6e 50%,transparent 50%) 0 0/45% 100% no-repeat,repeating-linear-gradient(#b22234 0 15.4%,#fff 15.4% 30.8%)'],
  CAN: ['CA', 'Kanada', 'linear-gradient(90deg,#d52b1e 25%,#fff 25% 75%,#d52b1e 75%)'],
  MEX: ['MX', 'Meksiko', 'linear-gradient(90deg,#006847 33%,#fff 33% 66%,#ce1126 66%)'],
  COL: ['CO', 'Kolombia', 'linear-gradient(#fcd116 50%,#003893 50% 75%,#ce1126 75%)'],
  BRA: ['BR', 'Brasil', 'radial-gradient(circle,#002776 22%,#fedf00 24% 44%,#009c3b 46%)'],
  ARG: ['AR', 'Argentina', 'linear-gradient(#74acdf 33%,#fff 33% 66%,#74acdf 66%)'],
  CHI: ['CL', 'Chili', 'linear-gradient(90deg,#0039a6 33%,transparent 33%) 0 0/100% 50% no-repeat,linear-gradient(#fff 50%,#d52b1e 50%)'],
  AUS: ['AU', 'Australia', 'linear-gradient(#c8102e,#c8102e) 0 0/40% 45% no-repeat,#012169'],
  NZL: ['NZ', 'Selandia Baru', 'linear-gradient(#c8102e,#c8102e) 0 0/40% 45% no-repeat,#012169'],
  RSA: ['ZA', 'Afrika Selatan', 'linear-gradient(#e03c31 33%,#007749 33% 66%,#001489 66%)'],
  THA: ['TH', 'Thailand', 'linear-gradient(#a51931 16%,#f4f5f8 16% 33%,#2d2a4a 33% 67%,#f4f5f8 67% 84%,#a51931 84%)'],
  MAL: ['MY', 'Malaysia', 'linear-gradient(#010066,#010066) 0 0/50% 57% no-repeat,repeating-linear-gradient(#cc0001 0 14.3%,#fff 14.3% 28.6%)'],
  SIN: ['SG', 'Singapura', 'linear-gradient(#ef3340 50%,#fff 50%)'],
  PHI: ['PH', 'Filipina', 'linear-gradient(#0038a8 50%,#ce1126 50%)'],
  VIE: ['VN', 'Vietnam', 'radial-gradient(circle,#ffff00 20%,#da251d 22%)'],
  CHN: ['CN', 'Tiongkok', 'radial-gradient(circle at 25% 30%,#ffde00 12%,#de2910 14%)'],
  IND: ['IN', 'India', 'linear-gradient(#ff9933 33%,#fff 33% 66%,#138808 66%)'],
  KOR: ['KR', 'Korea Selatan', 'radial-gradient(circle,#cd2e3a 22%,#fff 24%)'],
  QAT: ['QA', 'Qatar', 'linear-gradient(90deg,#fff 30%,#8a1538 30%)'],
};

// apakah perangkat bisa menggambar emoji bendera (bukan sekadar 2 huruf)?
const EMOJI_FLAGS = (() => {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 20;
    const x = c.getContext('2d'); x.textBaseline = 'top'; x.font = '16px sans-serif';
    x.fillText('\u{1F1EE}\u{1F1E9}', 0, 0);                      // 🇮🇩
    const d = x.getImageData(0, 0, 20, 20).data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && Math.abs(d[i] - d[i + 1]) > 60) return true;   // ada warna (merah)
    return false;
  } catch { return false; }
})();
function flagEmoji(iso) { return String.fromCodePoint(...[...iso].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)); }
// bendera kecil; kode tidak dikenal → kosong
function flagHtml(nat, cls = '') {
  const f = FLAGS[String(nat || '').toUpperCase()];
  if (!f) return '';
  return EMOJI_FLAGS ? `<span class="flag ${cls}" title="${f[1]}">${flagEmoji(f[0])}</span>`
    : `<span class="flag flag-css ${cls}" title="${f[1]}" style="background:${f[2]}"></span>`;
}
// bendera + kode negara
const natHtml = (nat) => `${flagHtml(nat)}${esc(nat || '')}`;

// ── Pemilih negara (mode karier) ──
function buildNatPicker() {
  const inp = document.getElementById('my-nat'), btnEl = document.getElementById('nat-btn'), pop = document.getElementById('nat-pop');
  if (!inp || !btnEl || !pop) return;
  const draw = () => { btnEl.innerHTML = `${flagHtml(inp.value, 'flag-lg')}<b>${esc(inp.value)}</b><span class="nat-caret">▾</span>`; };
  pop.innerHTML = Object.entries(FLAGS).map(([k, [, name]]) => `<button type="button" class="nat-opt" data-nat="${k}" title="${name}">${flagHtml(k, 'flag-lg')}<span>${k}</span><small>${name}</small></button>`).join('');
  btnEl.onclick = (e) => { e.stopPropagation(); pop.classList.toggle('hidden'); pop.querySelectorAll('.nat-opt').forEach(o => o.classList.toggle('active', o.dataset.nat === inp.value)); };
  pop.querySelectorAll('.nat-opt').forEach(o => o.onclick = (e) => { e.stopPropagation(); inp.value = o.dataset.nat; draw(); pop.classList.add('hidden'); inp.dispatchEvent(new Event('input', { bubbles: true })); });
  document.addEventListener('click', (e) => { if (!pop.contains(e.target)) pop.classList.add('hidden'); });
  draw();
}
document.addEventListener('DOMContentLoaded', buildNatPicker);
