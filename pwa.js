// ─────────────────────────────────────────────────────────────
//  PWA: tombol DOWNLOAD (install ke layar utama) + layar penuh
// ─────────────────────────────────────────────────────────────
(() => {
  const ua = navigator.userAgent || '';
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const isInstalled = () =>
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone === true;
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

  let deferredPrompt = null;

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  async function lockLandscape() {
    try { await screen.orientation?.lock?.('landscape'); } catch { /* tidak semua browser mengizinkan */ }
  }

  async function enterFullscreen() {
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      await lockLandscape();
    } catch { /* ditolak browser */ }
  }
  async function exitFullscreen() {
    try {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch { }
  }
  const toggleFullscreen = () => (fsElement() ? exitFullscreen() : enterFullscreen());

  function showGuide() {
    const ov = document.getElementById('install-guide');
    const body = document.getElementById('install-guide-body');
    let steps;
    if (isIOS) {
      steps = `
        <li>Buka halaman ini di <b>Safari</b>.</li>
        <li>Ketuk tombol <b>Bagikan</b> <span class="ig-key">⬆︎</span> di bawah layar.</li>
        <li>Pilih <b>Tambahkan ke Layar Utama</b> <span class="ig-key">＋</span>, lalu <b>Tambah</b>.</li>
        <li>Buka game dari ikon <b>Road to MotoGP</b> di layar utama — tampil layar penuh tanpa bilah browser.</li>`;
    } else if (location.protocol === 'file:') {
      steps = `
        <li>Game ini dibuka sebagai file lokal, jadi browser belum bisa meng-install-nya.</li>
        <li>Buka game dari alamat web (https://…), misalnya lewat GitHub Pages, lalu tekan <b>DOWNLOAD GAME</b> lagi.</li>
        <li>Sementara itu, gunakan tombol <b>Layar penuh</b> di bawah.</li>`;
    } else {
      steps = `
        <li>Ketuk menu browser <span class="ig-key">⋮</span> di pojok kanan atas.</li>
        <li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke Layar Utama</b>.</li>
        <li>Buka game dari ikon <b>Road to MotoGP</b> — otomatis layar penuh &amp; landscape, dan bisa dimainkan offline.</li>`;
    }
    body.innerHTML = `<ol class="ig-steps">${steps}</ol>`;
    document.getElementById('ig-fullscreen').classList.toggle('hidden', !fsSupported());
    ov.classList.remove('hidden');
  }
  const hideGuide = () => document.getElementById('install-guide').classList.add('hidden');

  function refreshUI() {
    const installed = isInstalled();
    const installBtn = document.getElementById('btn-install');
    const fsBtn = document.getElementById('btn-fullscreen');
    if (installBtn) installBtn.classList.toggle('hidden', installed);
    if (fsBtn) {
      // Di aplikasi ter-install (mode fullscreen) tombol ini tidak diperlukan.
      fsBtn.classList.toggle('hidden', !fsSupported() || window.matchMedia('(display-mode: fullscreen)').matches);
      fsBtn.classList.toggle('is-on', !!fsElement());
      fsBtn.title = fsElement() ? 'Keluar layar penuh' : 'Layar penuh';
    }
    document.documentElement.classList.toggle('is-installed', installed);
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    refreshUI();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideGuide();
    refreshUI();
  });
  document.addEventListener('fullscreenchange', refreshUI);
  document.addEventListener('webkitfullscreenchange', refreshUI);

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-install').addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice.catch(() => ({}));
        deferredPrompt = null;
        if (outcome !== 'accepted' && isAndroid) showGuide();
        refreshUI();
      } else {
        showGuide();
      }
    });
    document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);
    document.getElementById('ig-close').addEventListener('click', hideGuide);
    document.getElementById('ig-fullscreen').addEventListener('click', () => { hideGuide(); enterFullscreen(); });
    document.getElementById('install-guide').addEventListener('click', (e) => { if (e.target.id === 'install-guide') hideGuide(); });
    if (isInstalled()) lockLandscape();
    refreshUI();
  });
})();
