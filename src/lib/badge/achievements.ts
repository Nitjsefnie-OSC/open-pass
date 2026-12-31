import type { AchievementStats, MergedPull } from "../github";
import { EN, type T } from "../lang";
import { UPKEEP, upkeepNext, upkeepStep, type Maintained } from "../maintainer";
import { buildVisas, countsTowardPassport } from "../passport";

// Eight achievement badges. Each one shows a real number, and its metal
// climbs copper, silver, gold, platinum, aurora as the number grows.

export const METALS = ["copper", "silver", "gold", "platinum", "aurora"] as const;
export type Level = (typeof METALS)[number];
/** Totals of what other projects accepted from someone. */
export type CountKind = "merged" | "projects" | "top" | "issues" | "reviews" | "landmark" | "years";
/** Those, and what their own projects accepted from others. */
export type TotalKind = CountKind | "maintainer";
/** The eight totals, and the wings only people who worked on Open Pass itself can have. */
export type BadgeKind = TotalKind | "crew";

/** What each metal takes, copper first. For the top badge it is a rank, so lower is better. */
export const STEPS: Record<TotalKind, number[]> = {
  merged: [1, 10, 25, 100, 250],
  projects: [1, 3, 5, 10, 25],
  top: [50, 25, 10, 3, 1],
  issues: [1, 5, 15, 50, 150],
  reviews: [1, 10, 50, 150, 500],
  landmark: [1000, 5000, 10000, 50000, 100000],
  years: [1, 2, 4, 7, 10],
  // contributors; merges and stars can do it too, see UPKEEP
  maintainer: UPKEEP.map((u) => u.people),
};

export type Badge = {
  kind: BadgeKind;
  title: string;
  /** what the ribbon says */
  short: string;
  /** the line under the ribbon */
  line: string;
  /** big text on the banner */
  value: string;
  /** small line under it */
  label: string;
  /** one sentence for share text and alt text */
  sentence: string;
  how: string;
  earned: boolean;
  level: Level;
  /** what the next metal needs, if there is one */
  next: { level: Level; need: string; progress: number } | null;
  /** only on the maintainer badge: 0 to 4, or -1 while it isn't earned */
  upkeep?: number;
  /** only on crew wings. `number` is null for the founding crew */
  crew?: { login: string; rank: string; step: number; number: number | null };
};

const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));

/** Highest level whose threshold is met. Thresholds are ascending; for rank, pass lowerIsBetter. */
function levelFor(value: number, thresholds: number[], lowerIsBetter = false) {
  let idx = -1;
  thresholds.forEach((t, i) => {
    if (lowerIsBetter ? value > 0 && value <= t : value >= t) idx = i;
  });
  return idx;
}

function make(
  t: T,
  kind: CountKind,
  title: string,
  how: string,
  value: number,
  thresholds: number[],
  text: (v: number) => { value: string; label: string; sentence: string },
  needText: (n: number) => string,
  lowerIsBetter = false,
): Badge {
  const idx = levelFor(value, thresholds, lowerIsBetter);
  const earned = idx >= 0;
  const nextIdx = idx + 1 < thresholds.length ? idx + 1 : -1;
  const said = text(value);
  let progress = 1;
  if (nextIdx >= 0) {
    const target = thresholds[nextIdx];
    progress = lowerIsBetter ? (value > 0 ? Math.min(1, target / value) : 0) : Math.min(1, value / target);
  }
  return {
    kind,
    title: t(title),
    short: SHORT[kind],
    line: kind === "landmark" ? t("in {project}", { project: said.label }) : said.label,
    how: t(how),
    earned,
    level: METALS[Math.max(0, idx)],
    ...said,
    next: nextIdx >= 0 ? { level: METALS[nextIdx], need: needText(thresholds[nextIdx]), progress } : null,
  };
}

const SHORT: Record<CountKind, string> = { merged: "Merged", projects: "Projects", top: "Top rank", issues: "Resolved", reviews: "Reviewer", landmark: "Landmark", years: "Years" };

/** For running projects of your own that merged other people's work. */
export function maintainerBadge(m: Maintained, t: T = EN): Badge {
  const step = upkeepStep(m), up = upkeepNext(m), n = m.people;
  return {
    kind: "maintainer", title: t("Maintainer"), short: "Maintainer", value: `${k(n)}${m.complete ? "" : "+"}`,
    line: t.n(n, "contributor", "contributors"), label: t.n(n, "contributor", "contributors"),
    sentence: t.n(n, "{n} person has work merged in projects I maintain", "{n} people have work merged in projects I maintain", { n: `${k(n)}${m.complete ? "" : "+"}` }),
    how: t("Merge pull requests from other people into your own projects. Five different contributors earn it."),
    earned: step >= 0, level: METALS[Math.max(0, step)], upkeep: step,
    next: up && {
      level: METALS[step + 1], progress: up.progress,
      need: up.merges === null ? t("{n} contributors", { n: up.people }) : t("{people} contributors, {merges} merged PRs or {stars} stars", { people: up.people, merges: k(up.merges), stars: k(up.stars) }),
    },
  };
}

export function achievements(pulls: MergedPull[], stats: AchievementStats, whole?: { total: number; since: string | null }, now = new Date(), t: T = EN): Badge[] {
  const counted = pulls.filter(countsTowardPassport);
  const stamps = buildVisas(pulls);
  // for prolific people the list is only the newest part, so their totals come from GitHub's own count
  const merged = whole?.total ?? counted.length;
  const projects = stamps.length;
  const biggest = stamps.reduce<{ stars: number; repo: string } | null>((m, s) => (!m || s.stars > m.stars ? { stars: s.stars, repo: s.repo } : m), null);
  const first = whole?.since ?? counted.reduce<string | null>((m, p) => (!m || p.mergedAt < m ? p.mergedAt : m), null);
  const years = first ? Math.floor((now.getTime() - new Date(first).getTime()) / (365.25 * 864e5)) : 0;
  const repoName = (r: string) => r.split("/")[1];
  const count = (n: number, one: string, more: string) => t.n(n, one, more, { n });

  return [
    make(t,
      "merged", "Merged", "Get pull requests merged into projects you don't own.", merged, STEPS.merged,
      (n) => ({ value: k(n), label: count(n, "PR merged", "PRs merged"), sentence: count(n, "{n} pull request merged into open source", "{n} pull requests merged into open source") }),
      (n) => count(n, "{n} merged PR", "{n} merged PRs"),
    ),
    make(t,
      "projects", "Projects", "Get merged into different open source projects.", projects, STEPS.projects,
      (n) => ({ value: k(n), label: count(n, "project", "projects"), sentence: count(n, "contributed to {n} open source project", "contributed to {n} open source projects") }),
      (n) => count(n, "{n} project", "{n} projects"),
    ),
    make(t,
      "top", "Top contributor", "Rank among a project's top contributors (projects with 50+ stars).", stats.topRank?.rank ?? 0, STEPS.top,
      (n) => ({
        value: n ? `#${n}` : "#-",
        label: stats.topRank ? t("in {project}", { project: repoName(stats.topRank.repo) }) : t("contributor"),
        sentence: stats.topRank ? t("#{n} contributor to {repo}", { n, repo: stats.topRank.repo }) : t("top contributor"),
      }),
      (n) => (n === 1 ? t("#1 contributor") : t("top {n} contributor", { n })),
      true,
    ),
    make(t,
      "issues", "Issues resolved", "Report issues in others' projects that get fixed and closed.", stats.issuesResolved, STEPS.issues,
      (n) => ({ value: k(n), label: count(n, "issue resolved", "issues resolved"), sentence: count(n, "{n} issue I reported got resolved", "{n} issues I reported got resolved") }),
      (n) => count(n, "{n} resolved issue", "{n} resolved issues"),
    ),
    make(t,
      "reviews", "Reviewer", "Review other people's pull requests in open source.", stats.reviews, STEPS.reviews,
      (n) => ({ value: k(n), label: count(n, "PR reviewed", "PRs reviewed"), sentence: count(n, "reviewed {n} open source pull request", "reviewed {n} open source pull requests") }),
      (n) => count(n, "{n} review", "{n} reviews"),
    ),
    make(t,
      "landmark", "Landmark", "Get merged into a well-known project. The bigger it is, the better the metal.", biggest?.stars ?? 0, STEPS.landmark,
      (n) => ({
        value: t("{n} stars", { n: k(n) }),
        label: biggest ? repoName(biggest.repo) : t("project"),
        sentence: biggest ? t("my code is in {repo} ({n} stars)", { repo: biggest.repo, n: k(n) }) : t("landmark project"),
      }),
      (n) => t("a {n}-star project", { n: k(n) }),
    ),
    make(t,
      "years", "Years in open source", "Keep contributing over the years, counted from your first merge.", years, STEPS.years,
      (n) => ({
        value: count(n, "{n} year", "{n} years"),
        label: first ? t("since {year}", { year: new Date(first).getUTCFullYear() }) : t("in open source"),
        sentence: count(n, "{n} year in open source", "{n} years in open source"),
      }),
      (n) => count(n, "{n} year", "{n} years"),
    ),
  ];
}
