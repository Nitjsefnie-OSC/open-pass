"use client";

/* eslint-disable @next/next/no-img-element -- drawn by our own route */
import { useT } from "@/components/Words";
import { ART } from "@/lib/config";
import { msg } from "@/lib/lang";

/** The three badges that take one thing to get. tests/first-badge.test.ts checks that this stays true. */
export const WAYS = [
  { kind: "merged", what: msg("Get a pull request merged"), gets: msg("One merge in someone else's project earns the copper Merged badge.") },
  { kind: "reviews", what: msg("Review a pull request"), gets: msg("One review in someone else's public project earns the copper Reviewer badge.") },
  { kind: "issues", what: msg("Report a bug that gets fixed"), gets: msg("One issue you opened in someone else's project, closed as done, earns the copper Resolved badge.") },
] as const;

/** For someone with no badges yet: what the first one could be and how to get it. */
export function FirstBadges() {
  const t = useT();
  return (
    <ul className="grid gap-x-5 gap-y-6 text-left sm:grid-cols-3 sm:text-center">
      {WAYS.map(({ kind, what, gets }) => (
        <li key={kind} className="flex items-center gap-4 sm:block">
          <img src={`/press/empty.svg?kind=${kind}&${ART}`} alt="" width={180} height={185} className="h-auto w-[104px] shrink-0 sm:mx-auto sm:w-[min(180px,100%)]" />
          <div className="min-w-0 sm:mt-1">
            <p className="leading-snug font-bold text-balance">{t(what)}</p>
            <p className="mt-1 text-[15px] leading-snug text-ink-soft text-pretty">{t(gets)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
