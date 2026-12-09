/* Export CSV (pemisah titik koma, BOM UTF-8 agar Excel Indonesia membukanya benar). */
import { KELAS, KEYS, KRITERIA, MAXSKOR } from "./config.js";
import { dbOnce } from "./fb.js";
import { entries, rekap, sortEntries } from "./data.js";
import { f1, fmtTime } from "./util.js";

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
    ["Kelas", "Kriteria", "Juri", "Nilai", "Maks", "Status", "Catatan otomatis", "Catatan manual", "Waktu"],
    ...rows.map(r => [r.kelas, (KRITERIA[r.kriteria] || {}).nama, r.juri, r.skor, MAXSKOR, r.locked ? "Terkunci" : "Terbuka", r.otomatis, r.manual, fmtTime(r.ts)])
  ]));
}

export async function exportRekap() {
  const { juri, nilai } = await fresh();
  const R = rekap(juri, nilai);
  download(`penilaian-rekap-${stamp()}.csv`, csv([
    ["Kelas", ...KEYS.map(k => KRITERIA[k].nama + " (rata-rata)"), "Total", "Peringkat"],
    ...R.map(r => [r.kelas, ...KEYS.map(k => f1(r.c[k])), f1(r.total), r.rank])
  ]));
}
export { KELAS };
