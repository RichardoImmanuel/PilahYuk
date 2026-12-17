/* PilahYuk - section Beranda: kategori utama dan lama waktu terurai */

    // Lama terurai: [nama, keterangan, panjang bar (%)]
    const DECOMPOSITION = [
      ['Kulit pisang', 'beberapa minggu', 4],
      ['Kertas', 'beberapa bulan', 12],
      ['Kaleng', 'puluhan sampai ratusan tahun', 55],
      ['Botol plastik', 'ratusan tahun', 100],
    ];
    function renderCategories() {
      $('#cats').innerHTML = Object.entries(CATEGORIES).map(([key, c]) => `
        <div class="pan k-${key}">
          <img class="thumb" src="${c.i}" alt="" width="72" height="72" loading="lazy">
          <h3>${c.n}</h3>
          <p>${c.x}</p>
          <b>Tempat sampah ${c.w.toLowerCase()}</b>
        </div>`).join('');
    }

    function renderDecomposition() {
      $('#imp').innerHTML = DECOMPOSITION.map(([name, note, width]) => `
        <div class="ib">
          <b>${name}</b> <small>${note}</small>
          <div class="bar"><i style="width:${width}%"></i></div>
        </div>`).join('');
    }

function initBeranda() {
  renderCategories();
  renderDecomposition();
}

window.PY_INIT.beranda = { init: initBeranda };
