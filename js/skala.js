/* Tingkat penilaian per indikator, catatan otomatis, dan patokan nilai.
   Logika murni (tanpa DOM) supaya bisa dites: tests/skala.test.js.
   Kode tingkat disimpan di /nilai/.../ind: s = sangat baik, b = baik, c = cukup, k = kurang. */
import { MAXSKOR } from "./config.js";
import { band } from "./util.js";

export const TINGKAT = [
  { id: "s", label: "Sangat baik", bobot: 1 },
  { id: "b", label: "Baik",        bobot: 0.8 },
  { id: "c", label: "Cukup",       bobot: 0.5 },
  { id: "k", label: "Kurang",      bobot: 0 }
];
const BOBOT = Object.fromEntries(TINGKAT.map(x => [x.id, x.bobot]));

/* Catatan otomatis: poin sangat baik/baik memakai kalimat "b" indikator, cukup memakai label,
   kurang memakai kalimat "k". Poin cukup dan kurang masuk saran latihan. */
export function autoText(K, d) {
  const g = { s: [], b: [], c: [], k: [] }, latih = [];
  K.ind.forEach((x, i) => {
    const v = d.ind[i], nama = x.l.toLowerCase();
    if (v === "s" || v === "b") g[v].push(x.b);
    if (v === "c") { g.c.push(nama); latih.push(nama); }
    if (v === "k") { g.k.push(x.k); latih.push(nama); }
  });
  let t = `${K.nama}: ${band(d.skor)} (${d.skor}/${MAXSKOR}).`;
  if (g.s.length) t += `\nSangat baik: ${g.s.join("; ")}.`;
  if (g.b.length) t += `\nBaik: ${g.b.join("; ")}.`;
  if (g.c.length) t += `\nCukup, perlu dimantapkan: ${g.c.join(", ")}.`;
  if (g.k.length) t += `\nPerlu ditingkatkan: ${g.k.join("; ")}.`;
  if (latih.length) t += `\nSaran: perbanyak latihan pada ${latih.join(", ")}.`;
  else if (!g.s.length && !g.b.length) t += `\nTandai poin di atas untuk melengkapi catatan.`;
  return t;
}

/* Patokan nilai dari rata-rata bobot tanda (keputusan akhir tetap di juri). Minimal 2 poin ditandai. */
const RENTANG = [[0.9, 23, 25], [0.7, 20, 22], [0.5, 18, 20], [0.3, 15, 17], [0, 10, 14]];
export function saran(d) {
  const v = Object.values(d.ind).filter(x => x in BOBOT);
  if (v.length < 2) return null;
  const r = v.reduce((a, x) => a + BOBOT[x], 0) / v.length, [, lo, hi] = RENTANG.find(x => r >= x[0]);
  return { n: v.length, lo, hi, mid: Math.round((lo + hi) / 2) };
}
