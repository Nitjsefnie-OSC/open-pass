import { beforeAll, describe, expect, it } from "vitest";
import { getMaintained } from "@/lib/github";

// What is asked of GitHub about someone's own projects, answered here by a pretend GitHub.

const node = (number: number, login: string, over: object = {}) => ({
  number, title: "Add a tail", url: `https://github.com/ana/kite/pull/${number}`, createdAt: "2026-03-01T00:00:00Z", mergedAt: "2026-03-02T00:00:00Z", additions: 30, deletions: 2,
  author: { login, __typename: "User" }, mergedBy: { login: "ana" }, labels: { nodes: [] }, mergeCommit: null,
  repository: { nameWithOwner: "ana/kite", isPrivate: false, stargazerCount: 12, primaryLanguage: null, owner: { login: "ana", avatarUrl: "", __typename: "User" } }, ...over,
});
const asked: string[] = [];

beforeAll(() => {
  process.env.GITHUB_TOKEN = "test";
  const nodes = [
    node(1, "bo"), node(2, "cy"), node(3, "cy"),
    node(4, "helper", { author: { login: "helper", __typename: "Bot" } }), node(5, "sync[bot]"),
    node(6, "dee", { repository: { ...node(6, "dee").repository, nameWithOwner: "ana/secret", isPrivate: true } }),
  ];
  globalThis.fetch = async (_url, init) => {
    asked.push(JSON.parse(String(init?.body)).variables.q);
    return Response.json({ data: { search: { issueCount: nodes.length, pageInfo: { hasNextPage: false, endCursor: null }, nodes } } });
  };
});

describe("reading someone's own projects", () => {
  it("counts people, and leaves out bots and anything private", async () => {
    expect(await getMaintained("ana")).toEqual({ people: 2, merges: 3, stars: 12, complete: true, projects: [{ repo: "ana/kite", stars: 12, people: 2, merges: 3 }] });
  });

  it("only asks for public merges by others", () => {
    expect(new Set(asked).size).toBe(1);
    for (const part of ["is:pr", "is:merged", "is:public", "user:ana", "-author:ana"]) expect(asked[0].split(" ")).toContain(part);
  });
});
