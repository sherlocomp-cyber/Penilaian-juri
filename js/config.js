/* Konfigurasi utama aplikasi. Ubah di sini, bukan di tempat lain. */
export const VERSION = "1.0.0";

// Database Firebase Realtime
export const DB_URL = "https://juri-lomba-default-rtdb.asia-southeast1.firebasedatabase.app/";

// Kode admin sederhana (terlihat di source code, ini pengaman ringan)
export const ADMIN_CODE = "gurumiku";

export const MAXSKOR = 25;        // nilai maksimal per kriteria
export const MAXJURI = 3;         // juri per kriteria
export const MAXJURI_TOTAL = 12;  // total juri

export const KELAS = ["1A","1B","2A","2B","3A","3B","4A","4B","5A","5B","6A","6B"];

// Tiap indikator: l = label tombol, b = kalimat catatan jika "Baik", k = kalimat jika "Kurang"
export const KRITERIA = {
  k1: { nama: "Kreativitas", desk: "Gerakan / lagu / ceritanya bikin sendiri atau ngikut contoh aja",
    ind: [
      { l: "Gerakan", b: "gerakan hasil kreasi sendiri", k: "gerakan masih mengikuti contoh" },
      { l: "Lagu",    b: "lagu/lirik kreasi sendiri",   k: "lagu masih mengikuti contoh" },
      { l: "Cerita",  b: "alur cerita orisinal",        k: "cerita masih mengikuti contoh" }
    ] },
  k2: { nama: "Teknik / Penguasaan", desk: "Hafal gerakan, hafal lirik, nada nggak fals, gerakan rapi",
    ind: [
      { l: "Hafal gerakan", b: "gerakan hafal",          k: "gerakan belum hafal" },
      { l: "Hafal lirik",   b: "lirik hafal",            k: "lirik belum hafal" },
      { l: "Nada",          b: "nada tepat, tidak fals", k: "nada masih fals" },
      { l: "Kerapian",      b: "gerakan rapi",           k: "gerakan kurang rapi" }
    ] },
  k3: { nama: "Ekspresi & Penjiwaan", desk: "Mukanya semangat, nggak kaku, ngerasain lagunya",
    ind: [
      { l: "Semangat",  b: "wajah semangat",           k: "wajah kurang semangat" },
      { l: "Luwes",     b: "tampil luwes, tidak kaku", k: "penampilan masih kaku" },
      { l: "Penjiwaan", b: "menghayati lagu",          k: "belum menghayati lagu" }
    ] },
  k4: { nama: "Kekompakan", desk: "Bareng-barengnya kompak, nggak ada yang telat gerak / keluar barisan",
    ind: [
      { l: "Serempak",    b: "gerakan serempak dan kompak", k: "gerakan kurang serempak" },
      { l: "Tepat waktu", b: "tidak ada yang telat gerak",  k: "ada yang telat gerak" },
      { l: "Barisan",     b: "barisan tertata",             k: "ada yang keluar barisan" }
    ] }
};
export const KEYS = Object.keys(KRITERIA);
