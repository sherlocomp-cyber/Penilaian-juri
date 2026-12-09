/* Satu-satunya tempat yang bicara langsung ke Firebase. Semua operasi dicatat di log debug. */
import { DB_URL } from "./config.js";
import { log } from "./debug.js";

if (typeof firebase === "undefined") {
  throw new Error("Firebase SDK gagal dimuat. Periksa internet atau blokir CDN gstatic.com.");
}
firebase.initializeApp({ databaseURL: DB_URL });

export const db = firebase.database();
export const TS = firebase.database.ServerValue.TIMESTAMP;

export const conn = { online: false, onChange: null };
db.ref(".info/connected").on("value", s => {
  conn.online = !!s.val();
  log("info", "Firebase " + (conn.online ? "tersambung" : "terputus"));
  if (conn.onChange) conn.onChange();
});

async function wrap(op, path, fn) {
  log("db", `${op} ${path}`);
  try { return await fn(); }
  catch (e) { log("error", `${op} GAGAL ${path}`, { code: e.code, message: e.message }); throw e; }
}

export const dbOnce   = path => wrap("GET", path, async () => (await db.ref(path).once("value")).val());
export const dbSet    = (path, v) => wrap("SET", path, () => db.ref(path).set(v));
export const dbRemove = path => wrap("DEL", path, () => db.ref(path).remove());
export const dbTx     = (path, fn) => wrap("TX", path, () => db.ref(path).transaction(fn));
export const newKey   = path => db.ref(path).push().key;

/* Listener realtime. clearSubs() dipanggil otomatis saat pindah halaman. */
let subs = [];
export function listen(path, cb) {
  log("db", "LISTEN " + path);
  const ref = db.ref(path);
  const h = ref.on("value", s => cb(s.val()),
    e => log("error", "LISTEN GAGAL " + path, { code: e.code, message: e.message }));
  subs.push(() => ref.off("value", h));
}
export function clearSubs() { subs.forEach(f => f()); subs = []; }
