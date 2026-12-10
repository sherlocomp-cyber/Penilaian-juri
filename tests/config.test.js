import assert from "node:assert/strict";
import { KRITERIA, KEYS, MAXSKOR, MAXJURI, MAXJURI_TOTAL } from "../js/config.js";

assert.deepEqual(KEYS, ["k1", "k2", "k3", "k4"], "empat kriteria berurutan");
assert.deepEqual(KEYS.map(k => KRITERIA[k].nama),
  ["Kreativitas", "Teknik / Penguasaan", "Ekspresi / Riasan", "Kekompakan"], "nama kriteria");
assert.equal(MAXJURI * KEYS.length, MAXJURI_TOTAL, "3 juri x 4 kriteria = 12 juri");
assert.equal(MAXSKOR * KEYS.length, 100, "total maksimal 100");

for (const k of KEYS) {
  const K = KRITERIA[k];
  assert.ok(K.nama && K.pendek && K.desk, k + ": nama, pendek, desk terisi");
  assert.ok(K.ind.length >= 2, k + ": minimal 2 indikator (patokan nilai butuh >= 2 tanda)");
  K.ind.forEach((x, i) => assert.ok(x.l && x.b && x.k, `${k} indikator ${i}: l, b, k terisi`));
  assert.equal(new Set(K.ind.map(x => x.l)).size, K.ind.length, k + ": label indikator unik");
  assert.match(K.warna.main, /^#[0-9A-F]{6}$/i, k + ": warna utama valid");
}
assert.equal(new Set(KEYS.map(k => KRITERIA[k].warna.main)).size, KEYS.length, "warna tiap kriteria unik");

console.log("OK: konfigurasi kriteria valid");
