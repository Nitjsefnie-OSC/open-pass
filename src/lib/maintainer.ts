import type { MergedPull } from "./github";
import { rejection } from "./passport";

// The other side of a stamp: people who run projects and merge other people's
// work. Only pull requests into someone's own repositories are counted, never a
// contributor list, because copying a project's history would fake that one. Pure.

export type Maintained = {
  /** different people whose pull requests were merged, without the owner and bots */
  people: number;
  merges: number;
  /** stars on the projects those pull requests went into */
  stars: number;
  /** most contributors first */
  projects: { repo: string; stars: number; people: number; merges: number }[];
  /** false when GitHub has more than we read: people and stars are then a floor */
  complete: boolean;
};

/** Below this many contributors there is no badge, however many stars there are. */
export const FIRST_PEOPLE = 5;

/** What each metal takes, copper first. From silver on, any one of the three is enough. */
export const UPKEEP = [
  { name: "Consul", people: FIRST_PEOPLE, merges: null, stars: null },
  { name: "Consul general", people: 15, merges: 50, stars: 100 },
  { name: "Envoy", people: 40, merges: 200, stars: 1000 },
  { name: "Ambassador", people: 100, merges: 1000, stars: 10000 },
  { name: "Head of state", people: 250, merges: 5000, stars: 50000 },
] as const;

type Totals = Pick<Maintained, "people" | "merges" | "stars">;

/** 0 to 4, consul to head of state, or -1 without a badge. */
export function upkeepStep(m: Totals): number {
  if (m.people < FIRST_PEOPLE) return -1;
  return UPKEEP.findLastIndex((u) => m.people >= u.people || (u.merges !== null && m.merges >= u.merges) || (u.stars !== null && m.stars >= u.stars));
}

/** How far along the next step is, by whichever of the three is furthest. */
export function upkeepNext(m: Totals) {
  const up = UPKEEP[upkeepStep(m) + 1];
  if (!up) return null;
  const far = [m.people / up.people, up.merges ? m.merges / up.merges : 0, up.stars ? m.stars / up.stars : 0];
  return { ...up, progress: Math.min(1, Math.max(...far)) };
}

/** `total` is GitHub's own count, used when there is more than we read. A merge counts here when it would earn its author a stamp. */
export function maintained(pulls: MergedPull[], total: number, complete: boolean): Maintained {
  const repos = new Map<string, { stars: number; people: Set<string>; merges: number }>(), everyone = new Set<string>();
  let merges = 0;
  for (const p of pulls) {
    // deleted accounts all share one name, so they can't be told apart
    if (p.author === "ghost" || rejection(p)) continue;
    const who = p.author.toLowerCase(), r = repos.get(p.repo) ?? { stars: p.stars, people: new Set(), merges: 0 };
    r.people.add(who);
    r.merges++;
    repos.set(p.repo, r);
    everyone.add(who);
    merges++;
  }
  const projects = [...repos].map(([repo, r]) => ({ repo, stars: r.stars, people: r.people.size, merges: r.merges })).sort((a, b) => b.people - a.people || b.merges - a.merges || b.stars - a.stars);
  return { people: everyone.size, merges: complete ? merges : Math.max(total, merges), stars: projects.reduce((s, p) => s + p.stars, 0), projects, complete };
}
