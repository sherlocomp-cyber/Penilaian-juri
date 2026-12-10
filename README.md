# Penilaian Juri Pentas Seni

Aplikasi web statis (tanpa build) untuk penilaian juri pentas seni kelas 1A–6B. Data realtime di Firebase Realtime Database.

**Live:** https://sherlocomp-cyber.github.io/Penilaian-juri/
**Mode debug:** https://sherlocomp-cyber.github.io/Penilaian-juri/?debug=1

## Aturan penilaian
- 12 juri, 4 kriteria (Kreativitas, Teknik / Penguasaan, Ekspresi / Riasan, Kekompakan), masing-masing 3 juri.
- Nilai maksimal 25 per kriteria, mulai 25, naik/turun dengan panah.
- Catatan otomatis (dari tanda Baik/Kurang per indikator) dan catatan manual.
- Setelah Simpan, nilai terkunci. Hanya admin yang bisa membuka kunci.
- Juri hanya melihat nilainya sendiri. Admin melihat semua, rekap, dan ekspor CSV.

## Struktur proyek
```
index.html              halaman tunggal, memuat Firebase SDK lalu js/main.js
css/style.css           gaya dasar
css/tema.css            tema biru (menimpa style.css)
css/premium.css         lapisan desain v1.7 (token warna, radius, bayangan)
css/ux.css              penyesuaian UX v1.9 (bilah kelas, dock nilai, ringkasan admin)
js/config.js            semua konstanta: DB_URL, kode admin, kelas, kriteria, indikator
js/main.js              titik masuk, mendaftarkan halaman
js/router.js            go(nama) + registerView()
js/store.js             state (S): session, nilai juri, draf, state admin
js/fb.js                SATU-SATUNYA pintu ke Firebase (dbOnce/dbSet/dbTx/listen) + logging
js/debug.js             logger + panel debug
js/data.js              logika murni: entries(), rekap()  (dites)
js/export.js            export CSV
js/ui.js, js/util.js    komponen UI dan fungsi kecil
js/views/               masuk.js, daftar.js, juri.js, admin.js
firebase/database.rules.json   rules siap tempel
tests/data.test.js      tes logika rekap
tests/config.test.js    tes konfigurasi kriteria (nama, indikator, warna)
```

## Menjalankan lokal
File ini memakai ES modules, jadi **tidak bisa dibuka dengan klik dua kali**. Jalankan server lokal:
```bash
npm start            # atau: python3 -m http.server 8080
# buka http://localhost:8080/?debug=1
npm test             # tes logika rekap (Node 18+)
```

## Debug
- Tambahkan `?debug=1` di URL: muncul panel log di bawah layar (semua operasi Firebase, error, navigasi). `?debug=0` untuk mematikan.
- Tombol panel: **Salin log**, **Snapshot DB** (unduh isi database sebagai JSON), Bersihkan, Lipat, Matikan.
- Di console browser: `window.__juri` berisi `S` (state), `db`, `getLog()`, `go()`.
- Masalah umum:
  | Gejala | Penyebab | Solusi |
  |---|---|---|
  | "Gagal terhubung ke database" / `PERMISSION_DENIED` di log | Rules Firebase menolak | Tempel `firebase/database.rules.json` di Console → Realtime Database → Rules |
  | Status "Menyambung…" terus | Internet / URL database salah | Cek `DB_URL` di `js/config.js` |
  | Layar "Gagal memuat aplikasi" | Dibuka lewat `file://` atau CDN Firebase diblokir | Pakai Pages / server lokal |

## Model data
```
/juri/{id}                {nama, kriteria(k1-k4), pin(hash), dibuat}
/slot/{k1..k4}/{id}       true                 (maks 3 per kriteria, diklaim lewat transaksi)
/nilai/{juriId}/{kelas}   {skor 0-25, ind{0:'b'|'k'}, otomatis, manual, locked, juri, kriteria, ts}
```

## Publish ke GitHub Pages
1. Repo harus **Public** (Pages gratis).
2. Settings → Pages → Source: **Deploy from a branch** → Branch **main**, folder **/ (root)** → Save.
3. Tunggu 1–2 menit, buka https://sherlocomp-cyber.github.io/Penilaian-juri/
4. Setiap commit ke `main` otomatis memperbarui situs.

## Keamanan (penting dibaca)
Tanpa Firebase Authentication, "juri tidak bisa lihat nilai juri lain" dan "hanya admin boleh membuka kunci" hanya ditegakkan di tampilan. Kode admin ada di `js/config.js` dan terlihat publik. Cukup untuk lomba sekolah. Rules di `firebase/` menegakkan struktur data, batas juri, rentang nilai, dan nilai terkunci tidak bisa ditimpa.

## Ide perbaikan
- [x] Rollback slot kriteria jika pendaftaran gagal di tengah jalan
- [ ] Firebase Anonymous Auth + rules per-juri agar privasi antar-juri ditegakkan server
- [x] Admin: buka kunci semua nilai satu juri sekaligus
- [x] Admin: ganti kriteria juri yang belum punya nilai
- [ ] Juri: tombol "Minta buka kunci" (perlu node data baru + rules)
- [ ] Export XLSX dan cetak PDF rekap
- [ ] Mode layar besar (ranking live untuk proyektor)
- [ ] PWA / offline draft
- [ ] Pindahkan kode admin ke Firebase (`/config/adminHash`)

## Riwayat
- 1.10.0: kriteria diperbarui sesuai rumusan baru. Kreativitas (gerakan / cerita, properti, kostum sesuai tema), Teknik / Penguasaan (hafal gerakan, rapi, sesuai irama / alur), Ekspresi / Riasan (penjiwaan, percaya diri, riasan sesuai tema), Kekompakan (keserasian gerak dan perpindahan posisi rapi). Indikator Baik/Kurang disesuaikan satu per butir rumusan. Tambah tes konfigurasi kriteria (tests/config.test.js).
- 1.9.0: perbaikan UX dari evaluasi pengguna pertama kali. Keluar tidak menghapus draf; PIN bisa ditampilkan; slot dilepas bila daftar gagal; tombol daftar menyebut kriteria; halaman juri memakai bilah kelas, dock nilai lengket, dan konfirmasi simpan berisi ringkasan (nilai yang belum disentuh ditanya ulang); kartu "Cara menilai" sekali tampil; perangkat baru langsung ditawari Daftar; perangkat juri menyesuaikan bila admin mengganti kriteria atau menghapus akun; admin: tab Ringkasan, label Sementara/Final pada peringkat, konfirmasi Kunci, ganti kriteria juri, pembaruan realtime tidak menutup dropdown, tabel detail menjadi kartu di HP.
- 1.0.0: rilis awal (pendaftaran juri, penilaian, kunci, admin, export, debug mode)
