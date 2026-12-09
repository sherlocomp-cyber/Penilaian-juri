/* Urutan penampilan sesuai rundown (mulai 07.30). Ubah di sini jika rundown berubah.
   Kelas yang tidak ada di KELAS diabaikan, kelas yang lupa ditulis ditaruh di belakang. */
import { KELAS } from "./config.js";

const RUNDOWN = ["3A", "3B", "2B", "6B", "4B", "1B", "6A", "2A", "5A", "4A", "5B", "1A"];

export const URUTAN = [
  ...RUNDOWN.filter(k => KELAS.includes(k)),
  ...KELAS.filter(k => !RUNDOWN.includes(k))
];
