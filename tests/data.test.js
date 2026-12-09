import assert from "node:assert/strict";
import { entries, rekap, sortEntries } from "../js/data.js";

const juri = { a: { nama: "A", kriteria: "k1" }, b: { nama: "B", kriteria: "k1" } };
const nilai = {
  a: { "1A": { skor: 20, locked: true, kriteria: "k1", juri: "A" } },
  b: {
    "1A": { skor: 24, locked: true, kriteria: "k1", juri: "B" },
    "1B": { skor: 10, locked: false, kriteria: "k1", juri: "B" },
    "2A": { skor: 20, locked: true, kriteria: "k1", juri: "B" }
  }
};

const R = rekap(juri, nilai);
const r1a = R.find(x => x.kelas === "1A");
assert.equal(r1a.c.k1, 22, "rata-rata 20 dan 24");
assert.equal(r1a.total, 22);
assert.equal(r1a.rank, 1);

const r2a = R.find(x => x.kelas === "2A");
assert.equal(r2a.rank, 2);

const r1b = R.find(x => x.kelas === "1B");
assert.equal(r1b.c.k1, null, "nilai terbuka tidak dihitung");
assert.equal(r1b.rank, "-");

assert.equal(entries(juri, nilai).length, 4);
assert.equal(sortEntries(entries(juri, nilai))[0].kelas, "1A");
assert.equal(entries(undefined, undefined).length, 0, "data kosong tidak error");

console.log("OK: semua tes lulus");
