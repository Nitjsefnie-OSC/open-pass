# Open Pass stamps

When you merge someone's first pull request, this GitHub Action leaves one comment: they earned a stamp from your project.

<img src="https://getopenpass.dev/press/merge.svg?repo=tidewater/tide&kind=fix" alt="A sample stamp for a bug fix, from a made-up project" width="170">

> ### Merged! @demo, you earned a stamp from tidewater/tide
>
> It goes in your open source passport, with every other project that merged your work. **See your stamp**

The stamp goes in their [Open Pass](https://getopenpass.dev), a passport made from the pull requests other projects merged. It's free, and nobody has to sign up.

## Add it to your project

Save this as `.github/workflows/open-pass.yml` and commit it. That's all.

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

It starts with the next pull request you merge. If you merge into another branch, such as `develop`, put its name in `branches`.

## Settings

All of them are optional. They go under `with:`.

| Name | What it does | Without it |
| --- | --- | --- |
| `when` | `first` comments only on someone's first merge that earns a stamp. `every` comments on each one that does. | `first` |
| `message` | A line of your own at the end. `{login}` and `{repo}` are filled in. | nothing |
| `token` | What the comment is posted with. | the one GitHub gives every workflow |
| `site` | For people who run their own copy of Open Pass. | `https://getopenpass.dev` |

```yaml
      - uses: sjsreehari/open-pass@v1
        with:
          message: "Thanks {login}! Come say hi in our Discord."
```

The output `commented` is `true` when a comment was posted.

## Design your stamp

Every project already has a stamp. To choose your own inks, shapes and words, use the [stamp designer](https://getopenpass.dev/studio) and commit the file it gives you.

## When it stays quiet

- You pushed without merging a pull request.
- The pull request was opened by a bot.
- The merge doesn't earn a stamp, such as a typo fix or the owner's own work. [What counts](https://getopenpass.dev/how-it-works).
- They earned a stamp from your project before, unless you set `when: every`.
- The project is private.
- The comment is already there.

If a workflow of yours merges pull requests with the token GitHub gives it, nothing runs at all: GitHub doesn't let one workflow start another that way.

The run's log says which one it was. If Open Pass can't be reached, you get a warning and no red cross.

## Is it safe?

Yes. It runs after a merge, on your own branch, so nothing from a stranger can start it. It doesn't use `pull_request_target`, the risky event GitHub blocks in public projects.

- It never checks out any code, and never repeats a title, a branch name or anything else a stranger wrote.
- Its only permission is to write on pull requests.
- It has no packages and no build step. [`index.mjs`](index.mjs) is exactly what runs, started by [`action.yml`](../action.yml).
- It tells Open Pass your project's name and the pull request's number, both public already. Your token only goes to GitHub.

To pin it, use a commit in place of `v1`.

## What it costs

Nothing for public projects: GitHub runs their workflows for free. A run takes less than a minute, and there is one for each push to your main branch.

## Working on it

The tests are in [`tests/action.test.ts`](../tests/action.test.ts), and `npm test` runs them. Projects use the `v1` tag, so a change reaches them only when that tag is moved.

[MIT](../LICENSE)
