import { go } from "../router.js";
import { S, clearSession } from "../store.js";
import { KRITERIA, KELAS, MAXSKOR, PRESET } from "../config.js";
import { listen, dbSet, TS } from "../fb.js";
import { $, esc, header, toast, confirmBox } from "../ui.js";
import { band } from "../util.js";

export function renderJuri(app) {
  const K = KRITERIA[S.session.k], w = K.warna;
  app.innerHTML = `${header(esc(S.session.nama) + " · " + esc(K.nama), '<button class="out" id="lo">Keluar</button>')}
  <div class="wrap" style="--c:${w.main};--c-on:${w.on};--c-soft:${w.soft}">
    <div class="card krit-head"><b>${esc(K.nama)}</b><div class="hint">${esc(K.desk)}</div><div class="hint" id="prog"></div></div>
    <h3 style="margin:4px 2px 8px">Pilih kelas</h3>
    <div class="grid" id="kg"></div>
    <div id="panel" style="margin-top:16px"></div>
  </div>`;
  $("#lo").onclick = () => { clearSession(); go("masuk"); };
  listen("nilai/" + S.session.id, v => { S.myScores = v || {}; paintGrid(); if (S.cur) paintPanel(); });
  paintGrid();
}

function paintGrid() {
  const g = $("#kg"); if (!g) return;
  const done = KELAS.filter(k => S.myScores[k] && S.myScores[k].locked).length;
  $("#prog").textContent = `Sudah dinilai ${done} dari ${KELAS.length} kelas`;
  g.innerHTML = KELAS.map(k => {
    const n = S.myScores[k], d = S.drafts[k];
    const label = n && n.locked ? "Nilai " + n.skor : d && d.dirty ? "draf" : "belum";
    return `<button class="kls ${n && n.locked ? "done" : ""} ${S.cur === k ? "sel" : ""}" data-k="${k}"><b>${k}</b><span>${label}</span></button>`;
  }).join("");
  g.querySelectorAll(".kls").forEach(b => (b.onclick = () => {
    S.cur = b.dataset.k; paintGrid(); paintPanel();
    $("#panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

/* Draf: nilai terkunci dibaca langsung dari Firebase; selain itu pakai draf lokal. */
function getDraft(k) {
  const n = S.myScores[k];
  if (n && n.locked) return { skor: n.skor, ind: n.ind || {}, manual: n.manual || "" };
  if (!S.drafts[k]) S.drafts[k] = n
    ? { skor: n.skor, ind: { ...(n.ind || {}) }, manual: n.manual || "", dirty: false }
    : { skor: MAXSKOR, ind: {}, manual: "", dirty: false };
  return S.drafts[k];
}

export function autoText(d) {
  const K = KRITERIA[S.session.k], baik = [], kurang = [];
  K.ind.forEach((x, i) => { if (d.ind[i] === "b") baik.push(x.b); if (d.ind[i] === "k") kurang.push(x.k); });
  let t = `${K.nama}: ${band(d.skor)} (${d.skor}/${MAXSKOR}).`;
  if (baik.length) t += `\nSudah baik: ${baik.join("; ")}.`;
  if (kurang.length) t += `\nPerlu ditingkatkan: ${kurang.join("; ")}.`;
  if (!baik.length && !kurang.length) t += `\nTandai poin di atas untuk melengkapi catatan.`;
  return t;
}

function paintPanel() {
  const p = $("#panel"); if (!p || !S.cur) return;
  const kelas = S.cur, K = KRITERIA[S.session.k];
  const saved = S.myScores[kelas], locked = !!(saved && saved.locked), d = getDraft(kelas);
  const dis = locked ? "disabled" : "";
  p.innerHTML = `<div class="card">
    <h2>Kelas ${kelas}</h2>
    ${locked ? `<div class="lockbar">Nilai sudah disimpan dan terkunci. Hubungi admin untuk membuka kunci.</div>` : ""}
    <div class="score">
      <button class="arrow" id="dn" aria-label="Kurangi nilai" ${dis}>▼</button>
      <div class="num"><b id="sv">${d.skor}</b><span>dari ${MAXSKOR}</span></div>
      <button class="arrow" id="up" aria-label="Tambah nilai" ${dis}>▲</button>
    </div>
    <div class="band" id="bd">${esc(band(d.skor))}</div>
    <div class="presets" aria-label="Nilai cepat">${PRESET.map(v => `<button data-v="${v}" ${dis}>${v}</button>`).join("")}</div>
    <label>Pertimbangan penilaian</label>
    <div class="chips">${K.ind.map((x, i) => `<div class="ind"><span class="nm">${esc(x.l)}</span>
      <button class="b ${d.ind[i] === "b" ? "on" : ""}" data-i="${i}" ${dis}>Baik</button>
      <button class="k ${d.ind[i] === "k" ? "on" : ""}" data-i="${i}" ${dis}>Kurang</button></div>`).join("")}</div>
    <label>Catatan otomatis</label>
    <div class="autonote" id="an">${esc(autoText(d))}</div>
    <label for="mnl">Catatan manual (opsional)</label>
    <textarea id="mnl" ${dis} placeholder="Tulis catatan tambahan…">${esc(d.manual)}</textarea>
    ${locked ? "" : `<div class="savebar"><button class="btn spot" id="sv2">Simpan dan kunci nilai</button></div>`}
  </div>`;
  const marks = () => p.querySelectorAll(".presets button").forEach(b => b.classList.toggle("on", +b.dataset.v === d.skor));
  marks();
  if (locked) return;

  const refresh = () => {
    d.dirty = true;
    $("#sv").textContent = d.skor; $("#an").textContent = autoText(d); $("#bd").textContent = band(d.skor);
    $("#up").disabled = d.skor >= MAXSKOR; $("#dn").disabled = d.skor <= 0;
    marks(); paintGrid();
  };
  $("#up").disabled = d.skor >= MAXSKOR;
  $("#up").onclick = () => { if (d.skor < MAXSKOR) { d.skor++; refresh(); } };
  $("#dn").onclick = () => { if (d.skor > 0) { d.skor--; refresh(); } };
  p.querySelectorAll(".presets button").forEach(b => (b.onclick = () => { d.skor = +b.dataset.v; refresh(); }));
  p.querySelectorAll(".ind button").forEach(b => (b.onclick = () => {
    const i = b.dataset.i, v = b.classList.contains("b") ? "b" : "k";
    if (d.ind[i] === v) delete d.ind[i]; else d.ind[i] = v;
    const row = b.parentElement;
    row.querySelector(".b").classList.toggle("on", d.ind[i] === "b");
    row.querySelector(".k").classList.toggle("on", d.ind[i] === "k");
    refresh();
  }));
  $("#mnl").oninput = e => { d.manual = e.target.value; d.dirty = true; };
  $("#sv2").onclick = () => confirmBox("Simpan nilai kelas " + kelas + "?",
    `Nilai <b>${d.skor}</b> akan terkunci dan tidak bisa diubah kecuali admin membuka kunci.`, "Simpan", async () => {
      try {
        await dbSet(`nilai/${S.session.id}/${kelas}`, {
          skor: d.skor, ind: d.ind, otomatis: autoText(d), manual: d.manual.trim(),
          locked: true, juri: S.session.nama, kriteria: S.session.k, ts: TS
        });
        delete S.drafts[kelas];
        toast("Nilai kelas " + kelas + " tersimpan dan terkunci");
      } catch (x) { toast("Gagal menyimpan. Periksa koneksi."); }
    });
}
