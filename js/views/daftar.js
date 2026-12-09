import { go } from "../router.js";
import { setSession } from "../store.js";
import { listen, dbOnce, dbSet, dbTx, dbRemove, newKey, TS } from "../fb.js";
import { $, esc, header } from "../ui.js";
import { hashPin } from "../util.js";
import { KEYS, KRITERIA, MAXJURI, MAXJURI_TOTAL } from "../config.js";

export function renderDaftar(app) {
  const slotCount = {};
  let pick = null, siap = false;
  app.innerHTML = `${header("Daftar juri baru")}
  <div class="wrap">
    <div class="card">
      <h2>Daftar juri</h2>
      <p class="hint" style="margin:2px 0 0">Isi nama, pilih satu kriteria, lalu buat PIN.</p>
      <label for="dn">Nama lengkap</label><input type="text" id="dn" autocomplete="off">
      <label id="dkl">Kriteria yang kamu nilai</label>
      <div class="krit" id="dk" role="radiogroup" aria-labelledby="dkl"></div>
      <p class="hint">Tiap kriteria maksimal ${MAXJURI} juri. Kriteria yang sudah penuh tidak bisa dipilih. Pilihan ini hanya bisa diubah admin, jadi pastikan sesuai tugasmu.</p>
      <label for="dp">Buat PIN 4 angka</label><input type="text" id="dp" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">
      <label class="chk" for="dps"><input type="checkbox" id="dps" checked> Tampilkan PIN</label>
      <p class="hint" style="margin:2px 0 0">Catat PIN ini. Lupa PIN? Minta admin untuk menggantinya.</p>
      <p class="err" id="de" role="alert" hidden></p>
      <div style="height:14px"></div>
      <button class="btn" id="dgo">Daftar dan mulai menilai</button>
      <div style="height:8px"></div>
      <button class="btn ghost" id="dbk">Kembali</button>
    </div></div>`;
  $("#dbk").onclick = () => go("masuk");
  $("#dps").onchange = e => { $("#dp").type = e.target.checked ? "text" : "password"; };

  /* tombol menyebut pilihan kriteria supaya juri sadar apa yang akan didaftarkan */
  const updBtn = () => {
    const b = $("#dgo"); if (!b) return;
    b.textContent = pick ? "Daftar sebagai juri " + KRITERIA[pick].nama : "Daftar dan mulai menilai";
  };

  const paint = () => {
    $("#dk").innerHTML = KEYS.map(k => {
      const n = slotCount[k] || 0, full = siap && n >= MAXJURI, K = KRITERIA[k];
      return `<label class="${full ? "full" : ""}"><input type="radio" name="kr" value="${k}" ${full ? "disabled" : ""} ${pick === k ? "checked" : ""}>
        <i class="sw" style="background:${K.warna.main}"></i>
        <span class="kt"><b>${esc(K.nama)}</b><small>${esc(K.desk)}</small></span>
        <span class="cnt">${!siap ? "Memuat…" : full ? "Penuh" : n + " / " + MAXJURI}</span></label>`;
    }).join("");
    document.querySelectorAll("input[name=kr]").forEach(r => (r.onchange = () => { pick = r.value; updBtn(); }));
    updBtn();
  };
  listen("slot", v => { v = v || {}; KEYS.forEach(k => (slotCount[k] = Object.keys(v[k] || {}).length)); siap = true; paint(); });
  paint();

  $("#dgo").onclick = async () => {
    const nama = $("#dn").value.trim().replace(/\s+/g, " "), pin = $("#dp").value.trim(), e = $("#de");
    e.hidden = true;
    const fail = t => { e.textContent = t; e.hidden = false; $("#dgo").disabled = false; };
    if (nama.length < 3) return fail("Isi nama lengkap.");
    if (!pick) return fail("Pilih satu kriteria.");
    if (!/^\d{4}$/.test(pin)) return fail("PIN harus 4 angka.");
    $("#dgo").disabled = true;
    try {
      const all = (await dbOnce("juri")) || {};
      if (Object.values(all).some(j => j.nama.toLowerCase() === nama.toLowerCase())) return fail("Nama ini sudah terdaftar. Gunakan Masuk.");
      if (Object.keys(all).length >= MAXJURI_TOTAL) return fail(`Jumlah juri sudah penuh (${MAXJURI_TOTAL}).`);
      const id = newKey("juri");
      // transaksi: klaim slot secara atomik agar tidak melebihi batas saat daftar bersamaan
      const tx = await dbTx("slot/" + pick, cur => {
        cur = cur || {};
        if (Object.keys(cur).length >= MAXJURI) return; // batalkan
        cur[id] = true; return cur;
      });
      if (!tx.committed) return fail(`Kriteria ini sudah penuh (${MAXJURI} juri). Pilih yang lain.`);
      try {
        await dbSet("juri/" + id, { nama, kriteria: pick, pin: hashPin(pin), dibuat: TS });
      } catch (err) {
        /* data juri gagal tersimpan: lepaskan slot yang sudah diklaim agar tidak terkunci sia-sia */
        try { await dbRemove(`slot/${pick}/${id}`); } catch (e2) { /* biarkan, error asli ditampilkan */ }
        throw err;
      }
      try { localStorage.setItem("juri_terakhir", id); } catch (e) {}
      setSession({ id, nama, k: pick });
      go("juri");
    } catch (x) {
      fail("Gagal mendaftar. Periksa koneksi dan Rules Firebase (buka ?debug=1 untuk detail).");
    }
  };
}
