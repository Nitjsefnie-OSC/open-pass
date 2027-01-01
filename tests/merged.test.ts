import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as ask } from "@/app/api/merged/[owner]/[repo]/[number]/route";
import { GET as picture } from "@/app/merged/[owner]/[repo]/[file]/route";
import { ACTION } from "@/lib/seo";
import { mergeWorkflow } from "@/lib/guide";
import { pull } from "./people";

const { found, thrown } = vi.hoisted(() => ({ found: vi.fn(), thrown: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag: thrown, unstable_cache: (f: unknown) => f }));
vi.mock("@/lib/github", async (real) => ({ ...(await real<typeof import("@/lib/github")>()), getPull: found }));
vi.mock("@/lib/design/store", async () => {
  const { resolveDesign } = await import("@/lib/design/schema");
  return { getDesign: async (repo: string) => resolveDesign(repo, null), getBrand: async () => ({ logo: null }) };
});

const req = new Request("http://localhost/");
const answer = async (number = "7") => {
  const res = await ask(req, { params: Promise.resolve({ owner: "acme", repo: "rocket", number }) });
  return { status: res.status, body: await res.json() };
};
const draw = (file = "7.svg") => picture(req, { params: Promise.resolve({ owner: "acme", repo: "rocket", file }) });
const merged = (over = {}) => ({ ...pull({ number: 7, mergedAt: new Date().toISOString(), ...over }), authorLogin: "sam", merged: true });
beforeEach(() => { found.mockReset(); thrown.mockReset(); });

// The Action in other people's projects reads these, so their shape can't change
describe("what the GitHub Action asks", () => {
  it("says a real merge counts, and has their passport read again", async () => {
    found.mockResolvedValue(merged());
    expect(await answer()).toEqual({ status: 200, body: { merged: true, counts: true } });
    expect(thrown).toHaveBeenCalledWith("gh:merges:sam", { expire: 0 });
    await answer();
    expect(thrown).toHaveBeenCalledTimes(1);
  });
  it("says why one doesn't, and leaves the passport alone", async () => {
    found.mockResolvedValue(merged({ number: 8, additions: 1, deletions: 0 }));
    expect(await answer()).toEqual({ status: 200, body: { merged: true, counts: false, why: "It changed fewer than 3 lines." } });
    expect(thrown).not.toHaveBeenCalled();
  });
  it("doesn't let an old merge empty anyone's passport", async () => {
    found.mockResolvedValue(merged({ mergedAt: "2026-03-02T00:00:00Z" }));
    await answer();
    expect(thrown).not.toHaveBeenCalled();
  });
  it("can tell one that isn't merged yet", async () => {
    found.mockResolvedValue({ ...merged(), merged: false });
    expect((await answer()).body).toMatchObject({ merged: false, counts: false });
  });
  it("knows what isn't there, and what isn't a number", async () => {
    found.mockResolvedValue(null);
    expect([(await answer()).status, (await answer("7x")).status]).toEqual([404, 400]);
  });
});

describe("the stamp of one pull request", () => {
  it("is drawn with its number and who wrote it", async () => {
    found.mockResolvedValue(merged());
    const res = await draw(), svg = await res.text();
    expect(res.headers.get("Content-Type")).toContain("svg");
    expect(svg).toContain("@sam. acme/rocket: ");
    expect(svg).toContain("pull request #7");
    expect(svg).not.toMatch(/NaN|undefined/);
  });
  it("isn't drawn for one that earns nothing", async () => {
    found.mockResolvedValue({ ...merged(), merged: false });
    expect([(await draw()).status, (await draw("7.png")).status]).toEqual([404, 404]);
  });
});

it("gives maintainers a file that is safe to add", () => {
  expect(mergeWorkflow).toContain(`uses: ${ACTION}`);
  expect(mergeWorkflow).toMatch(/permissions:\n {2}pull-requests: write\njobs/);
  expect(mergeWorkflow).not.toMatch(/checkout|run:|\$\{\{|pull_request_target/); // GitHub blocks that last one in public projects
  // Open Pass uses the very same file, so we'd notice first if it stopped working
  expect(readFileSync(".github/workflows/open-pass.yml", "utf8").replaceAll("\r\n", "\n").trim()).toBe(mergeWorkflow);
});
