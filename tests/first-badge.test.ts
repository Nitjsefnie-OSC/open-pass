import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GET as press } from "@/app/press/[what]/route";
import { FirstBadges, WAYS } from "@/components/FirstBadges";
import { achievements, STEPS } from "@/lib/badge/achievements";
import { careerSvg, emptyBadge, emptyInput } from "@/lib/badge/badges";
import { emptySvg } from "@/lib/badge/empty";
import { BADGE_GUIDE } from "@/lib/guide";

const KINDS = BADGE_GUIDE.map((b) => b.kind);
const nobody = achievements([], { topRank: null, issuesResolved: 0, reviews: 0 });
const open = (kind: string) => press(new Request(`http://localhost/press/empty.svg?kind=${kind}`), { params: Promise.resolve({ what: "empty.svg" }) });

describe("a badge before it is earned", () => {
  it.each(KINDS)("%s is an empty place that says what it takes", async (kind) => {
    const b = emptyBadge(kind)!;
    expect(b.earned).toBe(false);
    expect(emptyInput(b).need).toMatch(/[1-9]/);
    const res = await open(kind), svg = await res.text();
    expect(res.status).toBe(200);
    expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    expect(svg).toContain("stroke-dasharray");
  });

  it("is the same picture at the badge's own address, whoever asks", () => {
    for (const b of nobody) expect(careerSvg("ana", b, "t", 180, true)).toBe(emptySvg(emptyInput(emptyBadge(b.kind)!), "t", 180));
  });

  it("gives way to the real badge with the first one", () => {
    const earned = achievements([], { topRank: null, issuesResolved: 1, reviews: 1 }).filter((b) => b.earned);
    expect(earned.map((b) => b.kind)).toEqual(["issues", "reviews"]);
    for (const b of earned) expect(careerSvg("ana", b, "t", 180, false)).not.toBe(emptySvg(emptyInput(emptyBadge(b.kind)!), "t", 180));
  });

  it("is an error for a badge that doesn't exist", async () => expect((await open("nope")).status).toBe(400));
});

describe("the page for someone with no badges", () => {
  it("only promises badges that really take one thing", () => {
    for (const { kind } of WAYS) expect(STEPS[kind][0], kind).toBe(1);
  });

  it("shows all three, and no number to be mistaken for theirs", () => {
    const html = renderToStaticMarkup(createElement(FirstBadges));
    for (const { kind } of WAYS) expect(html).toContain(`/press/empty.svg?kind=${kind}`);
    expect(html.replace(/<[^>]+>|&#x27;/g, "")).not.toMatch(/\d/);
  });
});
