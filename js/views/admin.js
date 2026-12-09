import { go } from "../router.js";
import { S, clearSession } from "../store.js";
import { KELAS, KEYS, KRITERIA, MAXJURI, MAXSKOR } from "../config.js";
import { listen, dbSet, dbRemove } from "../fb.js";
import { $, esc, header, toast, confirmBox } from "../ui.js";
import { entries, rekap, sortEntries } from "../data.js";
import { exportDetail, exportRekap } from "../export.js";
import { f1, fmtTime, hashPin } from "../util.js";

const A = S.admin;

export function renderAdmin(app) {
  app.innerHTML = `${header("Panel admin", '<button class="out" id="lo">Keluar</button>')}
  <div class="wrap wide">
    <div class="tabs" id="tb">
      <button data-t="rekap">Rekap kelas</button><button data-t="detail">Detail nilai</button>
      <button data-t="juri">Daftar juri</button><button data-t="export">Export</button>
    </div><div id="ab"></div></div>`;
  $("#lo").onclick = () => { clearSession(); go("masuk"); };
  $("#tb").querySelectorAll("button").forEach(b => (b.onclick = () => { A.tab = b.dataset.t; paint(); }));
  listen("juri", v => { A.juri = v || {}; paint(); });
  listen("nilai", v => { A.nilai = v || {}; paint(); });
}

function paint() {
  const b = $("#ab"); if (!b) return;
  $("#tb").querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.t === A.tab));
  ({ rekap: tabRekap, detail: tabDetail, juri: tabJuri, export: tabExport }[A.tab])(b);
}

function tabRekap(b) {
  const R = rekap(A.juri, A.nilai);
  b.innerHTML = `<p class="hint">Nilai per kriteria = rata-rata juri (hanya nilai terkunci). Total maksimal ${MAXSKOR * 4}.</p>
  <div class="scroll"><table><thead><tr><th>Kelas</th>${KEYS.map(k => `<th class="n">${esc(KRITERIA[k].nama)}</th>`).join("")}<th class="n">Total</th><th class="n">Peringkat</th></tr></thead><tbody>
  ${R.map(r => `<tr><td><b>${r.kelas}</b></td>${KEYS.map((k, i) => `<td class="n">${f1(r.c[k])}<div class="hint">${r.n[i]}/${MAXJURI} juri</div></td>`).join("")}<td class="n"><b>${f1(r.total)}</b></td><td class="n"><b>${r.rank}</b></td></tr>`).join("")}
  </tbody></table></div>`;
}

function tabDetail(b) {
  let rows = sortEntries(entries(A.juri, A.nilai));
  if (A.fk) rows = rows.filter(r => r.kelas === A.fk);
  if (A.ff) rows = rows.filter(r => r.kriteria === A.ff);
  b.innerHTML = `<div class="row" style="margin-bottom:10px">
    <select id="fk" style="width:auto"><option value="">Semua kelas</option>${KELAS.map(k => `<option ${A.fk === k ? "selected" : ""}>${k}</option>`).join("")}</select>
    <select id="ff" style="width:auto"><option value="">Semua kriteria</option>${KEYS.map(k => `<option value="${k}" ${A.ff === k ? "selected" : ""}>${esc(KRITERIA[k].nama)}</option>`).join("")}</select></div>
  <div class="scroll"><table><thead><tr><th>Kelas</th><th>Kriteria</th><th>Juri</th><th class="n">Nilai</th><th>Status</th><th>Catatan</th><th></th></tr></thead><tbody>
  ${rows.length ? rows.map(r => `<tr><td><b>${r.kelas}</b></td><td>${esc((KRITERIA[r.kriteria] || {}).nama)}</td><td>${esc(r.juri)}</td><td class="n"><b>${r.skor}</b></td>
    <td><span class="pill ${r.locked ? "lock" : "open"}">${r.locked ? "Terkunci" : "Terbuka"}</span><div class="hint">${fmtTime(r.ts)}</div></td>
    <td style="min-width:220px;white-space:pre-wrap">${esc(r.otomatis)}${r.manual ? "\n✎ " + esc(r.manual) : ""}</td>
    <td>${r.locked ? `<button class="btn sm ghost" data-u="${r.jid}|${r.kelas}">Buka kunci</button>` : `<button class="btn sm ok" data-l="${r.jid}|${r.kelas}">Kunci</button>`}</td></tr>`).join("")
    : `<tr><td colspan="7" class="hint">Belum ada nilai masuk.</td></tr>`}
  </tbody></table></div>`;
  $("#fk").onchange = e => { A.fk = e.target.value; paint(); };
  $("#ff").onchange = e => { A.ff = e.target.value; paint(); };
  b.querySelectorAll("[data-u]").forEach(x => (x.onclick = () => {
    const [j, k] = x.dataset.u.split("|");
    confirmBox("Buka kunci?", `Juri bisa mengubah nilai kelas ${k} lalu menyimpan ulang.`, "Buka kunci",
      () => dbSet(`nilai/${j}/${k}/locked`, false).then(() => toast("Kunci dibuka")).catch(() => toast("Gagal. Lihat log debug.")));
  }));
  b.querySelectorAll("[data-l]").forEach(x => (x.onclick = () => {
    const [j, k] = x.dataset.l.split("|");
    dbSet(`nilai/${j}/${k}/locked`, true).then(() => toast("Dikunci")).catch(() => toast("Gagal. Lihat log debug."));
  }));
}

function tabJuri(b) {
  const J = Object.entries(A.juri);
  b.innerHTML = `<div class="row" style="margin-bottom:10px">${KEYS.map(k => {
    const n = J.filter(([, j]) => j.kriteria === k).length;
    return `<span class="pill ${n >= MAXJURI ? "lock" : "open"}">${esc(KRITERIA[k].nama)}: ${n}/${MAXJURI}</span>`;
  }).join("")}</div>
  <div class="scroll"><table><thead><tr><th>Nama</th><th>Kriteria</th><th class="n">Dinilai</th><th></th></tr></thead><tbody>
  ${J.length ? J.map(([id, j]) => `<tr><td>${esc(j.nama)}</td><td>${esc((KRITERIA[j.kriteria] || {}).nama)}</td>
    <td class="n">${Object.values(A.nilai[id] || {}).filter(n => n.locked).length}/${KELAS.length}</td>
    <td><div class="row"><button class="btn sm ghost" data-p="${id}">Reset PIN</button><button class="btn sm bad" data-d="${id}">Hapus</button></div></td></tr>`).join("")
    : `<tr><td colspan="4" class="hint">Belum ada juri terdaftar.</td></tr>`}
  </tbody></table></div>`;
  b.querySelectorAll("[data-p]").forEach(x => (x.onclick = () => {
    const pin = prompt("PIN baru (4 angka):");
    if (pin === null) return;
    if (!/^\d{4}$/.test(pin.trim())) return toast("PIN harus 4 angka");
    dbSet(`juri/${x.dataset.p}/pin`, hashPin(pin.trim())).then(() => toast("PIN diganti")).catch(() => toast("Gagal. Lihat log debug."));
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
  b.innerHTML = `<div class="card"><h3>Export hasil penilaian</h3>
    <p class="hint">File CSV dibuka langsung di Excel atau Google Sheets. Data terbaru diambil dari Firebase.</p>
    <div class="row"><button class="btn spot sm" id="e1">Export detail semua juri</button><button class="btn sm" id="e2">Export rekap per kelas</button></div></div>`;
  $("#e1").onclick = () => exportDetail().catch(() => toast("Export gagal. Lihat log debug."));
  $("#e2").onclick = () => exportRekap().catch(() => toast("Export gagal. Lihat log debug."));
}
