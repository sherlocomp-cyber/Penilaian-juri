/* Laporan PDF: dibuat sebagai halaman cetak bergaya, lalu dicetak browser (Simpan sebagai PDF). */
import { KELAS, KEYS, KRITERIA, MAXSKOR, MAXJURI } from "./config.js";
import { dbOnce } from "./fb.js";
import { entries, rekap, stats, urutkan } from "./data.js";
import { esc, f1, fmtTime, band } from "./util.js";

const CSS = `<style id="lapor-css">
#lapor{display:none}
@media print{
  body>*:not(#lapor){display:none!important}
  #lapor{display:block;font-family:'Nunito',Arial,sans-serif;color:#10264A;font-size:11pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  @page{size:A4;margin:12mm}
}
#lapor h1,#lapor h2,#lapor h3{font-family:'Fredoka',Arial,sans-serif;margin:0}
#lapor .cov{background:linear-gradient(135deg,#1D4ED8,#0EA5E9);color:#fff;border-radius:14px;padding:22px 24px;margin-bottom:14px}
#lapor .cov h1{font-size:26pt}#lapor .cov p{margin:4px 0 0;font-weight:700}
#lapor .st{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
#lapor .st div{border:1.5px solid #D3E2F7;border-radius:10px;padding:8px 10px}
#lapor .st b{display:block;font-size:17pt;color:#1D4ED8;font-family:'Fredoka',Arial,sans-serif}
#lapor .st span{font-size:8.5pt;font-weight:700;color:#4A5F82}
#lapor .pod{display:flex;gap:8px;margin-bottom:14px}
#lapor .pod div{flex:1;border-radius:12px;padding:10px;text-align:center;background:#FFF4CC;border:1.5px solid #FFC400}
#lapor .pod b{display:block;font-size:20pt;font-family:'Fredoka',Arial,sans-serif}
#lapor table{width:100%;border-collapse:collapse;margin:8px 0 14px}
#lapor th{background:#E0EDFF;text-align:left;padding:6px;font-size:9.5pt}
#lapor td{padding:6px;border-bottom:1px solid #D3E2F7;vertical-align:top;font-size:10pt}
#lapor .n{text-align:center}
#lapor .bar{display:flex;height:9px;border-radius:5px;background:#E8F0FB;overflow:hidden;min-width:90px}
#lapor .bar i{display:block;height:100%}
#lapor .lg{display:flex;gap:12px;font-size:9pt;font-weight:700;margin-bottom:6px}
#lapor .lg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}
#lapor .pg{break-before:page}
#lapor .kh{display:flex;justify-content:space-between;align-items:center;background:#1D4ED8;color:#fff;border-radius:12px;padding:12px 16px;margin-bottom:10px}
#lapor .kh h2{font-size:22pt}
#lapor .kc{break-inside:avoid;border:1.5px solid #D3E2F7;border-left:7px solid var(--c);border-radius:10px;padding:8px 12px;margin-bottom:9px}
#lapor .kc h3{font-size:12pt;display:flex;justify-content:space-between}
#lapor .nt{white-space:pre-wrap;font-size:9.5pt;color:#334}
#lapor .ft{margin-top:10px;font-size:9pt;color:#4A5F82}
#lapor .ttd{display:flex;justify-content:space-around;margin-top:60px;text-align:center}
#lapor .ttd div{width:40%;border-top:1.5px solid #10264A;padding-top:4px}
</style>`;

const legend = () => `<div class="lg">${KEYS.map(k => `<span><i style="background:${KRITERIA[k].warna.main}"></i>${esc(KRITERIA[k].nama)}</span>`).join("")}</div>`;

export async function exportPdf() {
  const juri = (await dbOnce("juri")) || {}, nilai = (await dbOnce("nilai")) || {};
  const rows = entries(juri, nilai), R = rekap(juri, nilai), st = stats(juri, nilai), S = urutkan(R, "rank");
  const maks = MAXSKOR * KEYS.length, tgl = new Date().toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
  const bar = r => `<div class="bar">${KEYS.map(k => `<i style="width:${((r.c[k] || 0) / maks) * 100}%;background:${KRITERIA[k].warna.main}"></i>`).join("")}</div>`;
  const top = S.filter(r => typeof r.rank === "number" && r.rank <= 3);

  const hal1 = `<div class="cov"><h1>Laporan Penilaian Pentas Seni</h1><p>Kelas 1A sampai 6B · dicetak ${esc(tgl)}</p></div>
    <div class="st"><div><b>${st.locked}/${st.expected}</b><span>nilai terkunci</span></div><div><b>${st.kelasLengkap}/${KELAS.length}</b><span>kelas lengkap dinilai</span></div>
      <div><b>${st.juri}</b><span>juri terdaftar</span></div><div><b>${st.open}</b><span>nilai belum dikunci</span></div></div>
    ${top.length ? `<div class="pod">${top.map(r => `<div><span>Peringkat ${r.rank}</span><b>${r.kelas}</b><span>Total ${f1(r.total)} dari ${maks}</span></div>`).join("")}</div>` : ""}
    <h3>Peringkat keseluruhan</h3>${legend()}
    <table><thead><tr><th class="n">No</th><th>Kelas</th>${KEYS.map(k => `<th class="n">${esc(KRITERIA[k].pendek)}</th>`).join("")}<th class="n">Total</th><th>Komposisi</th><th class="n">Nilai masuk</th></tr></thead><tbody>
    ${S.map(r => `<tr><td class="n"><b>${r.rank}</b></td><td><b>${r.kelas}</b></td>${KEYS.map(k => `<td class="n">${f1(r.c[k])}</td>`).join("")}<td class="n"><b>${f1(r.total)}</b></td><td>${bar(r)}</td><td class="n">${r.done}/${r.of}</td></tr>`).join("")}</tbody></table>
    <p class="ft">Nilai per kriteria adalah rata-rata juri (hanya nilai terkunci), maksimal ${MAXSKOR}. Total maksimal ${maks}. Kelas dengan total sama berbagi peringkat. Kriteria: ${KEYS.map(k => `${esc(KRITERIA[k].nama)} (${esc(KRITERIA[k].desk)})`).join("; ")}.</p>`;

  const detail = KELAS.map(k => {
    const r = R.find(x => x.kelas === k);
    return `<div class="pg"><div class="kh"><h2>Kelas ${k}</h2><div style="text-align:right"><div>Peringkat <b>${r.rank}</b></div><div>Total <b>${f1(r.total)}</b> dari ${maks}</div></div></div>
    ${KEYS.map((c, i) => {
      const rs = rows.filter(x => x.kelas === k && x.kriteria === c);
      return `<div class="kc" style="--c:${KRITERIA[c].warna.main}"><h3><span>${esc(KRITERIA[c].nama)}</span><span>Rata-rata ${f1(r.c[c])} · ${r.n[i]}/${MAXJURI} juri</span></h3>
        ${rs.length ? `<table><thead><tr><th>Juri</th><th class="n">Nilai</th><th>Predikat</th><th>Catatan</th></tr></thead><tbody>${rs.map(x => `<tr><td>${esc(x.juri)}${x.locked ? "" : "<br><small>belum dikunci</small>"}</td><td class="n"><b>${x.skor}</b></td><td>${esc(band(x.skor))}</td><td class="nt">${esc(x.otomatis)}${x.manual ? "\nCatatan juri: " + esc(x.manual) : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="nt">Belum ada nilai.</p>`}</div>`;
    }).join("")}</div>`;
  }).join("");

  const J = Object.values(juri).sort((a, b) => KEYS.indexOf(a.kriteria) - KEYS.indexOf(b.kriteria));
  const akhir = `<div class="pg"><h3>Daftar juri</h3><table><thead><tr><th>Nama</th><th>Kriteria</th></tr></thead><tbody>
    ${J.map(j => `<tr><td>${esc(j.nama)}</td><td>${esc((KRITERIA[j.kriteria] || {}).nama)}</td></tr>`).join("") || `<tr><td colspan="2">Belum ada juri.</td></tr>`}</tbody></table>
    <p class="ft">Dokumen dihasilkan otomatis dari aplikasi Penilaian Juri pada ${esc(tgl)}.</p>
    <div class="ttd"><div>Ketua panitia</div><div>Koordinator juri</div></div></div>`;

  document.getElementById("lapor-css") || document.head.insertAdjacentHTML("beforeend", CSS);
  const old = document.getElementById("lapor"); if (old) old.remove();
  const box = document.createElement("div"); box.id = "lapor"; box.innerHTML = hal1 + detail + akhir;
  document.body.appendChild(box);
  const t = document.title; document.title = "Laporan-Penilaian-Pentas-Seni";
  window.addEventListener("afterprint", () => { box.remove(); document.title = t; }, { once: true });
  setTimeout(() => window.print(), 250);
}
