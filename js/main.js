/* Titik masuk aplikasi. Dimuat dinamis dari index.html agar error impor bisa ditampilkan. */
import { VERSION, DB_URL } from "./config.js";
import { initDebug, log, getLog } from "./debug.js";
import { db, dbOnce } from "./fb.js";
import { S } from "./store.js";
import { go, registerView } from "./router.js";
import { renderMasuk } from "./views/masuk.js";
import { renderDaftar } from "./views/daftar.js";
import { renderJuri } from "./views/juri.js";
import { renderAdmin } from "./views/admin.js";
import { renderLayar } from "./views/layar.js";

initDebug({
  version: VERSION,
  snapshot: async () => ({
    exportedAt: new Date().toISOString(), version: VERSION,
    juri: await dbOnce("juri"), slot: await dbOnce("slot"), nilai: await dbOnce("nilai")
  })
});

registerView("masuk", renderMasuk);
registerView("daftar", renderDaftar);
registerView("juri", renderJuri);
registerView("admin", renderAdmin);
registerView("layar", renderLayar);

// Akses dari console browser: window.__juri
window.__juri = { VERSION, DB_URL, S, db, getLog, go };

log("info", "aplikasi mulai v" + VERSION);
// ?layar=1 membuka peringkat live untuk proyektor (hanya baca, tanpa login)
if (new URLSearchParams(location.search).get("layar") === "1") go("layar");
else go(S.session ? (S.session.admin ? "admin" : "juri") : "masuk");
