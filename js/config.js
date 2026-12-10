/* Konfigurasi utama aplikasi. Ubah di sini, bukan di tempat lain. */
export const VERSION = "1.10.0";

// Database Firebase Realtime
export const DB_URL = "https://juri-lomba-default-rtdb.asia-southeast1.firebasedatabase.app/";

// Kode admin sederhana (terlihat di source code, ini pengaman ringan)
export const ADMIN_CODE = "gurumiku";

/* Identitas di kop laporan PDF. Kosongkan sebuah isian untuk menyembunyikannya.
   logo: alamat gambar di repo (mis. "img/logo.png") atau data URL. Kosong = tanpa logo. */
export const LAPORAN = { lembaga: "MI Khoiru Ummah", acara: "Pentas Seni", logo: "" };

export const MAXSKOR = 25;        // nilai maksimal per kriteria
export const MAXJURI = 3;         // juri per kriteria
export const MAXJURI_TOTAL = 12;  // total juri
export const PRESET = [25, 23, 20, 18, 15]; // tombol nilai cepat

export const KELAS = ["1A","1B","2A","2B","3A","3B","4A","4B","5A","5B","6A","6B"];

/* Tiap kriteria punya warna sendiri (juri "berseragam" warna kriterianya).
   warna.main = warna utama, on = warna teks di atasnya (kontras >= 4.5:1), soft = latar lembut.
   Tiap indikator: l = label, b = kalimat catatan jika "Baik", k = kalimat jika "Kurang".
   Indikator mengikuti rumusan resmi tiap kriteria (satu indikator per butir rumusan).
   PENTING: nilai juri menyimpan tanda indikator menurut NOMOR URUT. Bila indikator diubah
   setelah ada nilai masuk, tanda lama akan terbaca salah: kosongkan /nilai di Firebase dulu
   (atau tambahkan indikator baru hanya di bagian akhir). */
export const KRITERIA = {
  k1: { nama: "Kreativitas", pendek: "Kreativitas", desk: "Gerakan / cerita, properti, kostum sesuai tema",
    warna: { main: "#E11D74", on: "#FFFFFF", soft: "#FFE4F0" },
    ind: [
      { l: "Gerakan / cerita", b: "gerakan dan cerita kreatif, sesuai tema", k: "gerakan atau cerita kurang kreatif dan kurang sesuai tema" },
      { l: "Properti",         b: "properti menarik dan sesuai tema",         k: "properti kurang sesuai tema" },
      { l: "Kostum",           b: "kostum sesuai tema",                       k: "kostum kurang sesuai tema" }
    ] },
  k2: { nama: "Teknik / Penguasaan", pendek: "Teknik", desk: "Hafal gerakan, rapi, sesuai irama / alur",
    warna: { main: "#2563EB", on: "#FFFFFF", soft: "#DEEAFF" },
    ind: [
      { l: "Hafal gerakan", b: "gerakan hafal",                  k: "gerakan belum hafal" },
      { l: "Kerapian",      b: "gerakan rapi",                   k: "gerakan kurang rapi" },
      { l: "Irama / alur",  b: "gerakan sesuai irama dan alur",  k: "gerakan belum sesuai irama atau alur" }
    ] },
  k3: { nama: "Ekspresi / Riasan", pendek: "Ekspresi", desk: "Penjiwaan, percaya diri, riasan sesuai tema",
    warna: { main: "#FF9F1C", on: "#2B1700", soft: "#FFEBCB" },
    ind: [
      { l: "Penjiwaan",    b: "penjiwaan kuat, tampil menghayati", k: "penjiwaan masih kurang" },
      { l: "Percaya diri", b: "tampil percaya diri",               k: "terlihat ragu atau malu" },
      { l: "Riasan",       b: "riasan sesuai tema",                k: "riasan kurang sesuai tema" }
    ] },
  k4: { nama: "Kekompakan", pendek: "Kekompakan", desk: "Keserasian gerak dan perpindahan posisi rapi",
    warna: { main: "#2DD36F", on: "#04301A", soft: "#D6F8E4" },
    ind: [
      { l: "Keserasian gerak",   b: "gerakan serasi dan serempak",    k: "gerakan kurang serasi" },
      { l: "Perpindahan posisi", b: "perpindahan posisi rapi",        k: "perpindahan posisi kurang rapi" }
    ] }
};
export const KEYS = Object.keys(KRITERIA);
