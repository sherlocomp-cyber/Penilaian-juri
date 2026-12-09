/* Komponen UI bersama: header, toast, dialog konfirmasi, indikator koneksi. */
import { conn } from "./fb.js";
import { esc } from "./util.js";

export const $ = (s, r = document) => r.querySelector(s);
export { esc };

export function toast(m) {
  document.querySelectorAll(".toast").forEach(x => x.remove()); /* satu toast saja, tidak bertumpuk */
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = m;
  t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite");
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}

/* Dialog: fokus pindah ke tombol utama, Escape atau klik latar membatalkan, fokus kembali ke pemicu. */
export function confirmBox(title, msg, okText, cb, danger) {
  const asal = document.activeElement;
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-labelledby="cj"><h3 id="cj">${esc(title)}</h3><p>${msg}</p>
    <div class="row"><button class="btn ghost" id="cx">Batal</button><button class="btn ${danger ? "bad" : "spot"}" id="cy">${esc(okText)}</button></div></div>`;
  document.body.appendChild(m);
  const tutup = () => { document.removeEventListener("keydown", tekan, true); m.remove(); if (asal && asal.focus) asal.focus(); };
  const tekan = e => {
    if (e.key === "Escape") { e.preventDefault(); tutup(); }
    if (e.key === "Tab") { /* fokus tetap di dalam dialog */
      const f = [...m.querySelectorAll("button")];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  document.addEventListener("keydown", tekan, true);
  m.addEventListener("click", e => { if (e.target === m) tutup(); });
  m.querySelector("#cx").onclick = tutup;
  m.querySelector("#cy").onclick = () => { tutup(); cb(); };
  m.querySelector("#cy").focus();
}

/* sub = teks aman HTML (panggil esc() sendiri), right = HTML tombol kanan */
export function header(sub, right = "") {
  return `<div class="top"><div class="who"><div><h1>Penilaian Pentas Seni</h1><small>${sub}</small></div>${right}</div><div class="status" id="st" role="status"></div></div>`;
}

/* Dipanggil router setelah tiap render. */
export function mountStatus() {
  const e = document.getElementById("st");
  if (!e) { conn.onChange = null; return; }
  const paint = () => { e.innerHTML = `<span class="dot ${conn.online ? "on" : ""}"></span>${conn.online ? "Online · tersinkron otomatis" : "Menyambung… nilai tetap aman di perangkat"}`; };
  paint(); conn.onChange = paint;
}
