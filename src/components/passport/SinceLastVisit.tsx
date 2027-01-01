"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/Words";
import { readDiary, visit, type News, type Seen } from "@/lib/visits";

const KEY = "open-pass-visits";

/** "2 new stamps since your last visit", for someone who opened this passport before. */
export function SinceLastVisit({ login, stamps, badges, merges }: Seen & { login: string }) {
  const t = useT();
  const [news, setNews] = useState<News | null>(null);
  useEffect(() => {
    // after the page is up, because the server can't know what this browser remembers
    const soon = setTimeout(() => {
      try {
        const now = visit(readDiary(localStorage.getItem(KEY)), login, { stamps, badges, merges }, Date.now());
        localStorage.setItem(KEY, JSON.stringify(now.diary));
        setNews(now.news);
      } catch { /* a private window may refuse, and then every visit is the first */ }
    }, 0);
    return () => clearTimeout(soon);
  }, [login, stamps, badges, merges]);
  if (!news) return null;

  const what = [
    ...(news.stamps ? [t.n(news.stamps, "{n} new stamp", "{n} new stamps")] : []),
    ...(news.badges ? [t.n(news.badges, "{n} new badge", "{n} new badges")] : []),
  ];
  // a merge that added to a stamp already there is still something to come back for
  if (!what.length) what.push(t.n(news.merges, "{n} new merge", "{n} new merges"));
  // on the top edge of the book, in sight at once. It grows upwards, so it never covers the page
  return (
    <p role="status" className="since-visit pointer-events-none absolute inset-x-4 top-3 z-20 flex justify-center">
      <span className="-translate-y-full rounded-full bg-[#ffc21a] px-3.5 py-1 text-center text-[13px] leading-tight text-balance sm:px-4 sm:py-1.5 sm:text-[15px] font-bold text-[#14161f] shadow-[0_8px_20px_-8px_rgba(0,0,0,.7)]">{t("{what} since your last visit", { what: t.list(what) })}</span>
    </p>
  );
}
