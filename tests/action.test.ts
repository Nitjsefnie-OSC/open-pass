import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "vitest";
import { ACTION } from "@/lib/seo";
import { comment, MARK, run, Setup } from "../action/index.mjs";

// The GitHub Action other projects run: action.yml and action/index.mjs

const SITE = "https://pass.test", API = "https://api.test";
type Merge = { number: number; merged_at: string | null; merge_commit_sha: string; title: string; user: { login: string; type: string } };
const at = (minute: number) => `2027-01-01T10:${String(minute).padStart(2, "0")}:00Z`;
/** A merge, as GitHub lists it. Pull request 7 was merged at 10:07. */
const pr = (number = 7, over: Partial<Merge> = {}): Merge => ({ number, merged_at: at(number), merge_commit_sha: `sha${number}`, title: "fix: land softly", user: { login: "ana", type: "User" }, ...over });
/** What GitHub hands a workflow when something lands on main. */
const push = (over = {}, repository = {}) => ({ ref: "refs/heads/main", after: "sha7", deleted: false, commits: [{ id: "work" }, { id: "sha7" }], repository: { full_name: "acme/rocket", private: false, ...repository }, ...over });

type World = {
  /** why some pull requests earn nothing, by number */
  counts?: Record<string, string>;
  /** everything ana has had merged */
  merged?: number[];
  /** what GitHub lists as closed, the nth time it is asked */
  closed?: (n: number) => Merge[];
  comments?: { body: string; user: { type: string } }[];
  /** what Open Pass says the nth time it is asked, when it isn't an answer */
  site?: (n: number) => Response | Error | null;
  post?: number;
};
type Over = Partial<Parameters<typeof run>[0]>;

/** GitHub and Open Pass as they'd answer, and a list of what was asked and posted. */
function world({ counts = {}, merged = [7], closed = () => [pr()], comments = [], site = () => null, post = 201 }: World = {}) {
  const posted: { url: string; body: string }[] = [], asked: string[] = [];
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const fetch = async (to: string | URL | Request, init: RequestInit = {}) => {
    const url = String(to);
    asked.push(url);
    if (init.method === "POST") {
      if (post === 201) posted.push({ url, body: JSON.parse(String(init.body)).body });
      return json({}, post);
    }
    if (url.startsWith(`${SITE}/api/merged/`)) {
      const special = site(asked.filter((u) => u === url).length);
      if (special) return special instanceof Error ? Promise.reject(special) : special;
      const why = counts[url.split("/").pop()!];
      return json(why ? { merged: true, counts: false, why } : { merged: true, counts: true });
    }
    if (url.startsWith(`${API}/search/issues`)) return json(!decodeURIComponent(url).includes("author:ana") ? { total_count: 0, items: [] } : { total_count: merged.length, items: merged.slice(0, 6).map((number) => ({ number, pull_request: { merged_at: at(number) } })) });
    if (url.startsWith(`${API}/repos/acme/rocket/pulls?`)) return json(closed(asked.filter((u) => u === url).length));
    if (url.includes("/comments?")) return json(comments);
    throw new Error(`Nobody should ask for ${url}`);
  };
  return { posted, asked, go: (over: Over = {}) => run({ event: push(), token: "t", site: SITE, api: API, sleep: async () => {}, fetch, ...over }) };
}

it("is where the file maintainers copy says it is", () => {
  assert.equal(ACTION, "sjsreehari/open-pass@v1");
  assert.match(readFileSync("action.yml", "utf8"), /main: action\/index\.mjs/);
  assert.ok([...readFileSync("action/index.mjs", "utf8").matchAll(/from "([^"]+)"/g)].every(([, from]) => from.startsWith("node:")));
  assert.ok(readFileSync("action/README.md", "utf8").includes(`uses: ${ACTION}`));
});

describe("a first merge", () => {
  it("gets one comment, with the stamp and where to see it", async () => {
    const w = world();
    assert.equal((await w.go()).commented, true);
    assert.equal(w.posted.length, 1);
    assert.equal(w.posted[0].url, `${API}/repos/acme/rocket/issues/7/comments`);
    for (const part of ["@ana", "acme/rocket", `${SITE}/merged/acme/rocket/7.svg`, `${SITE}/v/acme/rocket/7`, MARK]) assert.ok(w.posted[0].body.includes(part), part);
  });

  it("still is one when what came before earned nothing", async () => {
    assert.equal((await world({ merged: [7, 3], counts: { 3: "It only fixed a typo or whitespace." } }).go()).commented, true);
  });

  it("isn't thanked twice when the workflow runs again", async () => {
    const w = world({ comments: [{ body: `${MARK}\nhello`, user: { type: "Bot" } }] });
    assert.equal((await w.go()).commented, false);
    assert.equal(w.posted.length, 0);
  });

  it("can't be talked out of a comment by someone pasting the mark", async () => {
    assert.equal((await world({ comments: [{ body: MARK, user: { type: "User" } }] }).go()).commented, true);
  });
});

describe("staying quiet", () => {
  const cases: Record<string, [World, Over]> = {
    "a push without a merge": [{ closed: () => [pr(3), pr(4)] }, {}],
    "a pull request that was closed": [{ closed: () => [pr(7, { merged_at: null })] }, {}],
    "a new tag": [{}, { event: push({ ref: "refs/tags/v1" }) }],
    "a deleted branch": [{}, { event: push({ deleted: true }) }],
    "a private project": [{}, { event: push({}, { private: true }) }],
    "a bot": [{ closed: () => [pr(7, { user: { login: "renovate[bot]", type: "Bot" } })] }, {}],
    "a merge that earns nothing": [{ counts: { 7: "It changed fewer than 3 lines." } }, {}],
    "someone who earned a stamp here before": [{ merged: [7, 3] }, {}],
    "someone with many merges": [{ merged: [1, 2, 3, 4, 5, 6, 7] }, {}],
  };
  for (const [name, [setup, over]] of Object.entries(cases)) it(`for ${name}`, async () => {
    const w = world(setup), done = await w.go(over);
    assert.equal(done.commented, false);
    assert.ok(done.why);
    assert.equal(w.posted.length, 0);
  });

  it("doesn't ask Open Pass about a bot", async () => {
    const w = world({ closed: () => [pr(7, { user: { login: "dependabot[bot]", type: "Bot" } })] });
    await w.go();
    assert.ok(!w.asked.some((u) => u.startsWith(SITE)));
  });
});

it("thanks people each time with when: every", async () => {
  const w = world({ merged: [7, 3, 2] });
  assert.equal((await w.go({ when: "every" })).commented, true);
  assert.ok(!w.asked.some((u) => u.includes("/search/")));
});

describe("finding the merge in a push", () => {
  it("looks at the branch that was pushed", async () => {
    const w = world();
    await w.go({ event: push({ ref: "refs/heads/release/2.x" }) });
    assert.ok(w.asked[0].endsWith("&base=release%2F2.x"));
  });
  it("looks again when GitHub hasn't written the merge down yet", async () => {
    assert.equal((await world({ closed: (n) => (n === 1 ? [] : [pr()]) }).go()).commented, true);
  });
  it("thanks everyone when a merge queue lands several at once", async () => {
    const w = world({ closed: () => [pr(8, { user: { login: "ben", type: "User" } }), pr(7)], merged: [7] });
    await w.go({ event: push({ after: "sha8", commits: [{ id: "sha7" }, { id: "sha8" }] }) });
    assert.deepEqual(w.posted.map((p) => p.url.split("/").at(-2)), ["7", "8"]);
  });
  it("thanks someone once when two of theirs land together", async () => {
    const w = world({ closed: () => [pr(8), pr(7)], merged: [8, 7] });
    await w.go({ event: push({ after: "sha8", commits: [{ id: "sha7" }, { id: "sha8" }] }) });
    assert.deepEqual(w.posted.map((p) => p.url.split("/").at(-2)), ["7"]);
  });
});

it("still works for a project that allows pull_request_target", async () => {
  const event = { pull_request: { ...pr(), merged: true }, repository: push().repository };
  assert.equal((await world().go({ event })).commented, true);
  assert.equal((await world().go({ event: { ...event, pull_request: { ...pr(), merged: false } } })).commented, false);
});

describe("when Open Pass is slow", () => {
  it("asks again after an error, and after an answer from before the merge", async () => {
    const w = world({ site: (n) => (n === 1 ? new Response("", { status: 503 }) : n === 2 ? new Response('{"merged":false,"counts":false}') : null) });
    assert.equal((await w.go()).commented, true);
  });
  it("gives up without a comment, and without calling it a mistake of yours", async () => {
    const w = world({ site: () => new Error("down") });
    await assert.rejects(w.go(), (e: Error) => !(e instanceof Setup) && /couldn't be reached/.test(e.message));
    assert.equal(w.posted.length, 0);
  });
});

describe("mistakes in the workflow", () => {
  it("says what to add when GitHub won't let it comment", () => assert.rejects(world({ post: 403 }).go(), (e) => e instanceof Setup && /pull-requests: write/.test(e.message)));
  it("says so for a word it doesn't know", () => assert.rejects(world().go({ when: "always" }), Setup));
  it("says so for another event", () => assert.rejects(world().go({ event: { repository: {} } }), Setup));
  it("won't put something that isn't an address in a comment", () => assert.rejects(world().go({ site: 'https://x"><b' }), Setup));
});

describe("the comment", () => {
  const of = (over: { message: string }) => comment({ login: "ana", repo: "acme/rocket", number: 7, site: SITE, ...over });
  it("takes a line of your own", () => assert.ok(of({ message: "Thanks {login}, {repo} is better now." }).includes("\nThanks ana, acme/rocket is better now.\n")));
  it("never repeats the title, which a stranger wrote", async () => {
    const w = world({ closed: () => [pr(7, { title: "<img src=x> @everyone" })] });
    await w.go();
    assert.ok(!w.posted[0].body.includes("everyone"));
  });
});
