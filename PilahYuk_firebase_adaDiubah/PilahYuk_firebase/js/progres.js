/* PilahYuk - section Progres: profil, lencana, peringkat, misi, tantangan */

    let dailyDone = 0; // item yang sudah dijawab di mode Misi Harian (sesi ini)
    const challengeDays = [0, 0, 0, 0, 0, 0, 0]; // 1 = hari selesai

    // State peringkat realtime: datang dari firebase-app.js lewat
    // window.PilahYuk.setLeaderboard. Di sini hanya render dan status jujur
    // (memuat / kosong / gagal), bukan angka karangan (R-17, R-38).
    let leaderboard = { status: 'loading', rows: [], myUid: null, message: '' };
    function renderDaily() {
      const total = MODES.harian[1];
      const done = Math.min(dailyDone, total);
      $('#dd').textContent = done;
      $('#ddb').style.width = (done / total * 100) + '%';
    }
    function renderLeaderboard() {
      const list = $('#lbl');
      if (!list) return;
      if (leaderboard.status === 'loading') {
        list.innerHTML = '<li class="card">Memuat peringkat realtime...</li>';
      } else if (leaderboard.status === 'error') {
        list.innerHTML = `<li class="card">${escapeHtml(leaderboard.message)}</li>`;
      } else if (leaderboard.status === 'guest') {
        list.innerHTML = '<li class="card">Masuk untuk melihat peringkat realtime.</li>';
      } else if (!leaderboard.rows.length) {
        list.innerHTML = '<li class="card">Belum ada skor. Main satu ronde untuk masuk peringkat.</li>';
      } else {
        list.innerHTML = leaderboard.rows.map((row, i) => `
        <li class="${row.uid === leaderboard.myUid ? 'me' : ''}">
          <span>${i + 1}</span><b>${escapeHtml(row.name)}</b><em>${row.points}</em>
        </li>`).join('');
      }
    }

    function setLeaderboard(patch) {
      leaderboard = { ...leaderboard, ...patch };
      renderLeaderboard();
    }
    function renderProfile() {
      const level = Math.min(Math.floor(points / POINTS_PER_LEVEL), LEVELS.length - 1);
      const intoLevel = points % POINTS_PER_LEVEL;

      // Avatar inisial dari nama pengguna, bukan foto yang dikarang (R-23)
      const clean = ($('#who').textContent || '').replace(/[^\p{L}\p{N}]+/gu, '');
      const initial = (clean.charAt(0) || 'P').toUpperCase();

      $('#prof').innerHTML = `
        <div class="av" aria-hidden="true">${initial}</div>
        <div style="flex:1">
          <h2>Kamu, level ${level + 1}</h2>
          <p>${LEVELS[level]}</p>
          <div class="pb"><i style="width:${intoLevel / POINTS_PER_LEVEL * 100}%"></i></div>
          <small>${POINTS_PER_LEVEL - intoLevel} poin lagi ke level berikutnya</small>
        </div>`;

      $('#bdg').innerHTML = BADGES.map((b) => `
        <div class="bd ${b.on ? '' : 'lock'}">
          <small>${b.n}</small>${b.on ? '' : '<small class="bd-lock">Terkunci</small>'}
        </div>`).join('');

      renderLeaderboard();
    }

    function renderChallengeDays() {
      $('#days').innerHTML = challengeDays.map((done, i) =>
        `<button class="${done ? 'on' : ''}" data-i="${i}" aria-pressed="${!!done}">H${i + 1}</button>`).join('');
      const total = challengeDays.filter(Boolean).length;
      $('#dn').textContent = total;
    }

function initProgres() {
  $('#days').onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const i = +btn.dataset.i;
    challengeDays[i] ^= 1;
    addPoints(challengeDays[i] ? 10 : -10);
    renderChallengeDays();
  };

  $('#ph').onchange = (e) => {
    if (e.target.files[0]) {
      // TODO: simpan foto ke Firebase Storage; penyimpanan foto belum tersedia,
      // jadi status yang ditampilkan harus jujur tentang apa yang terjadi
      $('#phs').textContent = 'Foto dipilih (+20 poin). Penyimpanan foto belum tersedia.';
      addPoints(20);
    }
  };

  $('#dm').onclick = () => startGame('harian');

  renderChallengeDays();
  renderDaily();
  renderProfile();
  renderLeaderboard();
}

window.PY_INIT.progres = { init: initProgres, onShow: renderProfile };
