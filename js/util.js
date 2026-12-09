/* Fungsi kecil tanpa efek samping. */
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Pengaman ringan agar PIN tidak tersimpan polos di database (bukan kriptografi kuat). */
export function hashPin(p) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = "juri:" + p;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const fmtTime = t => (t ? new Date(t).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" }) : "");
export const band = s => (s >= 23 ? "sangat baik" : s >= 20 ? "baik" : s >= 16 ? "cukup" : "perlu ditingkatkan");
export const f1 = v => (v === null ? "-" : (Math.round(v * 100) / 100).toString().replace(".", ","));
