import { go } from "../router.js";
import { S, clearSession } from "../store.js";
import { KRITERIA, KELAS, MAXSKOR, PRESET } from "../config.js";
import { listen, dbSet, TS } from "../fb.js";
import { $, esc, header, toast, confirmBox } from "../ui.js";
import { band } from "../util.js";

const sudah = k => !!(S.myScores[k] && S.myScores[k].locked);
/* kelas berikutnya yang belum dinilai, mulai dari kelas sesudah yang sekarang */
const berikut = kelas => {
  const i = KELAS.indexOf(kelas), urut = [...KELAS.slice(i + 1), ...KELAS.slice(0, i)];
  return urut.find(k => !sudah(k)) || null;
};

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
  const done = KELAS.filter(sudah).length;
  $("#prog").textContent = done === KELAS.length ? "Semua kelas sudah dinilai. Terima kasih!" : `Sudah dinilai ${done} dari ${KELAS.length} kelas`;
  g.innerHTML = KELAS.map(k => {
    const n = S.myScores[k], d = S.drafts[k];
    const label = sudah(k) ? "Nilai " + n.skor : d && d.dirty ? "draf" : "belum";
    return `<button class="kls ${sudah(k) ? "done" : ""} ${S.cur === k ? "sel" : ""}" data-k="${k}"><b>${k}</b><span>${label}</span></button>`;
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

/* Catatan otomatis: predikat, kelebihan, hal yang perlu ditingkatkan, dan saran latihan. */
export function autoText(d) {
  const K = KRITERIA[S.session.k], baik = [], kurang = [], latih = [];
  K.ind.forEach((x, i) => {
    if (d.ind[i] === "b") baik.push(x.b);
    if (d.ind[i] === "k") { kurang.push(x.k); latih.push(x.l.toLowerCase()); }
  });
  let t = `${K.nama}: ${band(d.skor)} (${d.skor}/${MAXSKOR}).`;
  if (baik.length) t += `\nSudah baik: ${baik.join("; ")}.`;
  if (kurang.length) t += `\nPerlu ditingkatkan: ${kurang.join("; ")}.\nSaran: perbanyak latihan pada ${latih.join(", ")}.`;
  if (!baik.length && !kurang.length) t += `\nTandai poin di atas untuk melengkapi catatan.`;
  return t;
}

/* Patokan nilai dari perbandingan tanda Baik dan Kurang (keputusan akhir tetap di juri). */
const RENTANG = [[0.9, 23, 25], [0.7, 20, 22], [0.5, 18, 20], [0.3, 15, 17], [0, 10, 14]];
function saran(d) {
  const v = Object.values(d.ind), b = v.filter(x => x === "b").length;
  if (v.length < 2) return null;
  const r = b / v.length, [, lo, hi] = RENTANG.find(x => r >= x[0]);
  return { b, n: v.length, lo, hi, mid: Math.round((lo + hi) / 2) };
}

function paintPanel() {
  const p = $("#panel"); if (!p || !S.cur) return;
  const kelas = S.cur, K = KRITERIA[S.session.k];
  const locked = sudah(kelas), d = getDraft(kelas), nx = berikut(kelas);
  const dis = locked ? "disabled" : "";
  p.innerHTML = `<div class="card">
    <div class="phead"><b>Kelas ${kelas}</b><span id="ps">${d.skor}</span></div>
    ${locked ? `<div class="lockbar">Nilai sudah disimpan dan terkunci. Hubungi admin untuk membuka kunci.</div>` : ""}
    <div class="score">
      <button class="arrow" id="dn" aria-label="Kurangi nilai" ${dis}>▼</button>
      <div class="num"><b id="sv">${d.skor}</b><span>dari ${MAXSKOR}</span></div>
      <button class="arrow" id="up" aria-label="Tambah nilai" ${dis}>▲</button>
    </div>
    <div class="band" id="bd">${esc(band(d.skor))}</div>
    <div class="presets" aria-label="Nilai cepat">${PRESET.map(v => `<button data-v="${v}" ${dis}>${v}</button>`).join("")}</div>
    <label>Tandai yang terlihat (boleh dilewati)</label>
    <div class="chips">${K.ind.map((x, i) => `<div class="ind"><span class="nm">${esc(x.l)}</span>
      <button class="b ${d.ind[i] === "b" ? "on" : ""}" data-i="${i}" ${dis}>Baik</button>
      <button class="k ${d.ind[i] === "k" ? "on" : ""}" data-i="${i}" ${dis}>Kurang</button></div>`).join("")}</div>
    <div class="hint" id="sg" style="margin-top:8px"></div>
    <label>Catatan otomatis</label>
    <div class="autonote" id="an">${esc(autoText(d))}</div>
    <details class="more" ${d.manual ? "open" : ""}><summary>Tambah catatan sendiri (opsional)</summary>
      <textarea id="mnl" ${dis} placeholder="Tulis catatan tambahan…">${esc(d.manual)}</textarea></details>
    ${locked ? "" : `<div class="savebar"><button class="btn spot" id="sv2">Simpan${nx ? " dan lanjut ke " + nx : " dan kunci nilai"}</button></div>`}
  </div>`;
  const marks = () => p.querySelectorAll(".presets button").forEach(b => b.classList.toggle("on", +b.dataset.v === d.skor));
  marks();
  if (locked) return;

  const refresh = () => {
    d.dirty = true;
    $("#sv").textContent = d.skor; $("#ps").textContent = d.skor;
    $("#an").textContent = autoText(d); $("#bd").textContent = band(d.skor);
    $("#up").disabled = d.skor >= MAXSKOR; $("#dn").disabled = d.skor <= 0;
    marks(); paintGrid(); paintSaran();
  };
  const paintSaran = () => {
    const s = saran(d), e = $("#sg");
    if (!s) { e.textContent = "Tandai minimal 2 poin untuk melihat patokan nilai."; return; }
    e.innerHTML = `Patokan: ${s.b} Baik dari ${s.n} poin, kisaran <b>${s.lo}–${s.hi}</b>. <button class="btn sm ghost" id="pk" style="margin-left:6px">Pakai ${s.mid}</button>`;
    $("#pk").onclick = () => { d.skor = s.mid; refresh(); };
  };
  paintSaran();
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
        toast("Kelas " + kelas + " tersimpan" + (nx ? ". Lanjut ke " + nx : ""));
        if (nx) { S.cur = nx; paintGrid(); paintPanel(); $("#panel").scrollIntoView({ behavior: "smooth", block: "start" }); }
      } catch (x) { toast("Gagal menyimpan. Periksa koneksi."); }
    });
}
