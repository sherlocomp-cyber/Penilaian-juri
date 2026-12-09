# HANDOFF: Penilaian Juri Pentas Seni

Repo: sherlocomp-cyber/Penilaian-juri  | Pages: https://sherlocomp-cyber.github.io/Penilaian-juri/
DB: https://juri-lomba-default-rtdb.asia-southeast1.firebasedatabase.app/

## Status (v1.0.0)
Semua fitur inti selesai: daftar juri (3 per kriteria, transaksi), login nama+PIN, penilaian 0-25 dengan panah,
catatan otomatis (chip Baik/Kurang) + manual, simpan = terkunci, admin (rekap, detail, buka kunci, juri, export CSV), mode debug.
Belum diuji end-to-end di browser dengan Firebase asli. Hal pertama yang dilakukan: buka ?debug=1 dan coba alur daftar → nilai → admin.

## Aturan kerja
- Semua akses Firebase lewat js/fb.js. Semua konstanta di js/config.js. Logika hitung di js/data.js (jalankan `npm test`).
- Jangan ubah model data tanpa memperbarui firebase/database.rules.json dan README.
- Tanpa build step; ES modules; kompatibel GitHub Pages (branch main, root).

## Model data
/juri/{id}{nama,kriteria,pin(hash),dibuat}, /slot/{k1..k4}/{id}:true, /nilai/{juriId}/{kelas}{skor,ind,otomatis,manual,locked,juri,kriteria,ts}

## Backlog
Lihat bagian "Ide perbaikan" di README.md.

## Prompt siap-tempel untuk chat berikutnya
Lanjutkan proyek repo sherlocomp-cyber/Penilaian-juri (baca HANDOFF.md dan README.md dulu lewat GitHub). Tugas: [tulis di sini].
