// Thanks someone for a merged pull request, with the stamp it earned on Open Pass.
// action.yml at the top of the repository starts it. It uses nothing else in
// here, no packages and no build step: this file is exactly what runs.
//
// It never checks out or runs code from the pull request, and never repeats
// anything written in one, so it is safe on pull_request_target.

import { appendFileSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** In every comment but never seen, so running the workflow again doesn't post twice. */
export const MARK = "<!-- open-pass-action -->";
const PROJECT = "https://github.com/sjsreehari/open-pass";
/** Seconds to wait before asking again. */
const WAITS = [5, 15, 30];

/** Something the maintainer has to fix, so the run goes red instead of staying quiet. */
export class Setup extends Error {}

const pause = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

export function comment({ login, repo, number, site, message = "" }) {
  const page = `${site}/v/${repo}/${number}`, own = message.replaceAll("{login}", login).replaceAll("{repo}", repo).trim();
  return [
    MARK,
    `<a href="${page}"><img src="${site}/merged/${repo}/${number}.svg" alt="Stamp from ${repo}" width="150" align="left"></a>`,
    "",
    `### Merged! @${login}, you earned a stamp from ${repo}`,
    "",
    `It goes in your open source passport, with every other project that merged your work. **[See your stamp](${page})**`,
    ...(own ? ["", own] : []),
    "",
    `<sub>Sent by <a href="${PROJECT}">Open Pass</a>. There is nothing to sign up for.</sub>`,
  ].join("\n");
}

/**
 * Reads the event and posts at most one comment. Returns what it did, in words for the log.
 * @param {{ event: any, token: string, site: string, when?: string, message?: string, api?: string, fetch?: typeof globalThis.fetch, sleep?: (seconds: number) => Promise<unknown> }} options
 */
export async function run({ event, when = "first", message = "", token, site, api = "https://api.github.com", fetch = globalThis.fetch, sleep = pause }) {
  if (when !== "first" && when !== "every") throw new Setup(`"when" has to be first or every, not "${when}".`);
  if (!/^https?:\/\/[^\s"'<>]+$/.test(site)) throw new Setup("\"site\" has to be a web address.");
  site = site.replace(/\/+$/, "");
  const quiet = (why) => ({ commented: false, why });

  const pr = event?.pull_request;
  if (!pr) throw new Setup("This only works on pull_request_target with types: [closed].");
  if (!pr.merged) return quiet("This pull request wasn't merged.");
  const repo = event.repository.full_name, number = pr.number, login = pr.user?.login;
  if (event.repository.private) return quiet("Stamps are only for public projects.");
  if (!login || pr.user.type === "Bot" || login.endsWith("[bot]")) return quiet("Bots don't collect stamps.");

  const github = async (path, init = {}) => {
    const res = await fetch(`${api}${path}`, { ...init, signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "open-pass-action", "X-GitHub-Api-Version": "2022-11-28" } });
    if (res.status === 403 && init.method === "POST") throw new Setup("GitHub didn't let the workflow comment. It needs \"permissions: pull-requests: write\", and \"on: pull_request_target\" for pull requests from forks.");
    if (!res.ok) throw new Error(`GitHub answered ${res.status} to ${path.split("?")[0]}`);
    return res.json();
  };
  /** Whether a merge earns a stamp. The site decides, so the rules are the same everywhere. */
  const ask = async (n, waits = WAITS) => {
    for (let i = 0; ; i++) {
      let trouble;
      try {
        const res = await fetch(`${site}/api/merged/${repo}/${n}`, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "open-pass-action" } });
        const said = res.ok ? await res.json() : null;
        // "not merged" can be an answer from a moment before the merge
        if (said && said.merged !== false && typeof said.counts === "boolean") return said;
        trouble = res.ok ? "it hasn't noticed the merge yet" : `it answered ${res.status}`;
      } catch (e) {
        trouble = e.name === "TimeoutError" ? "it took too long" : "it couldn't be reached";
      }
      if (i >= waits.length) throw new Error(`Open Pass didn't say whether this counts: ${trouble}.`);
      await sleep(waits[i]);
    }
  };

  const verdict = await ask(number);
  if (!verdict.counts) return quiet(`This one doesn't earn a stamp. ${String(verdict.why ?? "")}`.trim());

  if (when === "first") {
    const q = encodeURIComponent(`repo:${repo} is:pr is:merged author:${login}`);
    const { total_count: total, items } = await github(`/search/issues?q=${q}&per_page=6`);
    const earlier = items.map((i) => i.number).filter((n) => n !== number);
    const again = quiet(`@${login} has had work merged here before. Set "when: every" to thank people each time.`);
    if (total > 5) return again;
    // a typo fix earns nothing, so what comes after one can still be their first stamp
    for (const n of earlier) if (await ask(n, []).then((v) => v.counts, () => true)) return again;
  }

  const since = pr.merged_at ? `&since=${encodeURIComponent(pr.merged_at)}` : "";
  const said = await github(`/repos/${repo}/issues/${number}/comments?per_page=100${since}`);
  if (said.some((c) => c.body?.includes(MARK) && c.user?.type === "Bot")) return quiet("The comment is already there.");
  await github(`/repos/${repo}/issues/${number}/comments`, { method: "POST", body: JSON.stringify({ body: comment({ login, repo, number, site, message }) }) });
  return { commented: true, why: `Thanked @${login} for #${number}.` };
}

// ── In a workflow ──
/** The log reads lines starting with :: as commands, so what goes in it stays on one line. */
const line = (s) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const note = (file, text) => file && appendFileSync(file, `${text}\n`);

async function main(env) {
  const out = (commented) => note(env.GITHUB_OUTPUT, `commented=${commented}`);
  try {
    if (env.GITHUB_SERVER_URL && env.GITHUB_SERVER_URL !== "https://github.com") throw new Setup("Open Pass only reads github.com.");
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    const done = await run({ event, when: env.INPUT_WHEN || "first", message: env.INPUT_MESSAGE, token: env.INPUT_TOKEN, site: env.INPUT_SITE || "https://getopenpass.dev", api: env.GITHUB_API_URL });
    console.log(`::notice title=Open Pass::${line(done.why)}`);
    out(done.commented);
  } catch (e) {
    out(false);
    // a thank-you that doesn't work out is no reason for a red cross on someone's merge
    console.log(`::${e instanceof Setup ? "error" : "warning"} title=Open Pass::${line(e.message)}`);
    if (e instanceof Setup) process.exitCode = 1;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.env);
