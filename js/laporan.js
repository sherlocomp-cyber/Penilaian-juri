/* Laporan PDF: dibuat sebagai dokumen cetak A4 di dalam halaman, lalu dicetak browser (Simpan sebagai PDF).
   Semua gaya diberi awalan "lp-" dan dikurung di #lapor supaya tidak bentrok dengan CSS aplikasi.
   Header, footer, dan nomor halaman memakai @page margin box (Chrome/Edge/Vivaldi 131+). */
import { KELAS, KEYS, KRITERIA, MAXSKOR, MAXJURI, LAPORAN } from "./config.js";
import { dbOnce } from "./fb.js";
import { entries, rekap, stats, urutkan } from "./data.js";
import { esc, f1, fmtTime, band } from "./util.js";

const FONT = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif";
const cssStr = s => String(s ?? "").replace(/[\\"]/g, "\\$&").replace(/[\r\n]+/g, " ");
const cap = s => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
const cfg = () => LAPORAN || {};

function buatCss(tgl, status) {
  const L = cfg(), kiri = [L.lembaga, "Laporan Penilaian " + (L.acara || "")].filter(Boolean).join(" · ");
  const kanan = "Status: " + status;
  const kotak = "font:600 7.5pt " + FONT + ";color:#5B6B85;";
  return `<style id="lapor-css">
#lapor{display:none}
@page{size:A4 portrait;margin:18mm 14mm 17mm 14mm;
  @top-left{content:"${cssStr(kiri)}";${kotak}vertical-align:bottom;padding-bottom:4mm}
  @top-right{content:"${cssStr(kanan)}";${kotak}vertical-align:bottom;text-align:right;padding-bottom:4mm}
  @bottom-left{content:"Dicetak ${cssStr(tgl)}";${kotak}vertical-align:top;padding-top:4mm}
  @bottom-right{content:"Halaman " counter(page) " dari " counter(pages);${kotak}vertical-align:top;text-align:right;padding-top:4mm}
}
@page :first{@top-left{content:none}@top-right{content:none}}
@media print{
  html,body{background:#fff!important;height:auto!important;overflow:visible!important;margin:0!important;padding:0!important}
  body>*:not(#lapor){display:none!important}
  #lapor{display:block;font-family:${FONT};font-size:9.5pt;line-height:1.45;color:#12264A;font-variant-numeric:tabular-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-rendering:geometricPrecision}
  #lapor *{all:revert;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #lapor h1,#lapor h2,#lapor h3,#lapor p{margin:0;padding:0;font-weight:inherit;font-size:inherit;line-height:inherit}
  #lapor b,#lapor strong{font-weight:700}
  #lapor .lp-pg{break-before:page}
  #lapor .lp-head{display:flex;justify-content:space-between;align-items:center;gap:6mm;padding-bottom:4mm;border-bottom:2pt solid #1D4ED8}
  #lapor .lp-id{display:flex;align-items:center;gap:3.5mm}
  #lapor .lp-logo{display:block;height:14mm;width:auto;max-width:30mm;object-fit:contain}
  #lapor .lp-org{display:block;font-size:11pt;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#12264A}
  #lapor .lp-ev{display:block;font-size:8.5pt;font-weight:500;color:#5B6B85}
  #lapor .lp-badge{display:inline-block;padding:1.2mm 3.5mm;border-radius:10mm;font-size:8pt;font-weight:700;letter-spacing:.04em;text-transform:uppercase;border:1pt solid}
  #lapor .lp-final{background:#E6F6EC;color:#14632F;border-color:#8FD1A8}
  #lapor .lp-sem{background:#FFF3D6;color:#7A4B00;border-color:#EBBF5C}
  #lapor .lp-title{display:block;margin-top:7mm;font-size:24pt;font-weight:800;letter-spacing:-.01em;line-height:1.15;color:#12264A}
  #lapor .lp-sub{display:block;margin-top:1.5mm;font-size:10pt;font-weight:500;color:#5B6B85}
  #lapor .lp-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:6mm 0 5mm}
  #lapor .lp-stat{border:.75pt solid #D5DDEA;border-top:1.5pt solid #1D4ED8;border-radius:1.5mm;padding:2.5mm 3mm;break-inside:avoid}
  #lapor .lp-stat b{display:block;font-size:16pt;font-weight:800;line-height:1.1;color:#1D4ED8}
  #lapor .lp-stat span{display:block;margin-top:.5mm;font-size:7.5pt;font-weight:600;color:#5B6B85}
  #lapor .lp-pod{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:0 0 6mm}
  #lapor .lp-pc{border:1pt solid;border-radius:1.5mm;padding:2.5mm 3mm;text-align:center;break-inside:avoid}
  #lapor .lp-pc small{display:block;font-size:7.5pt;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
  #lapor .lp-pc b{display:block;font-size:19pt;font-weight:800;line-height:1.15}
  #lapor .lp-pc span{display:block;font-size:8pt;font-weight:500;color:#475A7A}
  #lapor .lp-r1{background:#FFF6D6;border-color:#E2B100}#lapor .lp-r1 small{color:#7A5A00}
  #lapor .lp-r2{background:#F0F3F8;border-color:#9AA7BC}#lapor .lp-r2 small{color:#4A5870}
  #lapor .lp-r3{background:#FBEBDF;border-color:#C98254}#lapor .lp-r3 small{color:#7A4220}
  #lapor .lp-sec{display:block;margin:0 0 2.5mm;font-size:11pt;font-weight:700;color:#12264A;break-after:avoid}
  #lapor .lp-lg{display:flex;flex-wrap:wrap;gap:1mm 5mm;margin:0 0 2.5mm;font-size:8pt;font-weight:600;color:#475A7A;break-after:avoid}
  #lapor .lp-lg i{display:inline-block;width:2.4mm;height:2.4mm;border-radius:.5mm;margin-right:1.5mm;vertical-align:-.2mm}
  #lapor table{width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0}
  #lapor thead{display:table-header-group}
  #lapor tfoot{display:table-footer-group}
  #lapor tr{break-inside:avoid;page-break-inside:avoid}
  #lapor th{padding:1.8mm 2mm;background:#EEF2F9;color:#12264A;font-size:8pt;font-weight:700;text-align:left;vertical-align:bottom;border-bottom:1.25pt solid #12264A}
  #lapor td{padding:1.5mm 2mm;font-size:8.8pt;vertical-align:top;border-bottom:.5pt solid #DCE3EE;overflow-wrap:anywhere}
  #lapor tbody tr:nth-child(even) td{background:#F6F8FC}
  #lapor .lp-kc tbody tr:last-child td{border-bottom:0}
  #lapor .n{text-align:center}
  #lapor .lp-rt td{vertical-align:middle;padding-top:1.7mm;padding-bottom:1.7mm}
  #lapor .lp-top td{font-weight:600}
  #lapor .lp-no{display:inline-block;min-width:5.5mm;padding:.3mm 0;border-radius:1mm;text-align:center;font-weight:800;background:#E0EAFF;color:#1D4ED8}
  #lapor .lp-bar{display:flex;height:2.6mm;border-radius:1.3mm;background:#E6ECF6;overflow:hidden}
  #lapor .lp-bar i{display:block;height:100%}
  #lapor .lp-ft{margin-top:4mm;font-size:8pt;line-height:1.5;color:#5B6B85}
  #lapor .lp-kh{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;padding-bottom:3mm;margin-bottom:4mm;border-bottom:2pt solid #1D4ED8;break-after:avoid}
  #lapor .lp-kh h2{display:block;font-size:22pt;font-weight:800;line-height:1.1;letter-spacing:-.01em}
  #lapor .lp-kh small{display:block;margin-top:1mm;font-size:8.5pt;font-weight:500;color:#5B6B85}
  #lapor .lp-kr{display:flex;gap:3mm}
  #lapor .lp-kr div{min-width:27mm;border:.75pt solid #D5DDEA;border-radius:1.5mm;padding:1.8mm 3mm;text-align:center}
  #lapor .lp-kr b{display:block;font-size:14pt;font-weight:800;line-height:1.15;color:#1D4ED8}
  #lapor .lp-kr span{display:block;font-size:7.5pt;font-weight:600;color:#5B6B85}
  #lapor .lp-kc{break-inside:avoid;margin:0 0 3.5mm;border:.75pt solid #D5DDEA;border-left:1.6mm solid var(--c);border-radius:1.5mm;padding:2.2mm 3mm 1mm}
  #lapor .lp-kc-h{display:flex;justify-content:space-between;align-items:baseline;gap:4mm;margin-bottom:1.2mm;break-after:avoid}
  #lapor .lp-kc-h b{font-size:10.5pt;font-weight:700}
  #lapor .lp-kc-h span{font-size:8.5pt;font-weight:600;color:#475A7A}
  #lapor .lp-nt{white-space:pre-wrap;font-size:8.3pt;line-height:1.4;color:#2B3B57}
  #lapor .lp-man{display:block;margin-top:.8mm;font-size:8.3pt;font-style:italic;color:#2B3B57}
  #lapor .lp-man b{font-style:normal}
  #lapor .lp-un{display:block;margin-top:.6mm;font-size:7.5pt;font-weight:600;color:#9A5B00}
  #lapor .lp-kosong{padding:1mm 0 2mm;font-size:8.5pt;color:#5B6B85}
  #lapor .lp-sk{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:6mm;align-items:start}
  #lapor .lp-sk>div{break-inside:avoid}
  #lapor .lp-ttd{display:grid;grid-template-columns:1fr 1fr;gap:22mm;margin-top:16mm;break-inside:avoid;text-align:center}
  #lapor .lp-ttd div{padding-bottom:0}
  #lapor .lp-ttd span{display:block;height:24mm;border-bottom:.75pt solid #12264A}
  #lapor .lp-ttd small{display:block;margin-top:1.2mm;font-size:8pt;color:#5B6B85}
}
</style>`;
}

const legend = () => `<div class="lp-lg">${KEYS.map(k => `<span><i style="background:${KRITERIA[k].warna.main}"></i>${esc(KRITERIA[k].nama)}</span>`).join("")}</div>`;

/* skala predikat diturunkan dari band() agar selalu sama dengan aplikasi */
function skalaPredikat() {
  const g = [];
  for (let s = MAXSKOR; s >= 0; s--) {
    const b = band(s), l = g[g.length - 1];
    if (l && l.b === b) l.min = s; else g.push({ b, max: s, min: s });
  }
  return g;
}

async function siapFont() {
  try {
    if (!document.fonts) return;
    await Promise.all([400, 500, 600, 700, 800].map(w => document.fonts.load(`${w} 10pt Inter`, "Aa1·–")));
    await document.fonts.ready;
  } catch (e) { /* pakai font cadangan */ }
}

export async function exportPdf() {
  const juri = (await dbOnce("juri")) || {}, nilai = (await dbOnce("nilai")) || {};
  const rows = entries(juri, nilai), R = rekap(juri, nilai), st = stats(juri, nilai), S = urutkan(R, "rank");
  const L = cfg(), maks = MAXSKOR * KEYS.length, now = new Date();
  const tgl = now.toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
  const final = st.kelasLengkap === KELAS.length && st.open === 0;
  const status = final ? "Final" : "Sementara";
  const top = S.filter(r => typeof r.rank === "number" && r.rank <= 3).slice(0, 3);
  const lebarKrit = 19;
  const bar = r => `<div class="lp-bar">${KEYS.map(k => `<i style="width:${((r.c[k] || 0) / maks) * 100}%;background:${KRITERIA[k].warna.main}"></i>`).join("")}</div>`;

  const kop = `<div class="lp-head"><div class="lp-id">${L.logo ? `<img class="lp-logo" id="lp-logo" alt="" src="${esc(L.logo)}">` : ""}
      <div>${L.lembaga ? `<span class="lp-org">${esc(L.lembaga)}</span>` : ""}${L.acara ? `<span class="lp-ev">${esc(L.acara)}</span>` : ""}</div></div>
    <span class="lp-badge ${final ? "lp-final" : "lp-sem"}">${status}</span></div>`;

  const hal1 = `${kop}
    <h1 class="lp-title">Laporan Penilaian Juri</h1>
    <p class="lp-sub">${L.acara ? esc(L.acara) + " · " : ""}Kelas ${KELAS[0]} sampai ${KELAS[KELAS.length - 1]} · ${esc(tgl)}</p>
    <div class="lp-stats"><div class="lp-stat"><b>${st.locked}/${st.expected}</b><span>nilai terkunci</span></div>
      <div class="lp-stat"><b>${st.kelasLengkap}/${KELAS.length}</b><span>kelas lengkap dinilai</span></div>
      <div class="lp-stat"><b>${st.juri}</b><span>juri terdaftar</span></div>
      <div class="lp-stat"><b>${st.open}</b><span>nilai belum dikunci</span></div></div>
    ${top.length ? `<div class="lp-pod">${top.map(r => `<div class="lp-pc lp-r${r.rank}"><small>Peringkat ${r.rank}</small><b>${r.kelas}</b><span>Total ${f1(r.total)} dari ${maks}</span></div>`).join("")}</div>` : ""}
    <h3 class="lp-sec">Peringkat keseluruhan</h3>${legend()}
    <table><colgroup><col style="width:9mm"><col style="width:14mm">${KEYS.map(() => `<col style="width:${lebarKrit}mm">`).join("")}<col style="width:16mm"><col><col style="width:20mm"></colgroup>
    <thead><tr><th class="n">No</th><th>Kelas</th>${KEYS.map(k => `<th class="n">${esc(KRITERIA[k].pendek)}</th>`).join("")}<th class="n">Total</th><th>Komposisi</th><th class="n">Nilai masuk</th></tr></thead><tbody>
    ${S.map(r => `<tr class="lp-rt ${typeof r.rank === "number" && r.rank <= 3 ? "lp-top" : ""}"><td class="n"><span class="lp-no">${r.rank}</span></td><td><b>${r.kelas}</b></td>${KEYS.map(k => `<td class="n">${f1(r.c[k])}</td>`).join("")}<td class="n"><b>${f1(r.total)}</b></td><td>${bar(r)}</td><td class="n">${r.done}/${r.of}</td></tr>`).join("")}</tbody></table>
    <p class="lp-ft">Nilai per kriteria adalah rata-rata juri (hanya nilai terkunci), maksimal ${MAXSKOR}. Total maksimal ${maks}. Kelas dengan total sama berbagi peringkat.${final ? "" : " Peringkat masih sementara karena belum semua nilai terkunci."}</p>`;

  const detail = KELAS.map(k => {
    const r = R.find(x => x.kelas === k);
    return `<section class="lp-pg"><div class="lp-kh"><div><h2>Kelas ${k}</h2><small>Rincian nilai dan catatan juri</small></div>
      <div class="lp-kr"><div><b>${r.rank}</b><span>Peringkat</span></div><div><b>${f1(r.total)}</b><span>Total dari ${maks}</span></div></div></div>
    ${KEYS.map((c, i) => {
      const rs = rows.filter(x => x.kelas === k && x.kriteria === c);
      return `<div class="lp-kc" style="--c:${KRITERIA[c].warna.main}"><div class="lp-kc-h"><b>${esc(KRITERIA[c].nama)}</b><span>Kelas ${k} · Rata-rata ${f1(r.c[c])} · ${r.n[i]}/${MAXJURI} juri</span></div>
        ${rs.length ? `<table><colgroup><col style="width:33mm"><col style="width:12mm"><col style="width:29mm"><col></colgroup><thead><tr><th>Juri</th><th class="n">Nilai</th><th>Predikat</th><th>Catatan</th></tr></thead><tbody>${rs.map(x => `<tr><td>${esc(x.juri)}${x.locked ? "" : `<span class="lp-un">Belum dikunci</span>`}</td><td class="n"><b>${x.skor}</b></td><td>${esc(cap(band(x.skor)))}</td><td><div class="lp-nt">${esc(x.otomatis)}</div>${x.manual ? `<span class="lp-man"><b>Catatan juri:</b> ${esc(x.manual)}</span>` : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="lp-kosong">Belum ada nilai.</p>`}</div>`;
    }).join("")}</section>`;
  }).join("");

  const J = Object.entries(juri).map(([id, j]) => ({ id, ...j })).sort((a, b) => KEYS.indexOf(a.kriteria) - KEYS.indexOf(b.kriteria) || String(a.nama).localeCompare(String(b.nama), "id"));
  const akhir = `<section class="lp-pg"><h3 class="lp-sec">Daftar juri</h3>
    <table><colgroup><col style="width:10mm"><col><col style="width:48mm"><col style="width:28mm"></colgroup><thead><tr><th class="n">No</th><th>Nama</th><th>Kriteria</th><th class="n">Nilai terkunci</th></tr></thead><tbody>
    ${J.map((j, i) => `<tr><td class="n">${i + 1}</td><td>${esc(j.nama)}</td><td>${esc((KRITERIA[j.kriteria] || {}).nama)}</td><td class="n">${Object.values(nilai[j.id] || {}).filter(n => n && n.locked).length}/${KELAS.length}</td></tr>`).join("") || `<tr><td colspan="4">Belum ada juri.</td></tr>`}</tbody></table>
    <div class="lp-sk"><div><h3 class="lp-sec">Kriteria penilaian</h3><table><thead><tr><th>Kriteria</th><th>Yang dinilai</th></tr></thead><tbody>
      ${KEYS.map(k => `<tr><td><b>${esc(KRITERIA[k].nama)}</b></td><td>${esc(KRITERIA[k].desk)}</td></tr>`).join("")}</tbody></table></div>
      <div><h3 class="lp-sec">Skala predikat (nilai 0–${MAXSKOR})</h3><table><thead><tr><th>Predikat</th><th class="n">Rentang nilai</th></tr></thead><tbody>
      ${skalaPredikat().map(g => `<tr><td>${esc(cap(g.b))}</td><td class="n">${g.min === g.max ? g.max : g.min + "–" + g.max}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="lp-ttd"><div><span></span><small>Ketua panitia</small></div><div><span></span><small>Koordinator juri</small></div></div>
    <p class="lp-ft">Dokumen dihasilkan otomatis dari aplikasi Penilaian Juri pada ${esc(tgl)}.</p></section>`;

  const lama = document.getElementById("lapor-css"); if (lama) lama.remove();
  document.head.insertAdjacentHTML("beforeend", buatCss(tgl, status));
  const old = document.getElementById("lapor"); if (old) old.remove();
  const box = document.createElement("div"); box.id = "lapor"; box.innerHTML = hal1 + detail + akhir;
  document.body.appendChild(box);

  /* tunggu font dan logo siap supaya tertanam dan tidak terpotong saat dicetak */
  await siapFont();
  const logo = box.querySelector("#lp-logo");
  if (logo && logo.decode) { try { await logo.decode(); } catch (e) { logo.remove(); } }

  const t = document.title; document.title = "Laporan-Penilaian-" + (L.acara || "Juri").replace(/\s+/g, "-") + "-" + now.toISOString().slice(0, 10);
  window.addEventListener("afterprint", () => { box.remove(); document.title = t; }, { once: true });
  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
}
