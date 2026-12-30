import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { achievements, type TotalKind } from "@/lib/badge/achievements";
import { careerSvg } from "@/lib/badge/badges";
import { pull } from "./people";

// Anyone can paste someone else's badge into their own README, and GitHub never
// says whose page a picture is on. So the badge itself has to say whose it is.

/** The first metal, whose background is the same for everyone: only the name can differ. */
const badges = achievements([pull({ stars: 1200, mergedAt: "2025-01-02T00:00:00Z" })], { topRank: { rank: 40, repo: "acme/rocket", stars: 1200 }, issuesResolved: 1, reviews: 1 }, undefined, new Date("2026-06-01T00:00:00Z"));
const pixels = (login: string, kind: TotalKind) => sharp(Buffer.from(careerSvg(login, badges.find((b) => b.kind === kind)!, "", 400, false))).flatten({ background: "#fff" }).greyscale().raw().toBuffer({ resolveWithObject: true });

/** How many rows of a 400 pixel wide badge change with the name on it. */
async function nameHeight(a: string, b: string, kind: TotalKind) {
  const [x, y] = await Promise.all([pixels(a, kind), pixels(b, kind)]), { width, height } = x.info;
  return Array.from({ length: height }, (_, r) => r).filter((r) => x.data.subarray(r * width, (r + 1) * width).some((v, i) => Math.abs(v - y.data[r * width + i]) > 60)).length;
}

describe("the name on a badge", () => {
  it.each(["merged", "projects", "top", "issues", "reviews", "landmark", "years"] as const)("is big enough to read on the %s badge", async (kind) => {
    expect(badges.find((b) => b.kind === kind)?.earned).toBe(true);
    expect(await nameHeight("hhhh", "nnnn", kind)).toBeGreaterThanOrEqual(16);
  });
});
