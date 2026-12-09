/* Layar besar untuk proyektor: peringkat live, hanya baca. Buka dengan ?layar=1
   Hanya admin: juri tidak boleh melihat nilai juri lain, jadi layar ini minta kode admin. */
import { KEYS, KRITERIA, MAXSKOR, ADMIN_CODE } from "../config.js";
import { S, setSession } from "../store.js";
import { listen } from "../fb.js";
import { $, esc } from "../ui.js";
import { rekap, stats, urutkan } from "../data.js";
import { f1 } from "../util.js";

const STYLE = `<style>
.lb{min-height:100vh;background:linear-gradient(160deg,#0B3A99,#0EA5E9);color:#fff;padding:2vmin 3vmin;font-family:'Nunito',sans-serif}
.lb h1{font-family:'Fredoka',sans-serif;font-size:clamp(1.6rem,4vmin,3rem);margin:0}
.lb .sub{font-weight:800;opacity:.92;font-size:clamp(1rem,2vmin,1.5rem);margin:.3vmin 0 2vmin}
.lb .lg{display:flex;gap:2vmin;flex-wrap:wrap;font-weight:800;font-size:clamp(.9rem,1.8vmin,1.3rem);margin-bottom:2vmin}
.lb .lg i{display:inline-block;width:1.6vmin;height:1.6vmin;border-radius:4px;margin-right:.8vmin;background:var(--c)}
.lb .list{display:grid;gap:1.4vmin;grid-template-columns:1fr}
@media(min-width:1000px){.lb .list{grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(6,auto)}}
.lb .r{display:grid;grid-template-columns:6vmin 7vmin 1fr 10vmin;gap:1.6vmin;align-items:center;background:#fff;color:#10264A;border-radius:2vmin;padding:1.4vmin 2vmin}
.lb .no{font-family:'Fredoka',sans-serif;font-size:clamp(1.4rem,3.4vmin,2.6rem);text-align:center;border-radius:1.4vmin}
.lb .r.t3 .no{background:#FFC400;color:#3B2A00}
.lb .kl{font-family:'Fredoka',sans-serif;font-size:clamp(1.4rem,3.4vmin,2.6rem)}
.lb .bar{display:flex;height:2.4vmin;border-radius:1.2vmin;background:#E8F0FB;overflow:hidden}
.lb .bar i{display:block;height:100%}
.lb .tot{text-align:right;font-family:'Fredoka',sans-serif;font-size:clamp(1.5rem,3.8vmin,2.9rem)}
.lb .foot{display:flex;justify-content:space-between;align-items:center;margin-top:2vmin;font-weight:800}
.lb a{color:#fff}
</style>`;

function gerbang(app) {
  app.innerHTML = `<div class="wrap"><div class="card"><h2>Layar besar (khusus admin)</h2>
    <p class="hint">Peringkat memuat nilai semua juri, jadi hanya admin yang boleh membukanya.</p>
    <label for="lc">Kode admin</label><input type="password" id="lc" autocomplete="off">
    <p class="err" id="le" hidden>Kode salah.</p><div style="height:12px"></div>
    <button class="btn" id="lg">Buka layar besar</button>
    <div style="height:8px"></div><a class="btn ghost" style="display:block;text-align:center;text-decoration:none" href="./">Kembali</a></div></div>`;
  const ok = () => {
    if ($("#lc").value.trim() === ADMIN_CODE) { setSession({ admin: true }); renderLayar(app); }
    else $("#le").hidden = false;
  };
  $("#lg").onclick = ok;
  $("#lc").onkeydown = e => { if (e.key === "Enter") ok(); };
}

export function renderLayar(app) {
  if (!(S.session && S.session.admin)) return gerbang(app);
  let J = {}, N = {};
  const paint = () => {
    const st = stats(J, N), R = urutkan(rekap(J, N), "rank"), maks = MAXSKOR * KEYS.length;
    app.innerHTML = `${STYLE}<div class="lb"><h1>Peringkat Pentas Seni</h1>
      <div class="sub">${st.locked} dari ${st.expected} nilai masuk · ${st.kelasLengkap} dari 12 kelas lengkap</div>
      <div class="lg">${KEYS.map(k => `<span style="--c:${KRITERIA[k].warna.main}"><i></i>${esc(KRITERIA[k].pendek)}</span>`).join("")}</div>
      <div class="list">${R.map(r => `<div class="r ${typeof r.rank === "number" && r.rank <= 3 ? "t3" : ""}">
        <div class="no">${r.rank}</div><div class="kl">${r.kelas}</div>
        <div class="bar">${KEYS.map(k => `<i style="width:${((r.c[k] || 0) / maks) * 100}%;background:${KRITERIA[k].warna.main}"></i>`).join("")}</div>
        <div class="tot">${f1(r.total)}</div></div>`).join("")}</div>
      <div class="foot"><span>Diperbarui otomatis</span><a href="./">Kembali ke aplikasi</a></div></div>`;
  };
  listen("juri", v => { J = v || {}; paint(); });
  listen("nilai", v => { N = v || {}; paint(); });
  paint();
}
