/* PilahYuk - inti aplikasi: helper, poin, router, tema, pemuat section.
   Section (beranda/belajar/main/progres) ada di html/*.html dan diinisialisasi
   dari js/*.js lewat window.PY_INIT. */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Kumpulan init section; diisi oleh js/beranda.js, js/belajar.js, dst.
window.PY_INIT = window.PY_INIT || {};

const VIEWS = ['beranda', 'belajar', 'main', 'progres', 'login', 'daftar'];
const SECTIONS = ['beranda', 'belajar', 'main', 'progres'];

/* ==========================================================================
   Poin
   ========================================================================== */
// Poin disimpan di localStorage supaya skor bertahan saat halaman dimuat
// ulang; nilai inilah yang dikirim ke peringkat realtime (koleksi scores).
function loadPoints() {
  try {
    const saved = parseInt(localStorage.getItem('py-points'), 10);
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch (err) {
    return 0;
  }
}

let points = loadPoints();
const pointsListeners = [];

function addPoints(delta) {
  points = Math.max(0, points + delta);
  try { localStorage.setItem('py-points', String(points)); } catch (err) { /* mode privat: poin berlaku selama sesi */ }
  $('#pts').textContent = points;

  const progresView = $('#v-progres');
  if (progresView && !progresView.hidden && typeof renderProfile === 'function') renderProfile();

  pointsListeners.forEach((cb) => { try { cb(points); } catch (err) { console.error(err); } });
}

/* ==========================================================================
   Router (hash sederhana)
   ========================================================================== */
function route() {
  let view = location.hash.slice(1);
  if (!VIEWS.includes(view)) view = 'beranda';

  $$('.view').forEach((el) => { el.hidden = el.id !== 'v-' + view; });
  $$('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === view));
  if (view === 'progres' && typeof renderProfile === 'function') renderProfile();
  scrollTo(0, 0);
}

addEventListener('hashchange', route);

/* ==========================================================================
   Tema terang/gelap (R-21): pilihan pengguna, disimpan, kedua mode berfungsi
   ========================================================================== */
const themeBtn = $('#theme');
const systemDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
const isDarkNow = () => document.documentElement.dataset.theme === 'dark'
  || (!document.documentElement.dataset.theme && systemDark());

function paintTheme() {
  const dark = isDarkNow();
  // Label teks, bukan emoji: tujuan aksinya jelas dan terbaca pembaca layar
  themeBtn.textContent = dark ? 'Terang' : 'Gelap';
  themeBtn.title = dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
  themeBtn.setAttribute('aria-label', themeBtn.title);
}

themeBtn.onclick = () => {
  const next = isDarkNow() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('py-theme', next); } catch (err) { /* mode privat: tema berlaku selama sesi ini */ }
  paintTheme();
};

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (!document.documentElement.dataset.theme) paintTheme();
});

/* ==========================================================================
   Jembatan ke firebase-app.js: sumber poin untuk skor dan penerima
   peringkat realtime. Modul Firebase dieksekusi setelah skrip ini.
   ========================================================================== */
window.PilahYuk = {
  getPoints: () => points,
  onPointsChange: (cb) => pointsListeners.push(cb),
  setLeaderboard: (patch) => {
    if (typeof setLeaderboard === 'function') setLeaderboard(patch);
  },
};

/* ==========================================================================
   Pemuat section: ambil html/*.html, sisipkan, lalu jalankan init-nya.
   Halaman harus dibuka lewat Live Server (fetch tidak jalan lewat file://).
   ========================================================================== */
async function boot() {
  try {
    const parts = await Promise.all(SECTIONS.map(async (name) => {
      const res = await fetch('html/' + name + '.html');
      if (!res.ok) throw new Error('HTTP ' + res.status + ' untuk html/' + name + '.html');
      return res.text();
    }));

    const bootMsg = $('#boot');
    if (bootMsg) bootMsg.remove();

    $('#views').insertAdjacentHTML('beforeend', parts.join('\n'));

    SECTIONS.forEach((name) => {
      const section = window.PY_INIT[name];
      if (section && section.init) section.init();
      else console.error('Init section tidak ditemukan: ' + name);
    });

    route();
  } catch (err) {
    console.error(err);
    const bootMsg = $('#boot');
    if (bootMsg) {
      bootMsg.textContent = 'Halaman gagal dimuat. Buka lewat Live Server '
        + '(klik kanan index.html → Open with Live Server), lalu muat ulang halaman.';
    }
  }
}

/* ==========================================================================
   Init
   ========================================================================== */
$('#pts').textContent = points;
paintTheme();
boot();