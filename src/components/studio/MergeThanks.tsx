/* eslint-disable @next/next/no-img-element -- drawn by our own route */
import { CopyField } from "@/components/CopyField";
import { ART } from "@/lib/config";
import { mergeWorkflow } from "@/lib/guide";
import type { T } from "@/lib/lang";
import { ACTION_URL } from "@/lib/seo";

/** For maintainers: one file, and people hear about their stamp the moment their work is merged. */
export function MergeThanks({ t }: { t: T }) {
  return (
    <section id="thanks" className="mt-24 grid scroll-mt-6 items-start gap-x-14 gap-y-10 lg:grid-cols-2" aria-labelledby="thanks-title">
      <div className="min-w-0">
        <h2 id="thanks-title" className="text-[clamp(1.8rem,3.2vw,2.7rem)] leading-[1.05] text-balance">{t("Thank people when you merge")}</h2>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">{t("Add one file, and everyone gets a comment with their stamp on their first merged pull request. It runs on GitHub and is free for public projects.")}</p>
        <p className="mt-6 mb-2 font-semibold">{t("Save this as {file} and commit it", { file: ".github/workflows/open-pass.yml" })}</p>
        <CopyField value={mergeWorkflow} tall />
        <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{t("It never runs code from a pull request. It leaves bots alone, and stays quiet when a merge doesn't earn a stamp.")} <a href={ACTION_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">{t("Settings and source code")}</a></p>
      </div>
      {/* as it looks on GitHub, where it is always in English */}
      <figure className="min-w-0">
        <div className="overflow-hidden rounded-xl bg-white ring-1 ring-[#d0d7de]" lang="en">
          <p className="border-b border-[#d0d7de] bg-[#f6f8fa] px-4 py-2.5 text-sm text-[#59636e]"><b className="text-[#1f2328]">github-actions</b> <span className="ml-1 rounded-full border border-[#d0d7de] px-1.5 text-xs">bot</span> <span className="ml-1">commented</span></p>
          <div className="p-5 text-[15px] leading-relaxed text-[#1f2328] sm:flex sm:gap-5">
            <img src={`/press/merge.svg?repo=tidewater/tide&kind=fix&${ART}`} alt="" width={150} height={172} className="mb-4 h-auto w-[150px] shrink-0 self-start sm:m-0" />
            <div>
              <p className="border-b border-[#d0d7de] pb-1.5 text-lg leading-snug font-semibold">Merged! @demo, you earned a stamp from tidewater/tide</p>
              <p className="mt-3">It goes in your open source passport, with every other project that merged your work. <b className="text-[#0969da] underline">See your stamp</b></p>
            </div>
          </div>
        </div>
        <figcaption className="mt-3 text-sm text-ink-soft">{t("The comment, with a made-up project. Yours shows the stamp you designed.")}</figcaption>
      </figure>
    </section>
  );
}
