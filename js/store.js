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
export function clearSession() {
  S.session = null; S.drafts = {}; S.cur = null; S.myScores = {};
  localStorage.removeItem("juri_session");
}
