// What's new on a passport since this browser last opened it. Worked out from a
// few numbers the browser keeps for itself: nobody signs in and nothing is sent.

/** How many of each a passport has. Null when GitHub didn't say this time. */
export type Seen = { stamps: number; badges: number | null; merges: number };
type Visit = { /** last opened, in ms */ at: number; /** the most ever seen */ seen: Seen; /** what was seen before this visit */ before: Seen | null };
export type Diary = Record<string, Visit>;
export type News = { stamps: number; badges: number; merges: number };

/** Opening it again this soon is still the same visit, so a reload doesn't swallow the news. */
export const SAME_VISIT = 30 * 60_000;
/** Passports remembered at most. The one not opened for longest goes first. */
export const KEEP = 30;

// A slow answer from GitHub can make a number dip for a while. Comparing with the
// most ever seen means its way back up is never told as news.
const most = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.max(a, b));
const highest = (a: Seen, b: Seen): Seen => ({ stamps: Math.max(a.stamps, b.stamps), badges: most(a.badges, b.badges), merges: Math.max(a.merges, b.merges) });

/** Writes down a visit, and says what is new since the one before. */
export function visit(diary: Diary, login: string, now: Seen, at: number): { diary: Diary; news: News | null } {
  const key = login.toLowerCase(), last = Object.hasOwn(diary, key) ? diary[key] : undefined;
  const before = !last ? null : at - last.at < SAME_VISIT ? last.before : last.seen;
  const all = { ...diary, [key]: { at, seen: last ? highest(last.seen, now) : now, before } };
  const kept = Object.entries(all).sort(([, a], [, b]) => b.at - a.at).slice(0, KEEP);
  const up = (a: number | null, b: number | null) => (a === null || b === null ? 0 : Math.max(0, a - b));
  const news = before && { stamps: up(now.stamps, before.stamps), badges: up(now.badges, before.badges), merges: up(now.merges, before.merges) };
  return { diary: Object.fromEntries(kept), news: news && (news.stamps || news.badges || news.merges) ? news : null };
}

const count = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
const isSeen = (s: unknown): s is Seen => {
  const x = s as Seen | null;
  return !!x && typeof x === "object" && count(x.stamps) && count(x.merges) && (x.badges === null || count(x.badges));
};
/** Reads the diary back. Anyone can edit what their browser keeps, so anything odd is left out. */
export function readDiary(raw: string | null): Diary {
  try {
    const all: unknown = JSON.parse(raw ?? "{}");
    if (!all || typeof all !== "object") return {};
    return Object.fromEntries(Object.entries(all as Diary).filter(([, v]) => !!v && count(v.at) && isSeen(v.seen) && (v.before === null || isSeen(v.before))));
  } catch {
    return {};
  }
}
