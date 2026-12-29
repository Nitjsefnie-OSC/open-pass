"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/config";
import { REPO_URL } from "@/lib/seo";

type MobileNavProps = { light?: boolean };

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/readme-badges", label: "README badges" },
  { href: "/travel-back", label: "Travel Back" },
  { href: "/studio", label: "For maintainers" },
  { href: "/verify", label: "Verify" },
] as const;

export function MobileNav({ light = false }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const ink = light ? "text-white" : "text-ink";
  const panel = light
    ? "border-white/20 bg-[#11131d] text-white"
    : "border-line bg-paper text-ink";

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="relative lg:hidden">
      <button
        type="button"
        className={`grid size-10 place-items-center rounded-lg ${ink} hover:bg-black/5 focus-visible:outline-offset-2`}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="mobile-site-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
      </button>

      <nav
        id="mobile-site-navigation"
        aria-label={`${BRAND} navigation`}
        className={`${open ? "grid" : "hidden"} absolute right-0 top-full z-50 mt-2 min-w-52 gap-1 rounded-xl border p-2 shadow-xl ${panel}`}
      >
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-black/5 focus-visible:outline-offset-[-2px]"
            >
              {label}
            </Link>
          ))}
          <a
            href={REPO_URL}
            onClick={() => setOpen(false)}
            className="rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-black/5 focus-visible:outline-offset-[-2px]"
          >
            Source code on GitHub
          </a>
      </nav>
    </div>
  );
}
