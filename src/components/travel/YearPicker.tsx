"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/components/Words";
import { inLang } from "@/lib/lang";
import { tripPath } from "@/lib/travel/trip";

/** The year in a title. It opens the other years they have something in, when there are any. */
export function YearPicker({ login, year, years }: { login: string; year: number; years: number[] }) {
  const router = useRouter(), { at } = useT();
  if (years.every((y) => y === year)) return <span className="whitespace-nowrap">{year}</span>;
  return (
    <span className="tb-year">
      <select aria-label="Year" defaultValue={year} onChange={(e) => router.push(inLang(at, tripPath(login, +e.target.value)))}>
        {[...new Set([year, ...years])].sort((a, b) => b - a).map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </span>
  );
}
