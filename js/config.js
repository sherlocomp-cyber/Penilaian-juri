/* Konfigurasi utama aplikasi. Ubah di sini, bukan di tempat lain. */
export const VERSION = "1.1.0";

// Database Firebase Realtime
export const DB_URL = "https://juri-lomba-default-rtdb.asia-southeast1.firebasedatabase.app/";

// Kode admin sederhana (terlihat di source code, ini pengaman ringan)
export const ADMIN_CODE = "gurumiku";

export const MAXSKOR = 25;        // nilai maksimal per kriteria
export const MAXJURI = 3;         // juri per kriteria
export const MAXJURI_TOTAL = 12;  // total juri
export const PRESET = [25, 23, 20, 18, 15]; // tombol nilai cepat

export const KELAS = ["1A","1B","2A","2B","3A","3B","4A","4B","5A","5B","6A","6B"];

/* Tiap kriteria punya warna sendiri (juri "berseragam" warna kriterianya).
   warna.main = warna utama, on = warna teks di atasnya (kontras >= 4.5:1), soft = latar lembut.
   Tiap indikator: l = label, b = kalimat catatan jika "Baik", k = kalimat jika "Kurang". */
export const KRITERIA = {
  k1: { nama: "Kreativitas", pendek: "Kreativitas", desk: "Gerakan / lagu / ceritanya bikin sendiri atau ngikut contoh aja",
    warna: { main: "#E11D74", on: "#FFFFFF", soft: "#FFE4F0" },
    ind: [
      { l: "Gerakan", b: "gerakan hasil kreasi sendiri", k: "gerakan masih mengikuti contoh" },
      { l: "Lagu",    b: "lagu/lirik kreasi sendiri",   k: "lagu masih mengikuti contoh" },
      { l: "Cerita",  b: "alur cerita orisinal",        k: "cerita masih mengikuti contoh" }
    ] },
  k2: { nama: "Teknik / Penguasaan", pendek: "Teknik", desk: "Hafal gerakan, hafal lirik, nada nggak fals, gerakan rapi",
    warna: { main: "#2563EB", on: "#FFFFFF", soft: "#DEEAFF" },
    ind: [
      { l: "Hafal gerakan", b: "gerakan hafal",          k: "gerakan belum hafal" },
      { l: "Hafal lirik",   b: "lirik hafal",            k: "lirik belum hafal" },
      { l: "Nada",          b: "nada tepat, tidak fals", k: "nada masih fals" },
      { l: "Kerapian",      b: "gerakan rapi",           k: "gerakan kurang rapi" }
    ] },
  k3: { nama: "Ekspresi & Penjiwaan", pendek: "Ekspresi", desk: "Mukanya semangat, nggak kaku, ngerasain lagunya",
    warna: { main: "#FF9F1C", on: "#2B1700", soft: "#FFEBCB" },
    ind: [
      { l: "Semangat",  b: "wajah semangat",           k: "wajah kurang semangat" },
      { l: "Luwes",     b: "tampil luwes, tidak kaku", k: "penampilan masih kaku" },
      { l: "Penjiwaan", b: "menghayati lagu",          k: "belum menghayati lagu" }
    ] },
  k4: { nama: "Kekompakan", pendek: "Kekompakan", desk: "Bareng-barengnya kompak, nggak ada yang telat gerak / keluar barisan",
    warna: { main: "#2DD36F", on: "#04301A", soft: "#D6F8E4" },
    ind: [
      { l: "Serempak",    b: "gerakan serempak dan kompak", k: "gerakan kurang serempak" },
      { l: "Tepat waktu", b: "tidak ada yang telat gerak",  k: "ada yang telat gerak" },
      { l: "Barisan",     b: "barisan tertata",             k: "ada yang keluar barisan" }
    ] }
};
export const KEYS = Object.keys(KRITERIA);
