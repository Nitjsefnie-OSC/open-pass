# Add Open Pass to your project

When you merge someone's first pull request, they get one comment: they earned a stamp from your project. The stamp goes into their open source passport, next to every other project that merged their work.

Your project already has a stamp. Open Pass draws one for every public repository on GitHub. The steps here let people know about it and make it yours.

| Step | File | Needed? |
| --- | --- | --- |
| [Thank people when you merge](#1-thank-people-when-you-merge) | `.github/workflows/open-pass.yml` | This is the one that matters |
| [Tell people before they contribute](#2-tell-people-before-they-contribute) | `CONTRIBUTING.md` or `README.md` | Optional |
| [Design your own stamp](#3-design-your-own-stamp) | `.github/open-pass.json` | Optional |

## Before you start

- The repository is public and on github.com. GitHub Enterprise Server doesn't work.
- You can push to its default branch, or open a pull request to it.
- GitHub Actions is turned on. If your organisation only allows chosen actions, allow `sjsreehari/open-pass`.

## 1. Thank people when you merge

Save this as `.github/workflows/open-pass.yml` on your main branch:

```yaml
name: Open Pass
on:
  push:
    branches: [main, master]
permissions:
  pull-requests: write
jobs:
  stamp:
    runs-on: ubuntu-latest
    steps:
      - uses: sjsreehari/open-pass@v1
```

There is no secret to add. It starts with the next pull request you merge, and leaves old ones alone.

It runs on a push to the branches in `branches`, which is what a merge is. If you merge into another branch, such as `develop`, put its name there.

### Settings

All are optional and go under `with:`.

| Name | What it does | Without it |
| --- | --- | --- |
| `when` | `first` comments on someone's first merge that earns a stamp. `every` comments on each one that does | `first` |
| `message` | A line of your own at the end. `{login}` and `{repo}` are filled in | nothing |
| `token` | What the comment is posted with | the one GitHub gives every workflow |
| `site` | For people who run their own copy of Open Pass | `https://getopenpass.dev` |

```yaml
      - uses: sjsreehari/open-pass@v1
        with:
          when: every
          message: "Thanks {login}! Come say hi in our Discord."
```

The output `commented` is `true` when it posted a comment and `false` when it didn't.

### When it stays quiet

- You pushed without merging a pull request, or a bot opened the pull request.
- The merge doesn't earn a stamp, such as a typo fix or the owner's own work. See [What counts](what-counts.md).
- The person earned a stamp from your project before, unless you set `when: every`.
- The project is private, or the comment is already there.

If a workflow of yours merges pull requests with the token GitHub gives it, nothing runs at all. GitHub doesn't let one workflow start another that way.

The log of the run says which one it was. If Open Pass can't be reached you get a warning, not a failed run.

### Is it safe?

Yes. It runs after a merge, on your own branch, so nothing from a stranger can start it. It doesn't use `pull_request_target`, the risky event GitHub blocks in public projects.

- It never checks out any code, and doesn't repeat a title, branch name or anything else a stranger wrote.
- Its only permission is to write on pull requests.
- It has no packages and no build step. [`action/index.mjs`](../action/index.mjs) is exactly what runs.
- It tells Open Pass your repository's name and the pull request's number, which are both public. Your token only goes to GitHub.

To pin it, use a commit in place of `v1`. This prints the commit `v1` points to now:

```bash
git ls-remote https://github.com/sjsreehari/open-pass refs/tags/v1
```

## 2. Tell people before they contribute

A line in `CONTRIBUTING.md`, or in the contributing part of your README, is enough:

```md
Your first merged pull request here earns you a stamp in your [open source passport](https://getopenpass.dev). There is nothing to sign up for.
```

You can also say it with a small badge from shields.io:

```md
[![Contributors earn an Open Pass stamp](https://img.shields.io/badge/contributors_earn-a_stamp-7a3fe0)](https://getopenpass.dev)
```

## 3. Design your own stamp

Without a design, the stamp takes its ink from your avatar and its crest from your name. To choose them yourself, use the [stamp designer](https://getopenpass.dev/studio) and commit the file it makes as `.github/open-pass.json`.

Every field is explained in [Design your stamps](stamp-design.md).

## Check that it works

1. Open the **Actions** tab. The push that added the file already started an **Open Pass** run. A green one whose log says "No pull request was merged in this push" means it is set up right. If you added the file with a pull request, the log says why that one earned nothing.
2. Merge a pull request from someone else that changes at least three lines.
3. Look at the new run. Its log says what it did and why.

You can ask about any merged pull request at any time. This changes nothing and comments nowhere:

```bash
curl -sL https://getopenpass.dev/api/merged/sjsreehari/open-pass/15
```

```json
{"merged":true,"counts":true}
```

`counts` says whether it earns a stamp. When it doesn't, `why` says the reason.

## Remove it

Delete `.github/workflows/open-pass.yml`. Comments already posted stay, and people keep the stamps they earned.
