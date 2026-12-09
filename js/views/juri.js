import { go } from "../router.js";
import { S, clearSession, setSession, loadDrafts, saveDrafts } from "../store.js";
import { KRITERIA, MAXSKOR, PRESET } from "../config.js";
import { URUTAN as KELAS } from "../rundown.js";
import { listen, dbSet, TS } from "../fb.js";
import { $, esc, header, toast, confirmBox } from "../ui.js";
import { band } from "../util.js";

const sudah = k => !!(S.myScores[k] && S.myScores[k].locked);
/* kelas berikutnya yang belum dinilai menurut urutan rundown, mulai dari kelas sesudah yang sekarang */
const berikut = kelas => {
  const i = KELAS.indexOf(kelas), urut = [...KELAS.slice(i + 1), ...KELAS.slice(0, i)];
  return urut.find(k => !sudah(k)) || null;
};

/* ikon gambar sendiri, satu gaya garis */
const IKON = {
  naik: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  turun: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};
const getar = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* tidak didukung */ } };

/* tombol yang bisa ditahan untuk mengulang; Enter/Spasi lewat keyboard tetap satu langkah */
function tahan(btn, fn) {
  let t, i;
  const stop = () => { clearTimeout(t); clearInterval(i); };
  btn.onpointerdown = e => {
    if (btn.disabled) return;
    e.preventDefault(); fn();
    t = setTimeout(() => { i = setInterval(fn, 90); }, 420);
  };
  ["pointerup", "pointercancel", "pointerleave"].forEach(n => btn.addEventListener(n, stop));
  btn.onclick = e => { if (e.detail === 0) fn(); };
}

export function renderJuri(app) {
  const K = KRITERIA[S.session.k], w = K.warna;
  loadDrafts(S.session.id);
  app.innerHTML = `${header(esc(S.session.nama) + " · " + esc(K.nama), '<button class="out" id="lo">Keluar</button>')}
  <div class="wrap" style="--c:${w.main};--c-on:${w.on};--c-soft:${w.soft}">
    <div class="card tour" id="tur" hidden><h3>Cara menilai</h3>
      <ol><li>Pilih kelas yang sedang tampil, atau pakai panah ‹ ›.</li>
      <li>Ketuk Baik atau Kurang pada poin yang kamu lihat (boleh dilewati).</li>
      <li>Atur nilai 0–25 dengan − / + atau tombol Nilai cepat.</li>
      <li>Tekan Simpan final. Nilai terkunci dan hanya admin yang bisa membuka.</li></ol>
      <button class="btn sm" id="turok">Mengerti</button></div>
    <div class="card krit-head"><b>${esc(K.nama)}</b><div class="hint">${esc(K.desk)}</div>
      <div class="meter" id="mtr" role="progressbar" aria-label="Kelas yang sudah dinilai" aria-valuemin="0" aria-valuemax="${KELAS.length}"><i></i></div>
      <div class="hint" id="prog"></div></div>
    <details class="allcls" id="kd"><summary>Semua kelas · ketuk untuk melompat</summary>
      <div class="hint" style="margin:0 2px 8px">Urutan sesuai rundown.</div>
      <div class="grid" id="kg" style="margin-bottom:10px"></div></details>
    <div id="panel"></div>
  </div>`;
  $("#lo").onclick = () => { clearSession(); go("masuk"); };

  /* panduan singkat hanya tampil sekali per perangkat */
  try { if (!localStorage.getItem("juri_tur")) $("#tur").hidden = false; } catch (e) {}
  $("#turok").onclick = () => { try { localStorage.setItem("juri_tur", "1"); } catch (e) {} $("#tur").hidden = true; };

  /* data juri dipantau: bila admin menghapus akun atau mengganti kriteria, perangkat ini menyesuaikan sendiri */
  listen("juri/" + S.session.id, j => {
    if (j === null) { clearSession(); toast("Akun juri ini sudah dihapus admin."); go("masuk"); return; }
    if (j && j.kriteria && j.kriteria !== S.session.k && KRITERIA[j.kriteria]) {
      S.drafts = {}; saveDrafts(); /* draf lama memakai poin kriteria sebelumnya */
      setSession({ ...S.session, k: j.kriteria }); S.cur = null; S.myScores = {};
      toast("Admin mengganti kriteria kamu menjadi " + KRITERIA[j.kriteria].nama + ".");
      go("juri");
    }
  });

  listen("nilai/" + S.session.id, v => {
    S.myScores = v || {};
    /* pertama kali dibuka: langsung ke kelas pertama (menurut rundown) yang belum dinilai */
    if (!S.cur) S.cur = KELAS.find(k => !sudah(k)) || KELAS[0];
    paintGrid(); paintPanel();
  });
  paintGrid();
}

function paintGrid() {
  const g = $("#kg"); if (!g) return;
  const done = KELAS.filter(sudah).length;
  $("#prog").textContent = done === KELAS.length ? "Semua kelas sudah dinilai. Terima kasih!" : `Sudah dinilai ${done} dari ${KELAS.length} kelas`;
  const m = $("#mtr"); m.setAttribute("aria-valuenow", done); m.firstElementChild.style.width = (done / KELAS.length * 100) + "%";
  g.innerHTML = KELAS.map(k => {
    const n = S.myScores[k], d = S.drafts[k];
    const label = sudah(k) ? "Nilai " + n.skor : d && d.dirty ? "draf" : "belum";
    return `<button class="kls ${sudah(k) ? "done" : ""} ${S.cur === k ? "sel" : ""}" data-k="${k}" aria-pressed="${S.cur === k}"><b>${k}</b><span>${label}</span></button>`;
  }).join("");
  g.querySelectorAll(".kls").forEach(b => (b.onclick = () => {
    S.cur = b.dataset.k;
    const kd = $("#kd"); if (kd) kd.open = false;
    paintGrid(); paintPanel();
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
  const idx = KELAS.indexOf(kelas);
  const teksBand = () => "dari " + MAXSKOR + " · " + band(d.skor);
  p.innerHTML = `<div class="card">
    <div class="classbar">
      <button class="nav" id="pv" aria-label="Kelas sebelumnya" ${idx <= 0 ? "disabled" : ""}>‹</button>
      <div class="cn"><b>Kelas ${kelas}</b><small>${idx + 1} dari ${KELAS.length} menurut rundown</small></div>
      <button class="nav" id="nxt" aria-label="Kelas berikutnya" ${idx >= KELAS.length - 1 ? "disabled" : ""}>›</button>
    </div>
    ${locked ? `<div class="lockbar">Nilai sudah disimpan dan terkunci. Hubungi admin untuk membuka kunci.</div>
      <div class="score"><div class="num"><b>${d.skor}</b><span>${esc(teksBand())}</span></div></div>` : ""}
    <label>Yang kamu lihat (boleh dilewati)</label>
    <div class="hint" style="margin:-2px 0 8px">Ketuk Baik atau Kurang pada tiap poin. Ketuk lagi untuk membatalkan.</div>
    <div class="chips">${K.ind.map((x, i) => `<div class="ind" role="group" aria-label="${esc(x.l)}"><span class="nm">${esc(x.l)}</span>
      <button class="b ${d.ind[i] === "b" ? "on" : ""}" data-i="${i}" aria-pressed="${d.ind[i] === "b"}" aria-label="${esc(x.l)}: baik" ${dis}>Baik</button>
      <button class="k ${d.ind[i] === "k" ? "on" : ""}" data-i="${i}" aria-pressed="${d.ind[i] === "k"}" aria-label="${esc(x.l)}: kurang" ${dis}>Kurang</button></div>`).join("")}</div>
    ${locked ? "" : `<label>Nilai cepat</label>
    <div class="presets" role="group" aria-label="Nilai cepat">${PRESET.map(v => `<button data-v="${v}" aria-pressed="false">${v}</button>`).join("")}</div>
    <div class="hint" id="sg" style="margin-top:6px"></div>`}
    <label>Catatan otomatis <span class="hint">(dibuat dari tanda di atas)</span></label>
    <div class="autonote" id="an">${esc(autoText(d))}</div>
    <details class="more" ${d.manual ? "open" : ""}><summary>Tambah catatan sendiri (opsional)</summary>
      <textarea id="mnl" ${dis} placeholder="Tulis catatan tambahan…">${esc(d.manual)}</textarea></details>
    ${locked ? "" : `<div class="dock">
      <div class="score">
        <button class="arrow" id="dn" aria-label="Kurangi nilai">${IKON.turun}</button>
        <div class="num"><b id="sv">${d.skor}</b><span id="bd" role="status">${esc(teksBand())}</span></div>
        <button class="arrow" id="up" aria-label="Tambah nilai">${IKON.naik}</button>
      </div>
      <button class="btn spot" id="sv2">Simpan final · Kelas ${kelas}</button>
    </div>`}
  </div>`;

  /* pindah kelas dengan panah sebelumnya / berikutnya (berlaku juga untuk kelas yang sudah terkunci) */
  const pindah = k => { if (!k) return; S.cur = k; paintGrid(); paintPanel(); };
  $("#pv").onclick = () => pindah(KELAS[idx - 1]);
  $("#nxt").onclick = () => pindah(KELAS[idx + 1]);

  const marks = () => p.querySelectorAll(".presets button").forEach(b => {
    const on = +b.dataset.v === d.skor; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
  });
  marks();
  if (locked) return;

  const refresh = () => {
    d.dirty = true; saveDrafts();
    $("#sv").textContent = d.skor;
    $("#an").textContent = autoText(d); $("#bd").textContent = teksBand();
    $("#up").disabled = d.skor >= MAXSKOR; $("#dn").disabled = d.skor <= 0;
    marks(); paintGrid(); paintSaran();
  };
  const paintSaran = () => {
    const s = saran(d), e = $("#sg");
    if (!s) { e.textContent = "Tandai minimal 2 poin untuk melihat patokan nilai."; return; }
    e.innerHTML = `Patokan dari poin yang ditandai: ${s.b} Baik dari ${s.n} poin, kisaran <b>${s.lo}–${s.hi}</b>. <button class="btn sm ghost" id="pk" style="margin-left:6px">Pakai ${s.mid}</button>`;
    $("#pk").onclick = () => { d.skor = s.mid; getar(); refresh(); };
  };
  paintSaran();
  $("#up").disabled = d.skor >= MAXSKOR; $("#dn").disabled = d.skor <= 0;
  tahan($("#up"), () => { if (d.skor < MAXSKOR) { d.skor++; getar(); refresh(); } });
  tahan($("#dn"), () => { if (d.skor > 0) { d.skor--; getar(); refresh(); } });
  p.querySelectorAll(".presets button").forEach(b => (b.onclick = () => { d.skor = +b.dataset.v; getar(); refresh(); }));
  p.querySelectorAll(".ind button").forEach(b => (b.onclick = () => {
    const i = b.dataset.i, v = b.classList.contains("b") ? "b" : "k";
    if (d.ind[i] === v) delete d.ind[i]; else d.ind[i] = v;
    const row = b.parentElement;
    [["b", ".b"], ["k", ".k"]].forEach(([nilai, sel]) => {
      const t = row.querySelector(sel), on = d.ind[i] === nilai;
      t.classList.toggle("on", on); t.setAttribute("aria-pressed", on);
    });
    getar(); refresh();
  }));
  $("#mnl").oninput = e => { d.manual = e.target.value; d.dirty = true; saveDrafts(); };

  /* konfirmasi menampilkan ringkasan; bila juri belum menyentuh apa pun, ditanya ulang agar tidak terkunci tanpa sengaja */
  $("#sv2").onclick = () => {
    const tandai = Object.keys(d.ind).length;
    const polos = !d.dirty && !tandai && !d.manual.trim();
    const judul = polos ? `Nilai ${d.skor} belum diubah. Tetap simpan Kelas ${kelas}?` : `Simpan nilai Kelas ${kelas}?`;
    const pesan = (polos
      ? `Nilai <b>${d.skor}</b> belum kamu ubah dan belum ada poin yang ditandai. `
      : `Nilai <b>${d.skor}</b> (${esc(band(d.skor))}) · ${tandai} poin ditandai. `)
      + `Setelah disimpan, nilai terkunci dan hanya admin yang bisa membuka.`;
    confirmBox(judul, pesan, polos ? "Tetap simpan" : "Simpan final", async () => {
      const tombol = $("#sv2"); if (tombol) tombol.disabled = true;
      const kirim = dbSet(`nilai/${S.session.id}/${kelas}`, {
        skor: d.skor, ind: d.ind, otomatis: autoText(d), manual: d.manual.trim(),
        locked: true, juri: S.session.nama, kriteria: S.session.k, ts: TS
      });
      let lambat = false;
      try {
        /* tanpa internet, Firebase menunggu sambungan dan tidak menolak; beri kabar setelah 8 detik */
        const r = await Promise.race([kirim.then(() => "ok"), new Promise(res => setTimeout(() => res("lama"), 8000))]);
        lambat = r === "lama";
      } catch (x) {
        if ($("#sv2")) $("#sv2").disabled = false;
        return toast("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
      }
      delete S.drafts[kelas]; saveDrafts();
      if (lambat) {
        toast("Belum ada internet. Nilai terkirim otomatis saat tersambung, jangan tutup halaman.");
        kirim.then(() => toast("Nilai kelas " + kelas + " sudah terkirim")).catch(() => toast("Nilai kelas " + kelas + " gagal terkirim. Simpan ulang."));
      } else toast("Kelas " + kelas + " tersimpan" + (nx ? ". Lanjut ke " + nx : ""));
      if (nx) { S.cur = nx; paintGrid(); paintPanel(); $("#panel").scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
  };
}
