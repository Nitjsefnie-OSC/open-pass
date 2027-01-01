# How it is built

A map for anyone who wants to change the code. The short version, with the rules for working on it, is in [AGENTS.md](../AGENTS.md). How to send a change is in [CONTRIBUTING.md](../CONTRIBUTING.md).

Open Pass is a [Next.js](https://nextjs.org) site with React and Tailwind CSS. There is no database of people. A passport is made from GitHub's public record when someone opens it, and every picture is drawn by code.

## From a merge to a badge

1. **A request comes in.** Pages are in `src/app/[lang]`. Pictures and JSON are `route.ts` files next to it.
2. **GitHub is asked.** `src/lib/github.ts` searches for merged public pull requests by that person outside their own repositories. The answer is kept for hours, so most requests ask GitHub nothing.
3. **The rules are applied.** `rejection()` in `src/lib/passport.ts` is the only place that decides what counts. `src/lib/work.ts` decides the kind of work.
4. **The project's design is added.** `src/lib/design` reads `.github/open-pass.json` and fills the gaps.
5. **It is drawn.** Each drawing is a function that returns an SVG string. PNG, WebP and GIF files are made from the same SVG.

Pages and pictures both go through `src/lib/documents.ts`, so a badge can't say something its page doesn't.

## Where things are

| Path | What is in it |
| --- | --- |
| `src/app/[lang]` | Pages, in English, Spanish, German and French |
| `src/app/badge`, `stamp`, `visa`, `passport`, `merged` | Picture addresses people use in READMEs |
| `src/app/api` | JSON and Markdown answers |
| `src/components` | What pages are made of |
| `src/lib/github.ts` | Every question we ask GitHub |
| `src/lib/passport.ts`, `work.ts`, `maintainer.ts` | The rules |
| `src/lib/badge`, `stamp`, `visa`, `travel` | The drawings |
| `src/lib/design` | The format and the defaults of project designs |
| `src/lib/credential.ts`, `jcs.ts` | Signed proof |
| `src/lib/guide.ts` | Facts shared by pages, `llms.txt` and `readme.md` |
| `src/lib/docs.ts` | The list of these docs |
| `src/lib/words` | Translations |
| `action.yml`, `action/` | The GitHub Action |
| `docs/` | These docs, also shown at [getopenpass.dev/docs](https://getopenpass.dev/docs) |
| `skills/` | Skills for AI agents |
| `tests/` | Tests that run without the internet |
| `e2e/` | Tests that open the built pages in Chromium, Firefox and WebKit |

## Choices worth knowing

**No accounts.** Only public data is read, so there is nothing to sign in to and no access to lose. The username and merge count of an opened passport are kept for the total on the home page.

**Nothing to trust blindly.** A badge links to its pull requests, and a [signed file](verify.md) can be checked without us.

**Addresses are promises.** Badges live in READMEs we can't edit. `tests/addresses.test.ts` fails when an old address stops working.

**The Action has no packages.** People run `action/index.mjs` with permission to comment on their pull requests. It is one file they can read in a few minutes, and other projects get a change only when the `v1` tag moves.

**Limits protect everyone.** GitHub gives us a fixed number of requests an hour. `src/lib/visitor.ts` limits how many different things one visitor can look up, and `src/lib/gate.ts` lets only a few pictures be drawn at once.

**Pages load nothing from elsewhere** except profile pictures from GitHub. Drawings can't run scripts at all. Both rules are in `next.config.ts` and `src/lib/svg.ts`.

## Common changes

| You want to | Start here |
| --- | --- |
| Change what counts | `rejection()` in `src/lib/passport.ts`, then `RULES` in `src/lib/guide.ts` and [What counts](what-counts.md) |
| Change how a badge looks | `src/lib/badge`, then raise `ART` in `src/lib/config.ts` |
| Add words to a page | Write English inside `t("…")`, then add it to every file in `src/lib/words` |
| Change these docs | The file in `docs/`. A new page also goes in `src/lib/docs.ts` and `docs/README.md` |
| Change what assistants are told | `src/lib/guide.ts` for facts, `docs/ai-agents.md` and `skills/` for steps |

Before you send it, run `npm run check`, `npm test` and `npm run build`.
