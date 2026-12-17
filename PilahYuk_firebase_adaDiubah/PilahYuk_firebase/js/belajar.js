/* PilahYuk - section Belajar: kamus sampah dan kasus abu-abu */

    // Kasus abu-abu: [label, kata kunci pencarian]
    const GRAY_CASES = [
      ['Tisu toilet', 'tisu'],
      ['Popok (pempes)', 'popok'],
      ['Sedotan bekas', 'sedotan'],
      ['Piring kertas', 'piring'],
      ['Masker bekas', 'masker'],
    ];
    function renderDictionary() {
      const query = $('#q').value.trim().toLowerCase();
      const results = ITEMS.filter((item) => item[NAME].toLowerCase().includes(query));

      $('#res').innerHTML = results.length
        ? results.map((item) => {
            const cat = CATEGORIES[item[CAT]];
            return `
            <div class="rw k-${item[CAT]}">
              <div class="rwh">
                <img class="thumb" src="${item[IMG]}" alt="" width="72" height="72" loading="lazy">
                <h2>${item[NAME]}</h2>
              </div>
              <p><span class="chip">${cat.n}</span> tempat sampah ${cat.w.toLowerCase()}</p>
              <p><b>Cara membuang:</b> ${item[HOWTO]}</p>
              <p><b>Alasan:</b> ${item[WHY]}</p>
            </div>`;
          }).join('')
        : '<div class="card">Belum ada di kamus. Coba kata lain, misalnya “plastik”.</div>';
    }

    function renderGrayCases() {
      $('#gray').innerHTML = '<b>Kasus abu-abu:</b>' + GRAY_CASES.map(([label, keyword]) =>
        `<button class="chip2" data-q="${keyword}">${label}</button>`).join('');
    }

function initBelajar() {
  $('#q').oninput = renderDictionary;

  $('#gray').onclick = (e) => {
    const btn = e.target.closest('[data-q]');
    if (!btn) return;
    $('#q').value = btn.dataset.q;
    renderDictionary();
  };

  renderGrayCases();
  renderDictionary();
}

window.PY_INIT.belajar = { init: initBelajar };
