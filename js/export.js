/* Export CSV (pemisah titik koma, BOM UTF-8 agar Excel Indonesia membukanya benar) dan pilihan PDF. */
import { KELAS, KEYS, KRITERIA, MAXSKOR } from "./config.js";
import { dbOnce } from "./fb.js";
import { entries, rekap, sortEntries, urutkan } from "./data.js";
import { f1, fmtTime, band } from "./util.js";
import { exportPdf } from "./laporan.js";

export function csv(rows) {
  return "\ufeff" + rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " | ")}"`).join(";")).join("\r\n");
}
export function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const stamp = () => new Date().toISOString().slice(0, 10);
const fresh = async () => ({ juri: (await dbOnce("juri")) || {}, nilai: (await dbOnce("nilai")) || {} });

export async function exportDetail() {
  const { juri, nilai } = await fresh();
  const rows = sortEntries(entries(juri, nilai));
  download(`penilaian-detail-${stamp()}.csv`, csv([
    ["Kelas", "Kriteria", "Juri", "Nilai", "Maks", "Predikat", "Status", "Catatan otomatis", "Catatan manual", "Waktu"],
    ...rows.map(r => [r.kelas, (KRITERIA[r.kriteria] || {}).nama, r.juri, r.skor, MAXSKOR, band(r.skor), r.locked ? "Terkunci" : "Terbuka", r.otomatis, r.manual, fmtTime(r.ts)])
  ]));
}

/* Rekap CSV: peringkat, rata-rata per kriteria, nilai tiap juri, kelengkapan. */
export async function exportRekapCsv() {
  const { juri, nilai } = await fresh();
  const rows = entries(juri, nilai).filter(r => r.locked);
  const R = urutkan(rekap(juri, nilai), "rank");
  download(`penilaian-rekap-${stamp()}.csv`, csv([
    ["Peringkat", "Kelas", ...KEYS.map(k => KRITERIA[k].nama + " (rata-rata)"), "Total", "Maks total", "Nilai masuk", ...KEYS.map(k => KRITERIA[k].nama + " (per juri)")],
    ...R.map(r => [r.rank, r.kelas, ...KEYS.map(k => f1(r.c[k])), f1(r.total), MAXSKOR * KEYS.length, `${r.done}/${r.of}`,
      ...KEYS.map(k => rows.filter(x => x.kelas === r.kelas && x.kriteria === k).map(x => `${x.juri}: ${x.skor}`).join("; "))])
  ]));
}

/* Tombol "Export rekap per kelas" di admin membuka pilihan format. */
export async function exportRekap() {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h3>Export rekap</h3>
    <p>Pilih format. Laporan PDF memuat ringkasan, peringkat, nilai dan catatan tiap juri per kelas, daftar juri, dan kolom tanda tangan.</p>
    <div style="display:grid;gap:8px"><button class="btn spot" id="x1">Laporan PDF lengkap</button>
    <button class="btn" id="x2">Rekap CSV (Excel)</button><button class="btn ghost" id="x3">Batal</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector("#x3").onclick = () => m.remove();
  m.querySelector("#x1").onclick = () => { m.remove(); exportPdf().catch(() => alert("Gagal membuat PDF. Buka ?debug=1 untuk detail.")); };
  m.querySelector("#x2").onclick = () => { m.remove(); exportRekapCsv().catch(() => alert("Export gagal. Buka ?debug=1 untuk detail.")); };
}
export { KELAS };
