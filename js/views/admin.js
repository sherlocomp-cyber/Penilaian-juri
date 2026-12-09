import { go } from "../router.js";
import { S, clearSession } from "../store.js";
import { KELAS, KEYS, KRITERIA, MAXJURI, MAXJURI_TOTAL, MAXSKOR } from "../config.js";
import { listen, dbSet, dbRemove, dbTx } from "../fb.js";
import { $, esc, header, toast, confirmBox } from "../ui.js";
import { entries, rekap, sortEntries, stats, urutkan } from "../data.js";
import { exportDetail, exportRekap } from "../export.js";
import { f1, fmtTime, hashPin } from "../util.js";

const A = S.admin;
let tunda = false; /* ada pembaruan realtime yang ditahan karena admin sedang memakai dropdown/isian */

export function renderAdmin(app) {
  tunda = false;
  app.innerHTML = `${header("Panel admin", '<button class="out" id="lo">Keluar</button>')}
  <div class="wrap wide">
    <div class="tabs" id="tb" role="tablist">
      <button role="tab" data-t="ringkasan">Ringkasan</button><button role="tab" data-t="rekap">Peringkat</button><button role="tab" data-t="detail">Detail nilai</button>
      <button role="tab" data-t="juri">Daftar juri</button><button role="tab" data-t="export">Ekspor</button>
    </div><div id="ab" role="tabpanel"></div></div>`;
  $("#lo").onclick = () => { clearSession(); go("masuk"); };
  $("#tb").querySelectorAll("button").forEach(b => (b.onclick = () => { A.tab = b.dataset.t; paint(true, true); }));
  /* pembaruan yang tertahan digambar setelah admin selesai memakai dropdown/isian */
  $("#ab").addEventListener("focusout", () => { if (tunda) { tunda = false; setTimeout(() => paint(true), 0); } });
  listen("juri", v => { A.juri = v || {}; paint(); });
  listen("nilai", v => { A.nilai = v || {}; paint(); });
}

/* paksa = gambar sekarang walau ada isian aktif; awal = tab baru dibuka (tidak mempertahankan posisi gulir) */
function paint(paksa, awal) {
  const b = $("#ab"); if (!b) return;
  const f = document.activeElement;
  if (!paksa && f && b.contains(f) && /^(SELECT|INPUT|TEXTAREA)$/.test(f.tagName)) { tunda = true; return; }
  tunda = false;
  const y = window.scrollY, sc = b.querySelector(".scroll"), sl = sc ? sc.scrollLeft : 0;
  $("#tb").querySelectorAll("button").forEach(x => {
    const on = x.dataset.t === (A.tab || "ringkasan");
    x.classList.toggle("on", on); x.setAttribute("aria-selected", on);
  });
  ({ ringkasan: tabRingkasan, rekap: tabRekap, detail: tabDetail, juri: tabJuri, export: tabExport }[A.tab] || tabRingkasan)(b);
  if (!awal) { window.scrollTo(0, y); const s2 = b.querySelector(".scroll"); if (s2) s2.scrollLeft = sl; }
}

/* dialog PIN baru, menggantikan prompt() bawaan browser */
function dialogPin(nama, simpan) {
  const m = document.createElement("div");
  m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="box"><h3>Reset PIN</h3><p class="hint" style="margin:2px 0 0">${esc(nama)}</p>
    <label for="np">PIN baru (4 angka)</label>
    <input type="password" id="np" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off">
    <p class="err" id="ne" role="alert" hidden>PIN harus 4 angka.</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="nx">Batal</button><button class="btn" id="ny">Simpan</button></div></div>`;
  document.body.appendChild(m);
  const tutup = () => m.remove(), inp = m.querySelector("#np");
  const ok = () => {
    const v = inp.value.trim();
    if (!/^\d{4}$/.test(v)) { m.querySelector("#ne").hidden = false; return inp.focus(); }
    tutup(); simpan(v);
  };
  m.querySelector("#nx").onclick = tutup;
  m.querySelector("#ny").onclick = ok;
  m.onclick = e => { if (e.target === m) tutup(); };
  inp.onkeydown = e => { if (e.key === "Enter") ok(); if (e.key === "Escape") tutup(); };
  inp.focus();
}

/* dialog ganti kriteria juri: hanya kriteria yang belum penuh yang bisa dipilih */
function dialogKriteria(j, simpan) {
  const hitung = k => Object.values(A.juri).filter(x => x && x.kriteria === k).length;
  const opsi = KEYS.filter(k => k !== j.kriteria);
  const m = document.createElement("div");
  m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="box"><h3>Ganti kriteria</h3>
    <p class="hint" style="margin:2px 0 0">${esc(j.nama)} · sekarang ${esc((KRITERIA[j.kriteria] || {}).nama)}</p>
    <label for="nk">Kriteria baru</label>
    <select id="nk">${opsi.map(k => { const n = hitung(k), penuh = n >= MAXJURI;
      return `<option value="${k}" ${penuh ? "disabled" : ""}>${esc(KRITERIA[k].nama)} (${n}/${MAXJURI}${penuh ? ", penuh" : ""})</option>`; }).join("")}</select>
    <p class="hint">Hanya bisa untuk juri yang belum punya nilai. Perangkat juri menyesuaikan otomatis.</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="kx">Batal</button><button class="btn" id="ky">Ganti</button></div></div>`;
  document.body.appendChild(m);
  const tutup = () => m.remove();
  m.querySelector("#kx").onclick = tutup;
  m.querySelector("#ky").onclick = () => {
    const v = m.querySelector("#nk").value;
    if (!v) return toast("Semua kriteria lain sudah penuh.");
    tutup(); simpan(v);
  };
  m.onclick = e => { if (e.target === m) tutup(); };
}

/* tombol Kunci / Buka kunci per nilai, dipakai di tab Ringkasan dan Detail */
function pasangKunci(b) {
  b.querySelectorAll("[data-u]").forEach(x => (x.onclick = () => {
    const [j, k] = x.dataset.u.split("|");
    confirmBox("Buka kunci?", `Juri bisa mengubah nilai kelas ${k} lalu menyimpan ulang.`, "Buka kunci",
      () => dbSet(`nilai/${j}/${k}/locked`, false).then(() => toast("Kunci dibuka")).catch(() => toast("Gagal. Lihat log debug.")));
  }));
  b.querySelectorAll("[data-l]").forEach(x => (x.onclick = () => {
    const [j, k] = x.dataset.l.split("|");
    confirmBox("Kunci nilai?", `Nilai kelas ${k} akan dikunci dan juri tidak bisa mengubahnya lagi.`, "Kunci",
      () => dbSet(`nilai/${j}/${k}/locked`, true).then(() => toast("Dikunci")).catch(() => toast("Gagal. Lihat log debug.")));
  }));
}

function tabRingkasan(b) {
  const st = stats(A.juri, A.nilai), rows = entries(A.juri, A.nilai);
  const persen = st.expected ? Math.round(st.locked / st.expected * 100) : 0;
  const warna = k => (KRITERIA[k] || { warna: { main: "#999" } }).warna.main;
  const J = Object.entries(A.juri).map(([id, j]) => ({ id, nama: j.nama, k: j.kriteria, n: st.perJuri[id] || 0 }))
    .sort((a, c) => a.n - c.n || String(a.nama).localeCompare(String(c.nama), "id"));
  const terbuka = rows.filter(r => !r.locked);
  const kurang = KEYS.map(k => [k, Object.values(A.juri).filter(j => j && j.kriteria === k).length]).filter(([, n]) => n < MAXJURI);
  const perlu = terbuka.length + kurang.length;
  b.innerHTML = `<div class="card"><div class="hero"><b>${st.locked}/${st.expected}</b><span class="hint">nilai sudah terkunci (${persen}%)</span></div>
    <div class="pbar" role="progressbar" aria-label="Nilai terkunci" aria-valuemin="0" aria-valuemax="${st.expected}" aria-valuenow="${st.locked}" style="margin:8px 0"><i style="width:${persen}%"></i></div>
    <div class="hint">${st.kelasLengkap} dari ${KELAS.length} kelas lengkap · ${st.juri}/${MAXJURI_TOTAL} juri terdaftar</div></div>
  <div class="card"><h3>Perlu perhatian</h3>
    ${perlu ? `${terbuka.map(r => `<div class="att"><span>Kelas <b>${r.kelas}</b> · ${esc(r.juri)}: nilai ${r.skor} belum dikunci</span><button class="btn sm ok" data-l="${r.jid}|${r.kelas}">Kunci</button></div>`).join("")}
      ${kurang.map(([k, n]) => `<div class="att"><span>${esc(KRITERIA[k].nama)} baru ${n} dari ${MAXJURI} juri</span><span class="pill warn">Kurang juri</span></div>`).join("")}`
      : `<p class="hint" style="margin:6px 0 0">Tidak ada yang perlu ditindak sekarang.</p>`}
  </div>
  <div class="card"><h3>Progres per juri</h3><p class="hint" style="margin:2px 0 6px">Yang paling sedikit menilai ada di atas.</p>
    ${J.length ? J.map(j => `<div class="pj"><i class="sw2" style="background:${warna(j.k)}"></i>
      <div class="pn">${esc(j.nama)}<small>${esc((KRITERIA[j.k] || {}).pendek || "")}${j.n === KELAS.length ? " · selesai" : ""}</small></div>
      <div class="pc">${j.n}/${KELAS.length}</div>
      <div class="pbar"><i style="width:${j.n / KELAS.length * 100}%;--pc:${warna(j.k)}"></i></div></div>`).join("")
      : `<div class="empty"><b>Belum ada juri terdaftar</b>Juri mendaftar sendiri lewat halaman masuk.</div>`}
  </div>`;
  pasangKunci(b);
}

function tabRekap(b) {
  const st = stats(A.juri, A.nilai), mode = A.mode || "rank";
  const R = urutkan(rekap(A.juri, A.nilai), mode), maks = MAXSKOR * KEYS.length;
  const final = st.kelasLengkap === KELAS.length;
  b.innerHTML = `<div class="stats">
    <div class="stat"><b>${st.locked}/${st.expected}</b><span>nilai sudah terkunci</span></div>
    <div class="stat"><b>${st.kelasLengkap}/${KELAS.length}</b><span>kelas lengkap dinilai</span></div>
    <div class="stat"><b>${st.juri}/${MAXJURI_TOTAL}</b><span>juri terdaftar</span></div>
    <div class="stat"><b>${st.open}</b><span>nilai terbuka (belum dikunci)</span></div></div>
  <div class="row" style="margin-bottom:10px"><span class="pill ${final ? "lock" : "warn"}">${final ? "Final" : "Sementara"}</span>
    <span class="hint">${final ? "Semua nilai sudah terkunci." : `Baru ${st.locked} dari ${st.expected} nilai masuk, peringkat masih bisa berubah.`}</span></div>
  <div class="seg"><button data-m="rank" class="${mode === "rank" ? "on" : ""}">Urut peringkat</button><button data-m="kelas" class="${mode === "kelas" ? "on" : ""}">Urut kelas</button></div>
  <div class="legend">${KEYS.map(k => `<span><i style="background:${KRITERIA[k].warna.main}"></i>${esc(KRITERIA[k].pendek)}</span>`).join("")}</div>
  ${R.map(r => `<div class="rk ${typeof r.rank === "number" && r.rank <= 3 ? "top3" : ""}">
    <div class="no">${r.rank}</div><div class="kl">${r.kelas}</div>
    <div><div class="bar">${KEYS.map(k => `<i title="${esc(KRITERIA[k].nama)} ${f1(r.c[k])}" style="width:${((r.c[k] || 0) / maks) * 100}%;background:${KRITERIA[k].warna.main}"></i>`).join("")}</div>
      <div class="hint">${KEYS.map(k => esc(KRITERIA[k].pendek) + " " + f1(r.c[k])).join(" · ")} · ${r.done}/${r.of} nilai</div></div>
    <div class="tot">${f1(r.total)}</div></div>`).join("")}
  <p class="hint">Nilai per kriteria = rata-rata juri (hanya nilai terkunci). Total maksimal ${maks}. Kelas dengan total sama berbagi peringkat.</p>`;
  b.querySelectorAll("[data-m]").forEach(x => (x.onclick = () => { A.mode = x.dataset.m; paint(true); }));
}

function tabDetail(b) {
  let rows = sortEntries(entries(A.juri, A.nilai));
  if (A.fk) rows = rows.filter(r => r.kelas === A.fk);
  if (A.ff) rows = rows.filter(r => r.kriteria === A.ff);
  b.innerHTML = `<div class="row filter">
    <select id="fk" aria-label="Filter kelas"><option value="">Semua kelas</option>${KELAS.map(k => `<option ${A.fk === k ? "selected" : ""}>${k}</option>`).join("")}</select>
    <select id="ff" aria-label="Filter kriteria"><option value="">Semua kriteria</option>${KEYS.map(k => `<option value="${k}" ${A.ff === k ? "selected" : ""}>${esc(KRITERIA[k].nama)}</option>`).join("")}</select>
    <span class="hint">${rows.length} nilai</span></div>
  <div class="scroll"><table class="cards"><thead><tr><th>Kelas</th><th>Kriteria</th><th>Juri</th><th class="n">Nilai</th><th>Status</th><th>Catatan</th><th></th></tr></thead><tbody>
  ${rows.length ? rows.map(r => `<tr><td data-th="Kelas"><b>${r.kelas}</b></td><td data-th="Kriteria">${esc((KRITERIA[r.kriteria] || {}).nama)}</td><td data-th="Juri">${esc(r.juri)}</td><td class="n" data-th="Nilai"><b>${r.skor}</b></td>
    <td data-th="Status"><span><span class="pill ${r.locked ? "lock" : "warn"}">${r.locked ? "Terkunci" : "Terbuka"}</span><div class="hint">${fmtTime(r.ts)}</div></span></td>
    <td data-th="Catatan" style="min-width:220px;white-space:pre-wrap">${esc(r.otomatis)}${r.manual ? "\n✎ " + esc(r.manual) : ""}</td>
    <td>${r.locked ? `<button class="btn sm ghost" data-u="${r.jid}|${r.kelas}">Buka kunci</button>` : `<button class="btn sm ok" data-l="${r.jid}|${r.kelas}">Kunci</button>`}</td></tr>`).join("")
    : `<tr><td colspan="7"><div class="empty"><b>${A.fk || A.ff ? "Tidak ada nilai yang cocok" : "Belum ada nilai masuk"}</b>${A.fk || A.ff ? "Ubah atau kosongkan filter di atas." : "Nilai muncul di sini begitu juri menyimpan."}</div></td></tr>`}
  </tbody></table></div>`;
  $("#fk").onchange = e => { A.fk = e.target.value; paint(true); };
  $("#ff").onchange = e => { A.ff = e.target.value; paint(true); };
  pasangKunci(b);
}

function tabJuri(b) {
  const J = Object.entries(A.juri);
  b.innerHTML = `<div class="row" style="margin-bottom:10px">${KEYS.map(k => {
    const n = J.filter(([, j]) => j.kriteria === k).length;
    return `<span class="pill ${n >= MAXJURI ? "lock" : "warn"}">${esc(KRITERIA[k].nama)}: ${n}/${MAXJURI}</span>`;
  }).join("")}</div>
  <div class="scroll"><table><thead><tr><th>Nama</th><th>Kriteria</th><th class="n">Dinilai</th><th></th></tr></thead><tbody>
  ${J.length ? J.map(([id, j]) => `<tr><td>${esc(j.nama)}</td><td><i style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:${(KRITERIA[j.kriteria] || { warna: { main: "#999" } }).warna.main}"></i>${esc((KRITERIA[j.kriteria] || {}).nama)}</td>
    <td class="n">${Object.values(A.nilai[id] || {}).filter(n => n.locked).length}/${KELAS.length}</td>
    <td><div class="row">${Object.keys(A.nilai[id] || {}).length ? "" : `<button class="btn sm ghost" data-k="${id}">Ganti kriteria</button>`}<button class="btn sm ghost" data-a="${id}">Buka semua kunci</button><button class="btn sm ghost" data-p="${id}">Reset PIN</button><button class="btn sm bad" data-d="${id}">Hapus</button></div></td></tr>`).join("")
    : `<tr><td colspan="4"><div class="empty"><b>Belum ada juri terdaftar</b>Juri mendaftar sendiri lewat halaman masuk.</div></td></tr>`}
  </tbody></table></div>`;
  b.querySelectorAll("[data-k]").forEach(x => (x.onclick = () => {
    const id = x.dataset.k, j = A.juri[id];
    dialogKriteria(j, async baru => {
      try {
        const tx = await dbTx("slot/" + baru, cur => {
          cur = cur || {};
          if (Object.keys(cur).length >= MAXJURI) return; // batalkan
          cur[id] = true; return cur;
        });
        if (!tx.committed) return toast("Kriteria itu sudah penuh.");
        try { await dbSet(`juri/${id}/kriteria`, baru); }
        catch (e) { try { await dbRemove(`slot/${baru}/${id}`); } catch (e2) { /* biarkan */ } throw e; }
        await dbRemove(`slot/${j.kriteria}/${id}`);
        toast("Kriteria diganti menjadi " + KRITERIA[baru].nama);
      } catch (e) { toast("Gagal mengganti kriteria. Lihat log debug."); }
    });
  }));
  b.querySelectorAll("[data-a]").forEach(x => (x.onclick = () => {
    const id = x.dataset.a, ks = Object.entries(A.nilai[id] || {}).filter(([, n]) => n.locked).map(([k]) => k);
    if (!ks.length) return toast("Tidak ada nilai terkunci");
    confirmBox("Buka semua kunci?", `<b>${esc(A.juri[id].nama)}</b>: ${ks.length} nilai akan dibuka sehingga bisa diubah lagi.`, "Buka semua", async () => {
      try { await Promise.all(ks.map(k => dbSet(`nilai/${id}/${k}/locked`, false))); toast(ks.length + " kunci dibuka"); }
      catch (e) { toast("Gagal. Lihat log debug."); }
    });
  }));
  b.querySelectorAll("[data-p]").forEach(x => (x.onclick = () => {
    const id = x.dataset.p;
    dialogPin(A.juri[id].nama, pin =>
      dbSet(`juri/${id}/pin`, hashPin(pin)).then(() => toast("PIN diganti")).catch(() => toast("Gagal. Lihat log debug.")));
  }));
  b.querySelectorAll("[data-d]").forEach(x => (x.onclick = () => {
    const id = x.dataset.d, j = A.juri[id];
    confirmBox("Hapus juri?", `<b>${esc(j.nama)}</b> dan seluruh nilainya akan dihapus. Slot kriteria dibuka kembali.`, "Hapus", async () => {
      try {
        await dbRemove(`slot/${j.kriteria}/${id}`); await dbRemove("nilai/" + id); await dbRemove("juri/" + id);
        toast("Juri dihapus");
      } catch (e) { toast("Gagal menghapus. Lihat log debug."); }
    }, true);
  }));
}

function tabExport(b) {
  b.innerHTML = `<div class="card"><h3>Ekspor hasil penilaian</h3>
    <p class="hint">File CSV dibuka langsung di Excel atau Google Sheets. Data terbaru diambil dari Firebase.</p>
    <div class="row"><button class="btn spot sm" id="e1">Ekspor detail semua juri</button><button class="btn sm" id="e2">Ekspor rekap per kelas</button></div></div>`;
  $("#e1").onclick = () => exportDetail().catch(() => toast("Ekspor gagal. Lihat log debug."));
  $("#e2").onclick = () => exportRekap().catch(() => toast("Ekspor gagal. Lihat log debug."));
}
