/* PilahYuk - section Main: arena pilah (drag & drop / ketuk) */

    // Mode game: [label, jumlah item, batas waktu per item (detik, 0 = tanpa batas)]
    const MODES = {
      klasik: ['Drag & Drop Klasik', 8, 0],
      speed: ['Speed Sort', 8, 7],
      harian: ['Misi Harian', 5, 0],
    };
    let game;       // { mode, list, index, correct, locked }
    let timer;      // id setInterval untuk mode Speed Sort
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function renderModes() {
      const buttons = Object.entries(MODES).map(([key, mode]) =>
        `<button class="chip2 ${game && game.mode === key ? 'on' : ''}" data-m="${key}">${mode[0]}</button>`).join('');
      const comingSoon =
        '<span class="chip2 off">Tebak Kasus (segera)</span>' +
        '<span class="chip2 off">Cerita Kota Bersih (segera)</span>';
      $('#modes').innerHTML = buttons + comingSoon;
    }

    function startGame(mode) {
      clearInterval(timer);
      game = { mode, list: shuffle(ITEMS).slice(0, MODES[mode][1]), index: 0, correct: 0, locked: false };
      renderModes();
      showItem();
    }

    function showItem() {
      clearInterval(timer);
      if (game.index >= game.list.length) return showResult();

      const item = game.list[game.index];
      const total = game.list.length;
      const timeLimit = MODES[game.mode][2] * 1000;

      const bins = Object.entries(CATEGORIES).map(([key, c]) => `
        <button class="bin k-${key}" data-k="${key}">
          <b>${c.n}</b><small>${c.w}</small>
        </button>`).join('');

      $('#game').innerHTML = `
        <div class="gh">
          <span>Item ${game.index + 1} dari ${total}</span>
          <span>Benar: <b>${game.correct}</b></span>
        </div>
        <div class="pb"><i style="width:${game.index / total * 100}%"></i></div>
        ${timeLimit ? '<div class="tb" role="progressbar" aria-label="Sisa waktu" aria-valuemin="0" aria-valuemax="100"><i id="tbi"></i></div>' : ''}
        <div class="stage">
          <div class="item" id="it" draggable="true">
            <img src="${item[IMG]}" alt="" width="210" height="210">
            <b>${item[NAME]}</b>
            <small>Seret ke tempat sampah yang benar</small>
          </div>
        </div>
        <div class="bins">${bins}</div>
        <div id="fb"></div>`;

      // Drag & drop
      const card = $('#it');
      card.ondragstart = (e) => { e.dataTransfer.setData('text', 'x'); card.classList.add('drag'); };
      card.ondragend = () => card.classList.remove('drag');

      $$('.bin').forEach((bin) => {
        bin.onclick = () => answer(bin.dataset.k);
        bin.ondragover = (e) => { e.preventDefault(); bin.classList.add('over'); };
        bin.ondragleave = () => bin.classList.remove('over');
        bin.ondrop = (e) => { e.preventDefault(); answer(bin.dataset.k); };
      });

      // Timer (Speed Sort)
      if (timeLimit) {
        const startedAt = Date.now();
        timer = setInterval(() => {
          const remaining = Math.max(0, 1 - (Date.now() - startedAt) / timeLimit);
          $('#tbi').style.width = remaining * 100 + '%';
          $('#tbi').parentElement.setAttribute('aria-valuenow', Math.round(remaining * 100));
          if (remaining <= 0) answer(null);
        }, 100);
      }
    }

    function answer(chosen) {
      if (game.locked) return;
      game.locked = true;
      clearInterval(timer);

      const item = game.list[game.index];
      const isCorrect = chosen === item[CAT];
      const isLast = game.index === game.list.length - 1;
      const cat = CATEGORIES[item[CAT]];

      if (isCorrect) {
        game.correct++;
        addPoints(10);
      }

      if (game.mode === 'harian') {
        dailyDone = Math.max(dailyDone, game.index + 1);
        renderDaily();
      }

      $$('.bin').forEach((bin) => {
        bin.classList.remove('over');
        bin.classList.toggle('right', bin.dataset.k === item[CAT]);
      });

      const verdict = isCorrect ? 'Benar!' : chosen ? 'Belum tepat.' : 'Waktu habis.';
      $('#fb').innerHTML = `
        <div class="fb ${isCorrect ? 'good' : 'bad'}">
          <b>${verdict}</b> ${item[NAME]} masuk <b>${cat.n}</b> (tempat sampah ${cat.w.toLowerCase()}).
          <p>${item[WHY]}</p>
          <p class="tp">Cara membuang: ${item[HOWTO]}</p>
          <button class="btn pri" id="nx" style="margin-top:8px">${isLast ? 'Lihat hasil' : 'Lanjut'}</button>
        </div>`;

      $('#nx').onclick = () => { game.index++; game.locked = false; showItem(); };
      $('#nx').focus({ preventScroll: true });
      $('#fb').scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    function showResult() {
      const total = game.list.length;
      const accuracy = Math.round(game.correct / total * 100);
      const passed = accuracy >= 80;
      if (passed) BADGES[PEMILAH_HANDAL].on = true;

      $('#game').innerHTML = `
        <div class="end">
          <h2 style="margin-top:0">Akurasi ${accuracy}%</h2>
          <p>${game.correct} dari ${total} item benar dan kamu mendapat ${game.correct * 10} poin.${passed ? ' Lencana baru: Pemilah Handal.' : ''}</p>
          <p class="tp">${passed
            ? 'Target pengetahuan di atas 80% tercapai. Saatnya praktik nyata di rumah.'
            : 'Hampir! Baca lagi kasus abu-abu di halaman Belajar, lalu coba lagi.'}</p>
          <div class="row" style="justify-content:center">
            <button class="btn pri" id="again">Main lagi</button>
            <a class="btn" href="#progres">Lihat progres</a>
          </div>
        </div>`;

      $('#again').onclick = () => startGame(game.mode);
    }

function initMain() {
  $('#modes').onclick = (e) => {
    const btn = e.target.closest('[data-m]');
    if (btn) startGame(btn.dataset.m);
  };

  startGame('klasik');
}

window.PY_INIT.main = { init: initMain };
