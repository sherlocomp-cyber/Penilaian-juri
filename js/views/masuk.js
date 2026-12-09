import { go } from "../router.js";
import { S, setSession } from "../store.js";
import { listen, dbOnce } from "../fb.js";
import { $, esc, header } from "../ui.js";
import { hashPin } from "../util.js";
import { ADMIN_CODE, VERSION } from "../config.js";
import { log } from "../debug.js";

/* Salinan daftar nama disimpan di perangkat: dropdown langsung terisi walau internet lambat. */
const KUNCI_DAFTAR = "juri_daftar";
function bacaCache() {
  try { const v = JSON.parse(localStorage.getItem(KUNCI_DAFTAR) || "{}"); return v && typeof v === "object" ? v : {}; }
  catch (e) { return {}; }
}
function simpanCache(d) { try { localStorage.setItem(KUNCI_DAFTAR, JSON.stringify(d)); } catch (e) {} }

export function renderMasuk(app) {
  let daftar = bacaCache();
  let tersambung = false;
  /* perangkat yang belum pernah dipakai masuk: tawarkan Daftar lebih dulu, form Masuk muncul bila diminta */
  let baru = true;
  try { baru = !localStorage.getItem("juri_terakhir"); } catch (e) {}
  app.innerHTML = `${header("Untuk juri dan admin")}
  <div class="wrap">
    <div class="card" id="bs" ${baru ? "" : "hidden"}>
      <h2>Selamat datang, juri</h2>
      <p class="hint" style="margin:2px 0 14px">Daftar sekali dengan nama, kriteria, dan PIN. Setelah itu kamu langsung bisa menilai.</p>
      <button class="btn" id="mdf2">Daftar sebagai juri baru</button>
      <div style="height:8px"></div>
      <button class="btn ghost" id="mlg">Saya sudah terdaftar. Masuk</button>
    </div>
    <div id="lg" ${baru ? "hidden" : ""}>
    <div class="card">
      <h2>Masuk sebagai juri</h2>
      <label for="mn">Pilih nama juri</label>
      <select id="mn"><option value="">Memuat daftar juri…</option></select>
      <p class="hint" id="mh" hidden></p>
      <label for="mp">PIN 4 angka</label><input type="password" id="mp" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off">
      <label class="chk" for="mps"><input type="checkbox" id="mps"> Tampilkan PIN</label>
      <p class="hint" style="margin:2px 0 0">Lupa PIN? Minta admin untuk menggantinya.</p>
      <p class="err" id="me" hidden></p>
      <div style="height:14px"></div>
      <button class="btn" id="mgo">Masuk</button>
      <div style="height:8px"></div>
      <button class="btn ghost" id="mdf">Belum terdaftar? Daftar juri</button>
    </div>
    </div>
    <div style="text-align:center"><button class="link" id="madm">Masuk admin</button><div class="hint">v${VERSION}</div></div>
  </div>`;

  $("#mdf").onclick = () => go("daftar");
  $("#mdf2").onclick = () => go("daftar");
  $("#mlg").onclick = () => { $("#bs").hidden = true; $("#lg").hidden = false; const mn = $("#mn"); if (mn) mn.focus(); };
  $("#madm").onclick = adminLogin;
  $("#mps").onchange = e => { $("#mp").type = e.target.checked ? "text" : "password"; };

  const info = t => { const h = $("#mh"); if (!h) return; h.textContent = t || ""; h.hidden = !t; };

  const isiDaftar = () => {
    const sel = $("#mn"); if (!sel) return;
    const pilih = sel.value || localStorage.getItem("juri_terakhir") || "";
    const ids = Object.keys(daftar).filter(id => daftar[id] && daftar[id].nama)
      .sort((a, b) => daftar[a].nama.localeCompare(daftar[b].nama, "id"));
    sel.innerHTML = ids.length
      ? `<option value="">— Pilih nama —</option>` + ids.map(id => `<option value="${esc(id)}">${esc(daftar[id].nama)}</option>`).join("")
      : `<option value="">${tersambung ? "Belum ada juri terdaftar" : "Memuat daftar juri…"}</option>`;
    if (daftar[pilih]) { sel.value = pilih; $("#mp").focus(); }
  };
  isiDaftar();

  /* daftar nama diambil realtime, jadi juri yang baru mendaftar langsung muncul */
  listen("juri", v => {
    tersambung = true;
    daftar = v || {};
    simpanCache(daftar);
    info("");
    isiDaftar();
  });

  /* bila 6 detik belum ada jawaban dari database, beri tahu dan sediakan jalan keluar */
  setTimeout(() => {
    if (tersambung || !$("#mn")) return;
    info(Object.keys(daftar).length
      ? "Koneksi lambat. Memakai daftar nama yang tersimpan di perangkat ini."
      : "Daftar juri belum bisa dimuat. Periksa internet lalu muat ulang halaman.");
  }, 6000);

  const submit = async () => {
    const id = $("#mn").value, pin = $("#mp").value.trim(), e = $("#me");
    e.hidden = true;
    const fail = t => { e.textContent = t; e.hidden = false; };
    if (!id || !/^\d{4}$/.test(pin)) return fail("Pilih nama juri dan isi PIN 4 angka.");
    try {
      const j = daftar[id] || (await dbOnce("juri/" + id));
      if (!j) return fail("Nama tidak ditemukan. Muat ulang halaman.");
      if (j.pin !== hashPin(pin)) { log("warn", "PIN salah untuk " + j.nama); return fail("PIN salah. Lupa PIN? Minta admin menggantinya."); }
      localStorage.setItem("juri_terakhir", id);
      setSession({ id, nama: j.nama, k: j.kriteria });
      go("juri");
    } catch (x) {
      fail("Gagal terhubung ke database. Periksa internet dan Rules Firebase (buka ?debug=1 untuk detail).");
    }
  };
  $("#mgo").onclick = submit;
  $("#mp").onkeydown = ev => { if (ev.key === "Enter") submit(); };
}

function adminLogin() {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box"><h3>Masuk admin</h3><label for="ac">Kode admin</label><input type="password" id="ac" autocomplete="off">
    <p class="err" id="ae" hidden>Kode salah.</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="ax">Batal</button><button class="btn" id="ay">Masuk</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector("#ax").onclick = () => m.remove();
  const ok = () => {
    if (m.querySelector("#ac").value.trim() === ADMIN_CODE) { m.remove(); setSession({ admin: true }); go("admin"); }
    else m.querySelector("#ae").hidden = false;
  };
  m.querySelector("#ay").onclick = ok;
  m.querySelector("#ac").onkeydown = e => { if (e.key === "Enter") ok(); };
  m.querySelector("#ac").focus();
}
