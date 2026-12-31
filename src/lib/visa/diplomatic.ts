import "server-only";
import { KEY } from "../badge/plaque";
import { star } from "../badge/seal";
import { mix } from "../design/schema";
import { UPKEEP, upkeepStep, type Maintained } from "../maintainer";
import { compact } from "../passport";
import { hash, r2, rng } from "../rand";
import { rosette } from "../stamp/crest";
import { arcText, fonts, lineText } from "../stamp/glyphs";
import { esc, fit, FOIL } from "../stamp/render";
import { left, VISA, visaNumber } from "./render";

// The diplomatic visa, for people whose own projects merge other people's work.
// An embassy at night: every star is a contributor, every flag in front is one of
// the holder's projects, and the building grows with the class.

export type DiplomaticInput = { login: string; work: Maintained; sample?: boolean; uid?: string };

const NIGHT = "#1b0714", WINE = "#4a0c28", GOLD = "#e8c670", PALE = "#f6ead0";
const GROUND = 668, MID = 355;
/** Flags there is room for in front of the building. */
const MOST_FLAGS = 10;
/** The front, class by class: columns, half its width, its height, half the width and height of the wings, and what is on the roof. */
const FRONT: { columns: number; w: number; h: number; wing: number; wingH: number; dome: number; towers?: boolean }[] = [
  { columns: 4, w: 84, h: 92, wing: 0, wingH: 0, dome: 0 },
  { columns: 4, w: 84, h: 100, wing: 176, wingH: 72, dome: 0 },
  { columns: 6, w: 100, h: 112, wing: 218, wingH: 86, dome: 0.8 },
  { columns: 6, w: 104, h: 116, wing: 240, wingH: 94, dome: 1.1 },
  { columns: 8, w: 118, h: 120, wing: 262, wingH: 98, dome: 1.35, towers: true },
];

const n1 = (v: number) => v.toFixed(1);
const rect = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;

/** `solid` hides the sky behind it, `lines` are engraved, `lit` are the windows and the open door. */
function embassy(step: number) {
  const f = FRONT[step], base = GROUND - 18, top = base - f.h;
  let solid = "", lines = "", fine = "", lit = "";
  // steps up to the door
  for (let i = 0; i < 3; i++) { const w = f.w + 26 - i * 9; const s = rect(MID - w, GROUND - 6 * (i + 1), w * 2, 6); solid += s; lines += s; }
  if (f.wing) {
    const y = base - f.wingH;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? MID - f.wing : MID + f.w, w = f.wing - f.w;
      solid += rect(x0, y, w, f.wingH + 18);
      lines += rect(x0, y, w, f.wingH + 18) + rect(s < 0 ? x0 - 5 : x0, y - 7, w + 5, 7);
      solid += rect(s < 0 ? x0 - 5 : x0, y - 7, w + 5, 7);
      for (let q = 4; q < f.wingH + 14; q += 4.2) fine += `M${n1(x0)} ${n1(y + q)}h${n1(w)}`;
      const cols = Math.floor(w / 25), gap = w / cols;
      for (let c = 0; c < cols; c++) for (const [wy, wh] of [[y + 13, 23], [y + 49, f.wingH - 50]]) { const wx = x0 + gap * (c + 0.5) - 5.5; lit += `M${n1(wx)} ${n1(wy + wh)}V${n1(wy + 5.5)}a5.5 5.5 0 0 1 11 0V${n1(wy + wh)}Z`; }
      if (f.towers) {
        const tx = MID + s * (f.wing - 16), ty = y - 46;
        const t = `${rect(tx - 15, ty, 30, 40)}M${n1(tx - 18)} ${n1(ty)}h36a18 20 0 0 0 -36 0ZM${n1(tx)} ${n1(ty - 20)}v-16`;
        solid += t; lines += t;
        lit += `M${n1(tx - 5)} ${n1(ty + 30)}V${n1(ty + 14)}a5 5 0 0 1 10 0V${n1(ty + 30)}Z`;
      }
    }
  }
  const peak = 34, ent = 13;
  if (f.dome) {
    const r = 50 * f.dome, drum = 20 * f.dome, y = top - ent - peak * 0.62;
    const d = `${rect(MID - r * 0.92, y - drum, r * 1.84, drum + 20)}M${n1(MID - r)} ${n1(y - drum)}a${n1(r)} ${n1(r * 1.02)} 0 0 1 ${n1(r * 2)} 0Z`;
    solid += d; lines += d;
    for (const q of [-0.66, -0.33, 0, 0.33, 0.66]) fine += `M${n1(MID + q * r)} ${n1(y - drum)}Q${n1(MID + q * r * 0.9)} ${n1(y - drum - r * 0.72)} ${n1(MID)} ${n1(y - drum - r * 1.02)}`;
    for (let i = 0; i < 7; i++) lit += rect(MID - r * 0.78 + (i * r * 1.56) / 6 - 2.5, y - drum + 5, 5, drum * 0.55);
    const tip = y - drum - r * 1.02;
    lines += `M${MID - 7} ${n1(tip)}v-9h14v9M${MID} ${n1(tip - 9)}v-20`;
    lit += star(MID, tip - 33, 8);
  }
  // the portico: a pediment on columns, with the door open behind them
  const roof = `${rect(MID - f.w - 8, top - ent, f.w * 2 + 16, ent)}M${n1(MID - f.w - 12)} ${n1(top - ent)}L${MID} ${n1(top - ent - peak)}L${n1(MID + f.w + 12)} ${n1(top - ent)}Z`;
  solid += roof + rect(MID - f.w, top, f.w * 2, f.h);
  lines += `${roof}M${n1(MID - f.w + 14)} ${n1(top - ent - 5)}L${MID} ${n1(top - ent - peak + 8)}L${n1(MID + f.w - 14)} ${n1(top - ent - 5)}Z`;
  const span = (f.w * 2 - 14) / (f.columns - 1);
  for (let i = 0; i < f.columns; i++) {
    const x = MID - f.w + 7 + i * span;
    lines += rect(x - 6, top + 5, 12, f.h - 10) + rect(x - 9, top, 18, 5) + rect(x - 9, base - 5, 18, 5);
    fine += `M${n1(x - 2.4)} ${n1(top + 6)}V${n1(base - 6)}M${n1(x + 2.4)} ${n1(top + 6)}V${n1(base - 6)}`;
  }
  const dw = Math.min(15, span / 2 - 8);
  const door = `M${n1(MID - dw)} ${n1(base)}V${n1(top + 40)}a${n1(dw)} ${n1(dw)} 0 0 1 ${n1(dw * 2)} 0V${n1(base)}Z`;
  return { solid, lines, fine, lit, door, dw, medallion: [MID, top - ent - 12] as const };
}

/** How low a star may sit at x, so none is hidden: just above the roofs, or near the ground beside them. */
function horizon(step: number, x: number) {
  const f = FRONT[step], away = Math.abs(x - MID), roof = GROUND - 18 - f.h;
  if (away < 74 * f.dome) return roof - 66 - 72 * f.dome;
  if (away < f.w + 26) return roof - 60;
  if (away < f.wing + 22) return GROUND - f.wingH - (f.towers && away > f.wing - 46 ? 120 : 46);
  return GROUND - 100;
}

/** One star for every contributor. */
function sky(login: string, people: number, step: number) {
  const r = rng(hash(`${login}/sky`)), spots: [number, number][] = [];
  const apart = Math.min(46, 330 / Math.sqrt(people)), size = Math.max(2.6, Math.min(8.5, 40 / Math.sqrt(people)));
  for (let near = apart, tries = 0; spots.length < people; tries++) {
    if (tries > 60) { near *= 0.82; tries = 0; } // full at this distance: let them stand a little closer
    const x = 48 + r() * 614, low = horizon(step, x), y = 256 + r() * (low - 256);
    if (spots.some(([a, b]) => Math.hypot(a - x, b - y) < near)) continue;
    spots.push([x, y]);
    tries = 0;
  }
  return spots.map(([x, y]) => star(x, y, size * (0.75 + r() * 0.55))).join("");
}

/** A flag for each project, the one with the most contributors in front and highest. */
function flags(work: Maintained, step: number) {
  const list = work.projects.slice(0, MOST_FLAGS), most = list[0]?.people ?? 1, inner = FRONT[step].w + 44;
  let poles = "", cloth = "", trim = "";
  list.forEach((p, i) => {
    const s = i % 2 ? 1 : -1, place = i >> 1, x = MID + s * (inner + place * Math.min(50, (290 - inner) / 4)), h = 92 + 66 * Math.sqrt(p.people / most) - place * 4;
    const y = GROUND + 6 - h;
    poles += `M${n1(x)} ${GROUND + 8}V${n1(y)}`;
    cloth += `M${n1(x)} ${n1(y + 4)}c11 -7 20 7 34 1l-8 11l8 12c-14 6 -23 -8 -34 -1Z`;
    trim += star(x + 12, y + 15.5, 5);
  });
  return { poles, cloth, trim };
}

export function diplomaticBody(v: DiplomaticInput): string {
  const { login, work } = v, f = fonts, step = Math.max(0, upkeepStep(work)), more = work.complete ? "" : "+";
  const id = `dp${hash(login).toString(36)}${v.uid ?? ""}`, gold = `url(#${id}g)`, soft = mix(WINE, "#ffffff", 0.62);
  const e = embassy(step), fl = flags(work, step), seal = { x: 566, y: 148, r: 84 };
  const field = (label: string, value: string, x: number, y: number, w: number, big = 27) => {
    const val = fit(f.condensed, value, w, big, 13, 0.6);
    return `<path fill="${soft}" d="${left(f.sansBold, label, 13.5, x, y, 0.2)}"/><path fill="${PALE}" d="${left(f.condensed, val.text, val.size, x, y + 30, 0.6)}"/>`;
  };
  const title = fit(f.heavy, "DIPLOMATIC", 396, 100, 30, 0.5), cl = fit(f.heavy, UPKEEP[step].name.toUpperCase(), 560, 82, 34, 1);
  const motto = fit(f.sans, "Issued by the people who built with the holder", 414, 21, 13);
  const no = visaNumber("diplomatic", login);
  const mrz = (s: string) => (s.toUpperCase().replace(/[^A-Z0-9]+/g, "<") + "<".repeat(44)).slice(0, 40);
  let ground = "";
  for (let i = 0; i < 6; i++) ground += `M24 ${n1(GROUND + i * i)}H686`;
  for (let i = -7; i <= 7; i++) ground += `M${n1(MID + i * 22)} ${GROUND}L${n1(MID + i * 48)} ${GROUND + 26}`;

  return `<defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${NIGHT}"/><stop offset=".62" stop-color="${WINE}"/><stop offset="1" stop-color="#2a0a1c"/></linearGradient>
    <radialGradient id="${id}w" gradientUnits="userSpaceOnUse" cx="${MID}" cy="${GROUND}" r="360"><stop offset="0" stop-color="#ff9d5c" stop-opacity=".5"/><stop offset="1" stop-color="#ff9d5c" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf8f" stop-opacity=".5"/><stop offset="1" stop-color="#ffdf8f" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="710" y2="1000"><stop offset="0" stop-color="#ff8fd0"/><stop offset=".25" stop-color="#8fe3ff"/><stop offset=".5" stop-color="#baffa0"/><stop offset=".75" stop-color="#ffe08a"/><stop offset="1" stop-color="#b79bff"/></linearGradient>
    <clipPath id="${id}c"><rect x="24" y="24" width="662" height="952" rx="14"/></clipPath>
    <clipPath id="${id}k"><rect x="24" y="24" width="662" height="${GROUND - 24}"/></clipPath>
    ${FOIL(`${id}g`, 1, 0.4)}
  </defs>
  <rect width="710" height="1000" fill="url(#${id}b)"/>
  <path d="${rosette(`${login}/diplomatic`, seal.x, seal.y, 250, 12)}" fill="none" stroke="${GOLD}" stroke-width=".7" opacity=".24"/>
  <g clip-path="url(#${id}k)"><path d="${rosette(`${login}/arch`, MID, GROUND, 330, 14)}" fill="none" stroke="${GOLD}" stroke-width=".7" opacity=".13"/><circle cx="${MID}" cy="${GROUND}" r="360" fill="url(#${id}w)"/></g>
  ${step === 4 ? `<rect width="710" height="1000" fill="url(#${id}h)" opacity=".08"/>` : ""}
  <g clip-path="url(#${id}c)">
    <path d="${sky(login, work.people, step)}" fill="#ffe9ad"/>
    <rect x="0" y="${GROUND}" width="710" height="26" fill="${NIGHT}" opacity=".45"/><path d="${ground}" fill="none" stroke="${GOLD}" stroke-width="1" opacity=".4"/>
    <path d="M${n1(MID - e.dw)} ${GROUND}L${n1(MID - e.dw - 34)} ${GROUND + 26}H${n1(MID + e.dw + 34)}L${n1(MID + e.dw)} ${GROUND}Z" fill="url(#${id}l)"/>
    <path d="${e.solid}" fill="#33091f"/><path d="${e.fine}" fill="none" stroke="${GOLD}" stroke-width=".8" opacity=".42"/>
    <path d="${e.lit}" fill="#ffd77f"/><path d="${e.door}" fill="#fff1c4" stroke="${GOLD}" stroke-width="1.6"/>
    <path d="${e.lines}" fill="none" stroke="${gold}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="${e.medallion[0]}" cy="${n1(e.medallion[1])}" r="4.5" fill="${GOLD}"/>
    <path d="${fl.poles}" stroke="${PALE}" stroke-width="2.4" stroke-linecap="round"/><path d="${fl.cloth}" fill="#a3174d" stroke="${GOLD}" stroke-width="1.6" stroke-linejoin="round"/><path d="${fl.trim}" fill="${GOLD}"/>
  </g>
  <rect x="24" y="24" width="662" height="952" rx="14" fill="none" stroke="${gold}" stroke-width="3.500"/><rect x="32" y="32" width="646" height="936" rx="8" fill="none" stroke="${gold}" stroke-width="1" opacity=".75"/>
  ${v.sample ? `<path fill="${PALE}" opacity=".07" transform="rotate(-24 355 480)" d="${lineText(f.heavy, "SAMPLE", 200, 355, 550, 18)}"/>` : ""}

  <path fill="${gold}" d="${left(f.heavy, "VISA", 34, 56, 88, 7)}"/><path fill="${soft}" d="${left(f.mono, `NO. ${no}`, 15, 166, 86, 0.6)}"/>
  <path fill="${PALE}" d="${left(f.heavy, title.text, title.size, 54, 112 + title.size * 0.76, 0.5)}"/>
  <path fill="${soft}" d="${left(f.sans, motto.text, motto.size, 56, 112 + title.size * 0.76 + 36)}"/>

  <circle cx="${seal.x}" cy="${seal.y}" r="${seal.r}" fill="${WINE}" stroke="${gold}" stroke-width="3.500"/><circle cx="${seal.x}" cy="${seal.y}" r="${seal.r - 28}" fill="${NIGHT}" stroke="${gold}" stroke-width="1.400"/>
  <path fill="${gold}" d="${arcText(f.condensed, "OPEN SOURCE", 17, seal.x, seal.y, 63.5, "top", 3.4)}"/><path fill="${soft}" d="${arcText(f.condensed, "MAINTAINER", 13, seal.x, seal.y, 72, "bottom", 3)}"/>
  <g transform="translate(${seal.x - 39.6} ${seal.y - 39.6}) scale(3.300)"><path d="${KEY}" fill="${gold}" fill-rule="evenodd"/></g>

  <path fill="${soft}" d="${left(f.sansBold, "Class of visa", 13.5, 56, 716, 0.2)}"/><path fill="${gold}" d="${left(f.heavy, cl.text, cl.size, 54, 718 + cl.size * 0.8, 1)}"/>
  <path d="M56 796H654" stroke="#c29735" stroke-width="1.200" opacity=".55"/>
  ${field("Holder", `@${login}`, 56, 818, 270)}${field("Contributors", `${work.people.toLocaleString("en-US")}${more}`, 356, 818, 120)}${field("Merged", work.merges.toLocaleString("en-US"), 496, 818, 160)}
  ${field("Projects", `${work.projects.length}${more}`, 56, 868, 130, 24)}${field("Their stars", `${compact(work.stars)}${more}`, 206, 868, 130, 24)}${field("Valid", "While the door is open", 356, 868, 300, 24)}
  <g><rect x="24" y="914" width="662" height="62" fill="#0d030a" opacity=".5"/><path fill="${PALE}" opacity=".85" d="${left(f.mono, mrz(`VD<OSS${login}<<DIPLOMATIC`), 21.5, 54, 939, 2.1)}${left(f.mono, mrz(`${no}<P${String(work.people).padStart(4, "0")}<M${String(work.merges).padStart(5, "0")}`), 21.5, 54, 965, 2.1)}"/></g>`;
}

export const diplomaticTitle = (v: DiplomaticInput) => `Diplomatic visa held by @${v.login}: ${v.work.people}${v.work.complete ? "" : "+"} contributors to ${v.work.projects.length}${v.work.complete ? "" : "+"} ${v.work.projects.length === 1 ? "project" : "projects"}`;

export function diplomaticSvg(v: DiplomaticInput, width = VISA.w): string {
  const t = esc(diplomaticTitle(v));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${r2((width * VISA.h) / VISA.w)}" viewBox="0 0 ${VISA.w} ${VISA.h}" role="img" aria-label="${t}"><title>${t}</title>${diplomaticBody(v)}</svg>`;
}
