/* State aplikasi (satu objek, mudah diinspeksi lewat window.__juri.S di console). */
export const S = {
  session: JSON.parse(localStorage.getItem("juri_session") || "null"), // {id,nama,k} | {admin:true} | null
  myScores: {},   // nilai juri yang sedang login, dari Firebase
  cur: null,      // kelas yang sedang dibuka
  drafts: {},     // draf nilai yang belum disimpan, per kelas
  admin: { juri: {}, nilai: {}, tab: "rekap", fk: "", ff: "" }
};

export function setSession(s) {
  S.session = s;
  localStorage.setItem("juri_session", JSON.stringify(s));
}
/* Keluar tidak lagi menghapus draf di perangkat: draf per juri tetap ada dan dimuat lagi saat juri yang sama masuk. */
export function clearSession() {
  S.session = null; S.drafts = {}; S.cur = null; S.myScores = {};
  localStorage.removeItem("juri_session");
}

/* Draf disimpan di perangkat supaya tidak hilang bila halaman dimuat ulang atau HP terkunci. */
const kunciDraf = id => "juri_draf_" + id;

export function loadDrafts(id) {
  try {
    const v = JSON.parse(localStorage.getItem(kunciDraf(id)) || "{}");
    S.drafts = v && typeof v === "object" ? v : {};
  } catch (e) { S.drafts = {}; }
}

export function saveDrafts() {
  if (!S.session || !S.session.id) return;
  try { localStorage.setItem(kunciDraf(S.session.id), JSON.stringify(S.drafts)); } catch (e) { /* penyimpanan penuh atau diblokir: abaikan */ }
}
