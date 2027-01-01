# Quick start

Pick the one that fits you. Each takes a few minutes.

## Show your own open source work

You need a GitHub username and a README to put the badge in.

1. Open `https://getopenpass.dev/@USERNAME` with your username. That is your passport.
2. Copy this, put your username in both places, and paste it into your README:

   ```html
   <a href="https://getopenpass.dev/@USERNAME/badges?badge=merged"><img src="https://getopenpass.dev/badge/USERNAME/merged.svg" alt="Pull requests merged into open source" width="160"></a>
   ```

3. Commit. GitHub shows the badge, and the number goes up on its own from then on.

Your profile README is the one in the repository named exactly like your username, such as `ada/ada`.

Nothing merged yet? The badge shows an empty place and what it takes, never a 0. It turns into the real badge by itself.

More badges, sizes and a banner: [README badges](badges.md).

## Thank people who contribute to your project

You need a public repository on github.com that you can push to.

1. Save this as `.github/workflows/open-pass.yml`:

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

2. If your main branch isn't called `main` or `master`, put its name in `branches`.
3. Commit it to that branch.

The next time you merge someone's first pull request, they get a comment with their stamp. Nobody has to sign up, including you.

Settings, safety and your own design: [Add Open Pass to your project](add-to-your-project.md).

## Ask an AI assistant to do it

Paste one of these into Claude, ChatGPT, Copilot, Cursor or any assistant that can read a web page.

For your profile README:

```text
Improve my GitHub profile README. My username is USERNAME.
Read https://getopenpass.dev/@USERNAME/readme.md first. It lists the open source badges I have really earned, with the Markdown for each.
Add at most four of them under a short "Open source" heading, keep the links and the alt text, and don't claim anything the badges don't show.
```

For a project you maintain:

```text
Add Open Pass to this repository so contributors get a stamp when their pull request is merged.
Read https://getopenpass.dev/docs/ai-agents.md and follow it.
Show me the changes before you commit anything.
```

## Look around first

`demo` is a sample person with made-up projects, so you can see everything without using a real name:

- [The sample passport](https://getopenpass.dev/@demo)
- [Its badges](https://getopenpass.dev/@demo/badges)
- [The list an assistant reads](https://getopenpass.dev/@demo/readme.md)

Don't leave `demo` in a real README.
