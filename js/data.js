/* Logika data murni (tanpa DOM/Firebase) supaya mudah dites: npm test */
import { KELAS, KEYS } from "./config.js";

/** Ubah /nilai menjadi daftar baris datar. */
export function entries(juri, nilai) {
  const rows = [];
  Object.entries(nilai || {}).forEach(([jid, per]) =>
    Object.entries(per || {}).forEach(([kelas, n]) => {
      const j = (juri || {})[jid];
      rows.push({
        jid, kelas, skor: n.skor, locked: !!n.locked,
        kriteria: n.kriteria || (j && j.kriteria),
        juri: n.juri || (j && j.nama) || "(juri dihapus)",
        otomatis: n.otomatis || "", manual: n.manual || "", ts: n.ts
      });
    }));
  return rows;
}

export function sortEntries(rows) {
  return [...rows].sort((a, b) =>
    KELAS.indexOf(a.kelas) - KELAS.indexOf(b.kelas) || String(a.kriteria).localeCompare(String(b.kriteria)));
}

/** Rekap per kelas: rata-rata per kriteria (hanya nilai terkunci), total, peringkat. */
export function rekap(juri, nilai) {
  const rows = entries(juri, nilai).filter(r => r.locked);
  const acc = {};
  KELAS.forEach(k => { acc[k] = {}; KEYS.forEach(c => (acc[k][c] = { sum: 0, n: 0 })); });
  rows.forEach(r => { const o = acc[r.kelas] && acc[r.kelas][r.kriteria]; if (o) { o.sum += r.skor; o.n++; } });
  const res = KELAS.map(k => {
    let total = 0; const c = {};
    KEYS.forEach(x => { const o = acc[k][x]; c[x] = o.n ? o.sum / o.n : null; total += c[x] || 0; });
    return { kelas: k, c, total, n: KEYS.map(x => acc[k][x].n) };
  });
  // peringkat kompetisi: skor sama = peringkat sama
  res.forEach(r => { r.rank = r.total > 0 ? 1 + res.filter(o => o.total > r.total).length : "-"; });
  return res;
}
