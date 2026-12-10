import assert from "node:assert/strict";
import { TINGKAT, autoText, saran } from "../js/skala.js";
import { KRITERIA } from "../js/config.js";

assert.deepEqual(TINGKAT.map(t => t.id), ["s", "b", "c", "k"], "empat tingkat berurutan");

/* patokan nilai: rata-rata bobot tanda */
const S = ind => saran({ ind });
assert.equal(S({ 0: "s" }), null, "kurang dari 2 poin: tanpa patokan");
assert.deepEqual(S({ 0: "s", 1: "s", 2: "s" }), { n: 3, lo: 23, hi: 25, mid: 24 }, "semua sangat baik");
assert.deepEqual(S({ 0: "b", 1: "b", 2: "b" }), { n: 3, lo: 20, hi: 22, mid: 21 }, "semua baik");
assert.deepEqual(S({ 0: "c", 1: "c" }), { n: 2, lo: 18, hi: 20, mid: 19 }, "semua cukup");
assert.deepEqual(S({ 0: "k", 1: "k" }), { n: 2, lo: 10, hi: 14, mid: 12 }, "semua kurang");
assert.equal(S({ 0: "s", 1: "b" }).lo, 23, "sangat baik + baik = 0,9 masuk 23-25");
assert.equal(S({ 0: "s", 1: "k" }).lo, 18, "sangat baik + kurang = 0,5");
assert.equal(S({ 0: "x", 1: "b" }), null, "kode tak dikenal diabaikan");

/* catatan otomatis */
const K = KRITERIA.k2;
const t = autoText(K, { skor: 21, ind: { 0: "s", 1: "b", 2: "k" } });
assert.match(t, /^Teknik \/ Penguasaan: baik \(21\/25\)\./);
assert.match(t, /Sangat baik: gerakan hafal\./);
assert.match(t, /Baik: gerakan rapi\./);
assert.match(t, /Perlu ditingkatkan: gerakan belum sesuai irama atau alur\./);
assert.match(t, /Saran: perbanyak latihan pada irama \/ alur\./);

const c = autoText(K, { skor: 19, ind: { 0: "c", 1: "c", 2: "b" } });
assert.match(c, /Cukup, perlu dimantapkan: hafal gerakan, kerapian\./);
assert.match(c, /Saran: perbanyak latihan pada hafal gerakan, kerapian\./);
assert.ok(!/Perlu ditingkatkan/.test(c), "tanpa poin kurang tidak ada bagian itu");

assert.match(autoText(K, { skor: 25, ind: {} }), /Tandai poin di atas/, "belum ada tanda");
assert.ok(!/Tandai poin/.test(autoText(K, { skor: 25, ind: { 0: "s" } })), "ada tanda: tanpa ajakan");

console.log("OK: skala tingkat valid");
