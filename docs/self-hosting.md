# Run your own copy

Open Pass is open source under the [MIT licence](../LICENSE). You only need your own copy to change the code or to run it privately. To use badges or the GitHub Action, you don't.

## On your computer

You need [Node.js](https://nodejs.org) 22.18 or newer and Git.

```bash
git clone https://github.com/sjsreehari/open-pass.git
cd open-pass
npm install
cp .env.example .env.local
npm run keygen
npm run dev
```

Open http://localhost:3000/@demo. The sample passport works right away.

To look up real people, make a [fine-grained token](https://github.com/settings/personal-access-tokens) with **public read-only access** and nothing else. Put it in `.env.local` as `GITHUB_TOKEN` and restart.

## Settings

They go in `.env.local`, which Git ignores. Never commit it.

| Name | Needed | What it is |
| --- | --- | --- |
| `GITHUB_TOKEN` | For real people, on your computer | Reads public data from GitHub |
| `UPSTREAM_SIGNING_SEED` | Yes | Signs the proof behind each stamp. `npm run keygen` makes one |
| `UPSTREAM_KEY_ID` | No | The name of that key. `key-1` without it |
| `NEXT_PUBLIC_APP_URL` | On a server | The address people use, such as `https://passport.example.com`. It goes into badge code, proofs and search tags |
| `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID`, `GITHUB_APP_PRIVATE_KEY` | On Vercel's production environment | A GitHub App that reads public data, in place of the token |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | No | [Upstash Redis](https://upstash.com), so several servers share the live count, the total and the lookup limits. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` work too |

Keep the signing seed safe and don't change it. Proofs people already downloaded can only be checked with the key they were signed with.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site and reloads as you edit |
| `npm run check` | Checks types and lint |
| `npm test` | Runs the tests in a few seconds, without asking GitHub |
| `npm run build` | Builds the site for production |
| `npm start` | Serves what you built |
| `npm run test:e2e` | Opens what you built in real browsers. Run `npx playwright install` once first |
| `npm run keygen` | Makes a signing seed if there is none |
| `npm run icons` | Redraws the logo files |

## Put it on a server

```bash
npm ci
npm run build
npm start
```

Set `NEXT_PUBLIC_APP_URL` before you build, because pages made ahead of time have it inside them. Put a proxy with HTTPS in front that sets `X-Real-IP` itself and replaces what a visitor sends. The limits for each visitor depend on that header.

## Put it on Vercel

1. Import the repository in Vercel.
2. Create a GitHub App that can read public data, and install it on an account. Its token has room for more requests than a personal one.
3. Add the GitHub App settings, the signing seed and `NEXT_PUBLIC_APP_URL` to the production environment.
4. Deploy.

`GITHUB_TOKEN` is ignored in Vercel's production environment on purpose. A personal token can often write to its owner's repositories, and a public site shouldn't hold one.

[`scripts/vercel-setup.ps1`](../scripts/vercel-setup.ps1) does step 3 on Windows, and offers to connect Upstash Redis.

## Use the GitHub Action with your copy

```yaml
      - uses: sjsreehari/open-pass@v1
        with:
          site: https://passport.example.com
```

The link under the comment still goes to this project.
