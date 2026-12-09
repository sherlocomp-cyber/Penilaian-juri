import { go } from "../router.js";
import { S, setSession } from "../store.js";
import { dbOnce } from "../fb.js";
import { $, header } from "../ui.js";
import { hashPin } from "../util.js";
import { ADMIN_CODE, VERSION } from "../config.js";
import { log } from "../debug.js";

export function renderMasuk(app) {
  app.innerHTML = `${header("Untuk juri dan admin")}
  <div class="wrap">
    <div class="card">
      <h2>Masuk sebagai juri</h2>
      <label for="mn">Nama lengkap</label><input type="text" id="mn" autocomplete="off">
      <label for="mp">PIN 4 angka</label><input type="password" id="mp" inputmode="numeric" maxlength="4" pattern="[0-9]*">
      <p class="err" id="me" hidden></p>
      <div style="height:14px"></div>
      <button class="btn" id="mgo">Masuk</button>
      <div style="height:8px"></div>
      <button class="btn ghost" id="mdf">Belum terdaftar? Daftar juri</button>
    </div>
    <div style="text-align:center"><button class="link" id="madm">Masuk admin</button><div class="hint">v${VERSION}</div></div>
  </div>`;

  $("#mdf").onclick = () => go("daftar");
  $("#madm").onclick = adminLogin;
  const submit = async () => {
    const nama = $("#mn").value.trim(), pin = $("#mp").value.trim(), e = $("#me");
    e.hidden = true;
    const fail = t => { e.textContent = t; e.hidden = false; };
    if (!nama || !/^\d{4}$/.test(pin)) return fail("Isi nama lengkap dan PIN 4 angka.");
    try {
      const all = (await dbOnce("juri")) || {};
      const f = Object.entries(all).find(([, j]) => j.nama.toLowerCase() === nama.toLowerCase());
      if (!f) return fail("Nama belum terdaftar. Pilih Daftar juri.");
      if (f[1].pin !== hashPin(pin)) { log("warn", "PIN salah untuk " + f[1].nama); return fail("PIN salah."); }
      setSession({ id: f[0], nama: f[1].nama, k: f[1].kriteria });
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
