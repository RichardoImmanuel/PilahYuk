/* ==========================================================================
   PilahYuk: Login (Firebase Auth) dan peringkat realtime (Firestore)
   ========================================================================== */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, collection, doc, getDoc, writeBatch,
  onSnapshot, query, orderBy, serverTimestamp, setDoc, limit,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (selector) => document.querySelector(selector);

const AUTH_ERRORS = {
  'auth/email-already-in-use': 'Email sudah terdaftar. Silakan masuk.',
  'auth/weak-password': 'Password minimal 8 karakter.',
  'auth/invalid-credential': 'Nama pengguna atau password salah.',
  'auth/user-not-found': 'Nama pengguna atau password salah.',
  'auth/wrong-password': 'Nama pengguna atau password salah.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
  'auth/network-request-failed': 'Koneksi internet bermasalah.',
};

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PUBLIC_HASHES = ['#login', '#daftar'];

// Alur: nama pengguna -> cari email di usernames/{username} -> masuk dengan email.
// Identifier di Firebase Authentication adalah email asli pengguna.

/* ---------- Inisialisasi ---------- */
if (firebaseConfig.apiKey.startsWith('ISI_')) {
  $('#login-msg').textContent = 'Firebase belum dikonfigurasi. Isi firebase-config.js terlebih dahulu.';
  throw new Error('firebase-config.js belum diisi');
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Instans Firebase kedua khusus pendaftaran. Akun baru dibuat di sini, sehingga
// sesi utama tidak ikut masuk otomatis dan aplikasi tetap di halaman login.
const registerApp = initializeApp(firebaseConfig, 'register');
const registerAuth = getAuth(registerApp);
const registerDb = getFirestore(registerApp);

let currentUser = null;

/* ==========================================================================
   Auth
   ========================================================================== */
function setMessage(el, text, ok = false) {
  el.textContent = text;
  el.className = 'msg ' + (text ? (ok ? 'ok' : 'err') : '');
}

async function handleLogin(e) {
  e.preventDefault();
  const msg = $('#login-msg');
  const username = $('#login-user').value.trim().toLowerCase();
  const password = $('#login-pass').value;
  const wrong = 'Nama pengguna atau password salah.';
  setMessage(msg, '');

  if (!username || !password) return setMessage(msg, 'Nama pengguna dan password wajib diisi.');
  if (!USERNAME_PATTERN.test(username)) return setMessage(msg, wrong);

  $('#login-submit').disabled = true;
  try {
    const entry = await getDoc(doc(db, 'usernames', username));
    if (!entry.exists()) return setMessage(msg, wrong);
    await signInWithEmailAndPassword(auth, entry.data().email, password);
    $('#login-form').reset();
  } catch (error) {
    setMessage(msg, AUTH_ERRORS[error.code] || 'Terjadi kesalahan: ' + error.code);
  } finally {
    $('#login-submit').disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const msg = $('#reg-msg');
  const username = $('#reg-user').value.trim().toLowerCase();
  const email = $('#reg-email').value.trim().toLowerCase();
  const password = $('#reg-pass').value;
  setMessage(msg, '');

  if (!USERNAME_PATTERN.test(username)) {
    return setMessage(msg, 'Nama pengguna 3 sampai 20 karakter: huruf, angka, dan garis bawah (_).');
  }
  if (!EMAIL_PATTERN.test(email)) return setMessage(msg, 'Format email tidak valid.');
  if (password.length < 8) return setMessage(msg, 'Password minimal 8 karakter.');

  $('#reg-submit').disabled = true;
  let cred = null;
  try {
    // Cek nama pengguna sebelum membuat akun
    if ((await getDoc(doc(db, 'usernames', username))).exists()) {
      return setMessage(msg, 'Nama pengguna sudah dipakai. Pilih yang lain.');
    }

    cred = await createUserWithEmailAndPassword(registerAuth, email, password);
    await updateProfile(cred.user, { displayName: username });

    // Simpan profil dan pemetaan nama pengguna dalam satu transaksi
    const batch = writeBatch(registerDb);
    batch.set(doc(registerDb, 'users', cred.user.uid), { username, email, createdAt: serverTimestamp() });
    batch.set(doc(registerDb, 'usernames', username), { uid: cred.user.uid, email });
    await batch.commit();

    // Akun sudah tersimpan. Tutup sesi pendaftaran, lalu arahkan ke halaman masuk.
    await signOut(registerAuth);
    $('#register-form').reset();
    setMessage($('#login-msg'), 'Akun berhasil dibuat. Silakan masuk dengan nama pengguna dan password.', true);
    location.hash = '#login';
  } catch (error) {
    console.error(error); // lihat detail error di Console browser (F12)
    // Jika akun sudah terbuat tetapi penyimpanan gagal, batalkan akunnya
    if (cred) await cred.user.delete().catch(() => {});
    const message = error.code === 'permission-denied'
      ? 'Akses ditolak Firestore. Pastikan aturan Firestore sudah dipasang dan di-Publish.'
      : AUTH_ERRORS[error.code] || 'Terjadi kesalahan: ' + error.code;
    setMessage(msg, message);
  } finally {
    $('#reg-submit').disabled = false;
  }
}

$('#login-form').onsubmit = handleLogin;
$('#register-form').onsubmit = handleRegister;
$('#logout').onclick = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  document.body.classList.toggle('auth', !!user);

  if (user) {
    $('#who').textContent = user.displayName || 'Pengguna';
    subscribeLeaderboard();
    if (!location.hash || PUBLIC_HASHES.includes(location.hash)) location.hash = '#beranda';
  } else {
    stopLeaderboard();
    if (!PUBLIC_HASHES.includes(location.hash)) location.hash = '#login';
  }
});

// Halaman selain login dan daftar hanya bisa dibuka setelah masuk
addEventListener('hashchange', () => {
  if (!currentUser && !PUBLIC_HASHES.includes(location.hash)) location.hash = '#login';
});


/* ==========================================================================
   Peringkat realtime (koleksi scores: {name, points, updatedAt}, doc id = uid)
   ========================================================================== */
let unsubscribeScores = null;
let scoreQueue = Promise.resolve(); // tulis skor berurutan supaya nilai akhir benar
let lastPushedPoints = -1;

// Kirim skor pemain sendiri setiap poin berubah (dipanggil dari js/app.js)
function pushScore() {
  if (!currentUser || !window.PilahYuk) return;
  scoreQueue = scoreQueue.then(async () => {
    if (!currentUser || !window.PilahYuk) return;
    const points = window.PilahYuk.getPoints();
    if (points === lastPushedPoints) return;
    try {
      await setDoc(doc(db, 'scores', currentUser.uid), {
        name: currentUser.displayName || 'Pengguna',
        points,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      lastPushedPoints = points;
    } catch (error) {
      console.error(error); // lihat detail error di Console browser (F12)
      window.PilahYuk.setLeaderboard({
        status: 'error',
        message: 'Skor belum tersimpan. Periksa aturan Firestore untuk koleksi scores.',
      });
    }
  });
}

// Baca peringkat semua pemain secara realtime
function subscribeLeaderboard() {
  stopLeaderboard();
  lastPushedPoints = -1;
  window.PilahYuk.setLeaderboard({ status: 'loading', rows: [], message: '' });

  const q = query(collection(db, 'scores'), orderBy('points', 'desc'), limit(20));
  unsubscribeScores = onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        return { uid: d.id, name: data.name || 'Pengguna', points: Number(data.points) || 0 };
      });
      window.PilahYuk.setLeaderboard({
        status: rows.length ? 'ok' : 'empty',
        rows,
        myUid: currentUser ? currentUser.uid : null,
        message: '',
      });
    },
    (error) => {
      console.error(error);
      window.PilahYuk.setLeaderboard({
        status: 'error',
        message: 'Peringkat tidak dapat dimuat: ' + error.code + '.',
      });
    },
  );

  pushScore();
}

function stopLeaderboard() {
  if (unsubscribeScores) unsubscribeScores();
  unsubscribeScores = null;
  lastPushedPoints = -1;
  window.PilahYuk.setLeaderboard({ status: 'guest', rows: [], myUid: null, message: '' });
}

// Skor dikirim ke peringkat realtime setiap poin berubah
if (window.PilahYuk) window.PilahYuk.onPointsChange(pushScore);