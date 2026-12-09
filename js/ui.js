/* Komponen UI bersama: header, toast, dialog konfirmasi, indikator koneksi. */
import { conn } from "./fb.js";
import { esc } from "./util.js";

export const $ = (s, r = document) => r.querySelector(s);
export { esc };

export function toast(m) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = m;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

export function confirmBox(title, msg, okText, cb, danger) {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p>${msg}</p>
    <div class="row"><button class="btn ghost" id="cx">Batal</button><button class="btn ${danger ? "bad" : "spot"}" id="cy">${esc(okText)}</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector("#cx").onclick = () => m.remove();
  m.querySelector("#cy").onclick = () => { m.remove(); cb(); };
}

/* sub = teks aman HTML (panggil esc() sendiri), right = HTML tombol kanan */
export function header(sub, right = "") {
  return `<div class="top"><div class="who"><div><h1>Penilaian Pentas Seni</h1><small>${sub}</small></div>${right}</div><div class="status" id="st"></div></div>`;
}

/* Dipanggil router setelah tiap render. */
export function mountStatus() {
  const e = document.getElementById("st");
  if (!e) { conn.onChange = null; return; }
  const paint = () => { e.innerHTML = `<span class="dot ${conn.online ? "on" : ""}"></span>${conn.online ? "Tersambung ke Firebase (realtime)" : "Menyambung…"}`; };
  paint(); conn.onChange = paint;
}
