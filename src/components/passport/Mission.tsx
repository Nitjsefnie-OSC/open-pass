import type { ReactNode } from "react";
import type { T } from "@/lib/lang";
import { UPKEEP, upkeepNext, upkeepStep, type Maintained } from "@/lib/maintainer";
import { compact } from "@/lib/passport";

/** Projects there is room for on the page. */
const SHOWN = 6;
const search = "is:pr is:merged sort:created-desc";

/** Across from the diplomatic visa: the holder's own projects, each with the way to its merged pull requests. */
export function Mission({ t, login, work, sample }: { t: T; login: string; work: Maintained; sample: boolean }) {
  const up = upkeepNext(work), more = work.complete ? "" : "+", rest = work.projects.length - SHOWN;
  // the sample's projects aren't on GitHub
  const link = (href: string, className: string, text: ReactNode) => (sample ? <span className={className}>{text}</span> : <a href={href} target="_blank" rel="noopener noreferrer" className={`${className} hover:underline`}>{text}</a>);
  const wine = "#8a1140";
  return (
    <div className="pg pg-paper flex flex-col">
      <div className="pg-title">{t("Own projects")}</div>
      <p className="mt-[2cqw] text-[3.4cqw] leading-[1.35] text-ink-soft">{t("Other people's work, reviewed and merged in projects that belong to the holder.")}</p>
      <div className="mt-[4.5cqw] grid grid-cols-3 gap-[3cqw] border-y border-[#c9cde0] py-[3.6cqw]">
        {([[`${compact(work.people)}${more}`, t.n(work.people, "contributor", "contributors")], [compact(work.merges), t.n(work.merges, "merge", "merges")], [`${compact(work.stars)}${more}`, t.n(work.stars, "star", "stars")]]).map(([n, label]) => (
          <div key={label}>
            <div className="font-print text-[10cqw] leading-[0.9] font-extrabold" style={{ color: wine }}>{n}</div>
            <div className="pg-label mt-[0.8cqw]">{label}</div>
          </div>
        ))}
      </div>
      <ul className="flex-1">
        {work.projects.slice(0, SHOWN).map((p) => (
          <li key={p.repo} className="border-b border-[#d3d6e6] py-[2.1cqw]">
            {link(`https://github.com/${p.repo}/pulls?q=${encodeURIComponent(search)}`, "pg-value block truncate", p.repo.split("/")[1])}
            <span className="block truncate text-[2.9cqw] text-ink-soft">
              {[t.n(p.people, "{n} contributor", "{n} contributors"), t.n(p.merges, "{n} merge", "{n} merges"), p.stars ? t("{n} stars", { n: compact(p.stars) }) : ""].filter(Boolean).join(", ")}
            </span>
          </li>
        ))}
        {rest > 0 && <li className="py-[2.1cqw] text-[3.1cqw] font-semibold text-ink-soft">{t.n(rest, "And {n} more project", "And {n} more projects")}</li>}
      </ul>
      {up && (
        <div>
          <div className="h-[1.6cqw] overflow-hidden rounded-full bg-[#e4dbe4]"><div className="h-full rounded-full" style={{ width: `${Math.max(3, up.progress * 100)}%`, background: wine }} /></div>
          <p className="mt-[1.6cqw] text-[2.9cqw] leading-[1.35] text-ink-soft">{t("{name} at {people} contributors, {merges} merged PRs or {stars} stars", { name: t(up.name), people: up.people, merges: compact(up.merges ?? 0), stars: compact(up.stars ?? 0) })}</p>
        </div>
      )}
      <div className="mt-[2.4cqw] text-[2.9cqw] font-semibold">
        {link(`https://github.com/search?type=pullrequests&q=${encodeURIComponent(`is:pr is:merged is:public user:${login} -author:${login}`)}`, sample ? "text-ink-soft" : "underline underline-offset-4", sample ? t("Sample, made-up projects") : t("Check it on GitHub"))}
      </div>
    </div>
  );
}

export const missionName = (work: Maintained) => UPKEEP[Math.max(0, upkeepStep(work))].name;
