# PilahYuk + Firebase

## Isi folder
- `index.html`: kerangka halaman (header, nav, halaman Masuk/Daftar, footer)
- `html/`: potongan HTML per section, dimuat lewat fetch saat halaman dibuka
  - `html/beranda.html`, `html/belajar.html`, `html/main.html`, `html/progres.html`
- `css/`: gaya per section
  - `css/base.css` (dasar), `css/beranda.css`, `css/belajar.css`, `css/main.css`, `css/progres.css`, `css/auth.css`
- `js/`: logika per section
  - `js/app.js` (inti: helper, poin, router, tema, pemuat section)
  - `js/data.js` (data kategori, kamus item, lencana, level)
  - `js/beranda.js`, `js/belajar.js`, `js/main.js`, `js/progres.js`
  - `js/firebase-app.js`: login (Firebase Auth) dan peringkat realtime (Firestore)
  - `js/firebase-config.js`: ISI dengan konfigurasi proyek Firebase kamu
- `Img/`: foto sampah per kategori yang dipakai di kamus dan arena pilah

## Cara menjalankan
1. Isi `js/firebase-config.js`.
   Login memakai nama pengguna + password. Daftar memakai nama pengguna + email + password.
2. Aktifkan Authentication (Email/Password) dan Firestore Database di Firebase Console.
3. Pasang aturan Firestore:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Profil: hanya pemilik akun, dibuat sekali, tidak bisa diubah
    match /users/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['username', 'email', 'createdAt'])
        && request.resource.data.username is string
        && request.resource.data.username.matches('^[a-z0-9_]{3,20}$')
        && request.resource.data.email is string
        && request.resource.data.email.size() <= 254;
      allow update, delete: if false;
    }

    // Peringkat realtime: semua pemain masuk, skor hanya boleh ditulis
    // sendiri oleh pemilik akun (doc id = uid)
    match /scores/{uid} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0
        && request.resource.data.name.size() <= 40
        && request.resource.data.points is number
        && request.resource.data.points >= 0
        && request.resource.data.points <= 1000000;
      allow delete: if false;
    }
  }
}
```

4. Buka folder ini di VS Code, lalu klik kanan `index.html` → Open with Live Server.
   (Jangan klik dua kali: section di `html/*.html` dimuat lewat fetch dan ES module
   tidak jalan lewat file://. Kalau section gagal dimuat, halaman menampilkan pesan
   pengingat untuk membuka lewat Live Server.)

## Catatan
- Section dipisah per berkas: ubah markup di `html/<section>.html`, gaya di
  `css/<section>.css`, logika di `js/<section>.js`. `js/app.js` memuat ketiganya
  lalu menjalankan fungsi `init` yang didaftarkan lewat `window.PY_INIT`.
- Poin disimpan di localStorage (`py-points`) dan dikirim ke koleksi `scores`
  setiap berubah.
