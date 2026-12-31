import "server-only";
import { mix } from "../design/schema";
import { hash, r2 } from "../rand";
import { rosette } from "../stamp/crest";
import { fonts, lineText } from "../stamp/glyphs";
import { esc, fit } from "../stamp/render";
import type { Rank } from "./ranks";
import { DEEP, GLINT, laurel, METAL, SEAL, star } from "./seal";

// The maintainer badge: the oval plate beside an embassy's door, with its flags
// out. Everyone else collects visas; this is for the people whose projects give
// them. Silver hangs out a second pair of flags, gold adds a laurel and platinum
// a star on top.

export type PlaqueInput = {
  login: string;
  /** how many contributors: "52" */
  n: string;
  /** "contributors" */
  line: string;
  /** 0 to 4 */
  step: number;
  /** false before there are enough contributors: plain iron */
  earned?: boolean;
  uid?: string;
  /** a moving glint; off for bitmaps */
  shine?: boolean;
};

export const PLAQUE_INK = "#8a1140";
const CX = 200, CY = 184, RX = 115, RY = 138;
/** Flag poles on each side: the angle from upright and how long. The first is always there. */
const POLES: [angle: number, length: number][] = [[0.43, 284], [0.66, 232]];
const FLAGS = [1, 2, 2, 2, 2];
export const KEY = "M12 2.200a5.300 5.300 0 00-1.700 10.300V21.800h3.400v-2.400h3v-3.200h-3v-3.700A5.300 5.300 0 0012 2.200zM12 5.500a2 2 0 110 4 2 2 0 010-4z";

const oval = (inset: number) => { const a = RX - inset, b = RY - inset; return `M${CX - a} ${CY}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`; };
/** Half the width inside the plate at a height. */
const half = (y: number) => (RX - 24) * Math.sqrt(Math.max(0, 1 - ((y - CY) / (RY - 24)) ** 2));

/** A pennant on its pole, leaning right from the foot of the plate. Edged in metal and cut to a swallowtail, so it is no country's flag. */
function flag(i: number, metal: string, rank: Rank, ink: string) {
  const [a, len] = POLES[i], s = Math.sin(a), c = Math.cos(a), deep = DEEP[rank];
  const foot = [CX + 6, CY + 124], tip = [foot[0] + s * len, foot[1] - c * len];
  const pole = `M${r2(foot[0])} ${r2(foot[1])}L${r2(tip[0])} ${r2(tip[1])}`;
  // the cloth, drawn as if the pole stood upright at x 0 and then leaned a little with it
  const w = 60 - i * 4, h = 60, cut = 15;
  const cloth = (g: number) => `M${g} ${g}C${w * 0.32} ${g - 8} ${w * 0.62} ${g + 9} ${w - g * 1.9} ${g + 3}L${w - cut - g * 0.6} ${h / 2 + 4}L${w - g * 1.9} ${h - g + 3}C${w * 0.62} ${h - g + 9} ${w * 0.32} ${h - g - 8} ${g} ${h - g}Z`;
  return `<path d="${pole}" stroke="${deep}" stroke-width="8.5" stroke-linecap="round"/><path d="${pole}" stroke="${METAL[rank][5]}" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(${r2(tip[0] - s * 9)} ${r2(tip[1] + c * 9)}) rotate(${9 + i * 7}) skewX(${-9 - i * 5})"><path d="${cloth(0)}" fill="${metal}" stroke="${deep}" stroke-width="2" stroke-linejoin="round"/><path d="${cloth(5.5)}" fill="${ink}"/><path d="${star(w * 0.36, h / 2, 10.5)}" fill="${METAL[rank][1]}"/></g>
    <circle cx="${r2(tip[0])}" cy="${r2(tip[1])}" r="6.5" fill="${METAL[rank][1]}" stroke="${deep}" stroke-width="1.8"/>`;
}

export function plaqueBody(o: PlaqueInput): string {
  const rank = (o.earned === false ? 1 : o.step + 2) as Rank, deep = DEEP[rank], bright = "#fffaf0", f = fonts;
  const id = `p${hash(`${o.login}/${o.n}`).toString(36)}${rank}${o.uid ?? ""}`, metal = `url(#${id}m)`;
  const goldish = rank >= 4;

  const poles = Array.from({ length: FLAGS[o.step] }, (_, i) => i).reverse().map((i) => flag(i, metal, rank, i % 2 ? mix(PLAQUE_INK, "#05061a", 0.45) : PLAQUE_INK)).join("");
  const wreath = goldish ? laurel(CX, CY + 6, RY + 4, 7, 30, true) : null;

  const nm = fit(f.heavy, o.n, half(166) * 2 - 16, 84, 30, 0.4);
  const by = 184, bh = 40, hw = 142;
  const rb = fit(f.heavy, "MAINTAINER", hw * 2 - 34, 33, 14, 3);
  const who = fit(f.heavy, `@${o.login}`.toUpperCase(), half(251) * 2 - 14, 25, 9, 1);
  const ln = fit(f.condensed, o.line.toUpperCase(), half(277) * 2 - 8, 17, 9, 0.9);
  const on = goldish ? deep : bright, cloth = goldish ? metal : mix(PLAQUE_INK, "#05061a", 0.42);
  const lip = goldish ? mix(METAL[rank][2], "#000000", 0.3) : mix(PLAQUE_INK, "#ffffff", 0.4);
  const tail = (s: 1 | -1) => {
    const x = CX + s * hw, y = by + 10;
    return `<path d="M${x - s * 26} ${y}H${x + s * 26}L${x + s * 13} ${y + bh / 2}L${x + s * 26} ${y + bh}H${x - s * 26}Z" fill="${goldish ? mix(METAL[rank][2], "#000000", 0.24) : mix(PLAQUE_INK, "#000000", 0.55)}"/><path d="M${x} ${by + bh}L${x - s * 18} ${by + bh}L${x - s * 18} ${by + bh + 10}Z" fill="${mix(deep, "#000000", 0.35)}"/>`;
  };
  const py = CY + RY - 4, pw = 22 + rank * 17;
  const stops = METAL[rank].map((c, i, a) => `<stop offset="${r2(i / (a.length - 1))}" stop-color="${c}"/>`).join("");
  // studs all round, like the screws that hold a plate to a wall
  const studs = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * 2 * Math.PI; return `M${r2(CX + (RX - 9) * Math.cos(a))} ${r2(CY + (RY - 9) * Math.sin(a))}h.01`; }).join("");

  return `<defs>
    <linearGradient id="${id}m" gradientUnits="userSpaceOnUse" x1="60" y1="30" x2="340" y2="340">${stops}</linearGradient>
    <radialGradient id="${id}e" gradientUnits="userSpaceOnUse" cx="${CX - 30}" cy="${CY - 90}" r="250">${[mix(PLAQUE_INK, "#ffffff", 0.2), PLAQUE_INK, mix(PLAQUE_INK, "#03040f", 0.58)].map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</radialGradient>
    ${rank === 6 ? `<radialGradient id="${id}h"><stop offset=".45" stop-color="#b79bff" stop-opacity=".75"/><stop offset=".75" stop-color="#7fe0ff" stop-opacity=".35"/><stop offset="1" stop-color="#ff9ccf" stop-opacity="0"/></radialGradient>` : ""}
    <linearGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="${id}d" x="-20" y="-20" width="440" height="450" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="5"/></filter>
    <clipPath id="${id}i"><path d="${oval(20)}"/></clipPath><clipPath id="${id}o"><path d="${oval(-3)}"/></clipPath>
  </defs>
  <g transform="translate(0 24)">
    ${rank === 6 ? `<ellipse cx="${CX}" cy="${CY - 10}" rx="200" ry="200" fill="url(#${id}h)"/>` : ""}
    ${poles}<g transform="translate(${CX * 2} 0) scale(-1 1)">${poles}</g>
    ${wreath ? `<path d="${wreath.stem}" fill="none" stroke="${mix(METAL[rank][2], "#000000", 0.25)}" stroke-width="2.500"/><path d="${wreath.leaves}" fill="${metal}" stroke="${deep}" stroke-width=".9" stroke-opacity=".55"/><path d="${wreath.dots}" fill="${METAL[rank][1]}" stroke="${deep}" stroke-width=".9" stroke-opacity=".6"/>` : ""}
    <path d="${oval(-2)}" transform="translate(0 8)" fill="#05061a" opacity=".36" filter="url(#${id}d)"/>
    <path d="${oval(-4)}" fill="${deep}"/><path d="${oval(-2)}" fill="${metal}"/><path d="${studs}" stroke="${deep}" stroke-width="4" stroke-linecap="round" opacity=".55"/>
    <path d="${oval(17)}" fill="${deep}"/><path d="${oval(20)}" fill="url(#${id}e)"/>
    <g clip-path="url(#${id}i)"><path d="${rosette(`${o.login}-plaque`, CX, CY - 40, 190, 9)}" fill="none" stroke="${METAL[rank][1]}" stroke-width=".8" opacity=".3"/><path d="M80 30H320V120Q200 176 80 120Z" fill="#fff" opacity=".09"/></g>
    <path d="${oval(24)}" fill="none" stroke="${metal}" stroke-width="1.5" opacity=".85"/>
    <circle cx="${CX}" cy="86" r="24" fill="${mix(PLAQUE_INK, "#03040f", 0.55)}" stroke="${metal}" stroke-width="2.200"/><circle cx="${CX}" cy="86" r="20.500" fill="${bright}"/><g transform="translate(${CX - 16} 70) scale(1.333)"><path d="${KEY}" fill="${PLAQUE_INK}" fill-rule="evenodd"/></g>
    <path fill="#03040f" opacity=".45" transform="translate(0 2.200)" d="${lineText(f.heavy, nm.text, nm.size, CX, 178, 0.4)}"/><path fill="${bright}" d="${lineText(f.heavy, nm.text, nm.size, CX, 178, 0.4)}"/>
    ${tail(-1)}${tail(1)}<rect x="${CX - hw}" y="${by}" width="${hw * 2}" height="${bh}" rx="2.500" fill="${cloth}"/><path d="M${CX - hw + 5} ${by + 4}H${CX + hw - 5}M${CX - hw + 5} ${by + bh - 4}H${CX + hw - 5}" stroke="${lip}" stroke-width="1.2" opacity=".75"/>
    <path fill="${on}" d="${lineText(f.heavy, rb.text, rb.size, CX, by + bh / 2 + rb.size * 0.35, 3)}"/>
    <path fill="${METAL[rank][1]}" d="${lineText(f.heavy, who.text, who.size, CX, 251, 1)}"/>
    <path fill="${bright}" d="${lineText(f.condensed, ln.text, ln.size, CX, 273, 0.9)}"/>
    ${o.shine === false ? "" : `<g clip-path="url(#${id}o)"><rect class="gl" x="-190" y="0" width="110" height="380" fill="url(#${id}s)" transform="skewX(-18)"/></g>`}
    ${rank >= 5 ? `<path d="${star(CX, CY - RY - 2, 23)}" fill="${metal}" stroke="${deep}" stroke-width="2" stroke-linejoin="round"/>` : ""}
    <rect x="${CX - pw / 2}" y="${py - 13}" width="${pw}" height="26" rx="13" fill="${metal}" stroke="${deep}" stroke-width="1.6"/><rect x="${CX - pw / 2 + 4}" y="${py - 9}" width="${pw - 8}" height="18" rx="9" fill="${mix(PLAQUE_INK, "#03040f", 0.6)}"/>
    <path fill="${METAL[rank][1]}" d="${Array.from({ length: rank }, (_, i) => star(CX + (i - (rank - 1) / 2) * 17, py + 0.4, 6.900)).join("")}"/>
  </g>`;
}

export function plaqueSvg(o: PlaqueInput, title: string, width = 180): string {
  const t = esc(title), shine = o.shine !== false && o.earned !== false;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round((width * SEAL.h) / SEAL.w)}" viewBox="0 0 ${SEAL.w} ${SEAL.h}" role="img" aria-label="${t}"><title>${t}</title>${shine ? GLINT : ""}${plaqueBody({ ...o, shine })}</svg>`;
}
