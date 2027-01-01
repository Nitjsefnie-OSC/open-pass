import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { Notice, Shell } from "@/components/SiteChrome";
import { ART, REPO_PART_RE } from "@/lib/config";
import { loadVisa } from "@/lib/documents";
import { getPull, GitHubError } from "@/lib/github";
import { rejection } from "@/lib/passport";
import type { Kind } from "@/lib/work";
import type { T } from "@/lib/lang";
import { pageT } from "@/lib/words";

type Props = { params: Promise<{ lang: string; owner: string; repo: string; pr: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: (await pageT(params))("Check a pull request"), robots: { index: false } });

// One pull request: says whether it counts and why, and leads to the stamp it earned.
export default async function PullPage({ params }: Props) {
  const { owner, repo, pr } = await params, t = await pageT(params);
  const number = Number(pr);
  if (!REPO_PART_RE.test(owner) || !REPO_PART_RE.test(repo) || !Number.isInteger(number)) notFound();
  const ref = `${owner}/${repo}#${number}`;
  const say = (title: string, body: string, next?: ReactNode) => (
    <Shell>
      <Notice title={title} body={body}>
        <div className="flex flex-wrap items-center gap-3">
          {next}
          <Link href="/verify" className="btn-quiet">{t("Check something else")}</Link>
        </div>
      </Notice>
    </Shell>
  );

  let pull;
  try {
    pull = await getPull(owner, repo, number);
  } catch (e) {
    return say(t("We couldn't reach GitHub"), e instanceof GitHubError ? t(e.message) : t("Try again in a minute."));
  }
  if (!pull) return say(t("GitHub doesn't know this pull request"), t("{ref} is private, deleted, or never existed.", { ref }));
  if (!pull.merged) return say(t("Not merged, so no stamp"), t("{ref} exists on GitHub, but the project hasn't merged it.", { ref }));
  const why = rejection(pull, t);
  if (why) return say(t("Merged, but it doesn't earn a stamp"), why);
  // the answer comes from this one pull request; finding its stamp means reading all their merges
  // our GitHub Action sends people here the moment their work is merged, so the stamp comes down in front of them
  const by = pull.authorLogin;
  return (
    <Shell>
      <main className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-10 px-4 pt-4 pb-24 sm:px-8 lg:min-h-[70dvh] lg:grid-cols-2">
        <div className="lg:order-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn by our own route */}
          <img src={`/merged/${pull.repo}/${number}.svg?${ART}`} alt={t("The stamp {ref} earned", { ref })} width={320} height={366} style={{ "--d": "0.35s" } as CSSProperties} className="strike mx-auto h-auto w-[min(76%,340px)] -rotate-2 drop-shadow-[0_24px_32px_rgba(18,21,46,.22)]" />
        </div>
        <div>
          <h1 className="text-[clamp(2.3rem,4.6vw,3.7rem)] leading-[1] text-balance">{t("@{login} earned a stamp", { login: by })}</h1>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-soft">{t("@{login} wrote {ref}, and {repo} merged it.", { login: by, ref, repo: pull.repo })} {t("The stamp goes in their open source passport, with every other project that merged their work.")}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={`/@${by}`} className="btn">{t("Open @{login}'s passport", { login: by })}</Link>
            <Suspense><Stamp t={t} login={by} repo={pull.repo} kind={pull.kind} number={number} /></Suspense>
          </div>
        </div>
      </main>
    </Shell>
  );
}

/** The stamp this pull request is part of, once their passport has been read. */
async function Stamp({ t, login, repo, kind, number }: { t: T; login: string; repo: string; kind: Kind; number: number }) {
  const [owner, name] = repo.split("/");
  const visa = (await loadVisa(login, owner, name).catch(() => null))?.visa;
  if (!visa?.pulls.some((p) => p.number === number)) return null;
  return <Link href={`/@${login}/${visa.repo}/${kind}`} className="btn-quiet">{t("See the stamp it earned")}</Link>;
}
