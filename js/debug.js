/* Logger + panel debug.
   Aktifkan: tambahkan ?debug=1 di URL (disimpan di browser). Matikan: ?debug=0
   Log selalu tersimpan di memori (window.__juri.getLog()) walau panel mati. */
const KEY = "juri_debug";
const qs = new URLSearchParams(location.search);
if (qs.get("debug") === "1") localStorage.setItem(KEY, "1");
if (qs.get("debug") === "0") localStorage.removeItem(KEY);
export const isDebug = () => localStorage.getItem(KEY) === "1";

const buf = [];
let listEl = null;
export const getLog = () => buf;

function fmt(d) {
  if (d === undefined) return "";
  try { return typeof d === "string" ? d : JSON.stringify(d, (k, v) => (v instanceof Error ? v.message : v)); }
  catch { return String(d); }
}
function addLine(e) {
  const div = document.createElement("div");
  div.className = "dbg-" + e.level;
  div.textContent = `${e.t} ${e.level.toUpperCase()} ${e.msg} ${fmt(e.data)}`.slice(0, 400);
  listEl.appendChild(div);
  listEl.scrollTop = listEl.scrollHeight;
}

/** level: info | db | warn | error */
export function log(level, msg, data) {
  const e = { t: new Date().toISOString().slice(11, 23), level, msg, data };
  buf.push(e);
  if (buf.length > 300) buf.shift();
  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  fn(`[juri:${level}]`, msg, data === undefined ? "" : data);
  if (listEl) addLine(e);
}

function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/** snapshot: fungsi async yang mengembalikan isi database (untuk tombol Snapshot DB) */
export function initDebug({ snapshot, version } = {}) {
  window.addEventListener("error", ev => log("error", "window.onerror", { message: ev.message, src: ev.filename, line: ev.lineno }));
  window.addEventListener("unhandledrejection", ev => log("error", "unhandledrejection", (ev.reason && ev.reason.message) || String(ev.reason)));
  if (!isDebug()) return;

  const p = document.createElement("div");
  p.id = "dbg";
  p.innerHTML = `<header><b>Debug v${version || ""}</b>
    <button data-a="copy">Salin log</button><button data-a="snap">Snapshot DB</button>
    <button data-a="clear">Bersihkan</button><button data-a="min">Lipat</button><button data-a="off">Matikan</button></header>
    <div class="list"></div>`;
  document.body.appendChild(p);
  listEl = p.querySelector(".list");
  buf.forEach(addLine);
  p.addEventListener("click", async ev => {
    const a = ev.target.dataset && ev.target.dataset.a;
    if (a === "min") p.classList.toggle("min");
    if (a === "clear") { buf.length = 0; listEl.innerHTML = ""; }
    if (a === "off") { localStorage.removeItem(KEY); p.remove(); listEl = null; }
    if (a === "copy") {
      const text = buf.map(e => `${e.t} ${e.level} ${e.msg} ${fmt(e.data)}`).join("\n");
      try { await navigator.clipboard.writeText(text); log("info", "log disalin ke clipboard"); }
      catch { download("juri-debug-log.txt", text, "text/plain"); }
    }
    if (a === "snap" && snapshot) {
      try { download("juri-snapshot-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(await snapshot(), null, 2), "application/json"); }
      catch (e) { log("error", "snapshot gagal", e); }
    }
  });
}
