/* Router sederhana: tiap halaman adalah fungsi render(app). Daftar di main.js. */
import { clearSubs } from "./fb.js";
import { log } from "./debug.js";
import { $, mountStatus } from "./ui.js";

const views = {};
export const registerView = (name, fn) => { views[name] = fn; };

export function go(name) {
  clearSubs();
  log("info", "navigasi → " + name);
  views[name]($("#app"));
  mountStatus();
  window.scrollTo(0, 0);
}
