# Check a stamp yourself

Anyone can copy a picture. So each stamp links to a page that reads GitHub again, and comes with a signed file you can check without trusting our website.

## The quick way

Open [getopenpass.dev/verify](https://getopenpass.dev/verify) and paste a badge, a passport link or a pull request.

## The signed file

| For | Address |
| --- | --- |
| One pull request | `https://getopenpass.dev/v/OWNER/REPO/NUMBER/credential.json` |
| A whole stamp | `https://getopenpass.dev/credential/LOGIN/OWNER/REPO/WORK` |

It is an [Open Badges 3.0](https://www.imsglobal.org/spec/ob/v3p0/) style credential with our own kind of signature, so general badge tools can read what it says but need the steps below to check it. It names:

- `credentialSubject.id`: the GitHub profile it belongs to
- `evidence`: the pull requests, with who merged them, when, and the merge commit
- `issuer.id`: `https://getopenpass.dev`
- `proof`: the signature

Sample stamps from `demo` aren't signed.

## How it is signed

| Part | What is used |
| --- | --- |
| Signature | Ed25519 |
| What is signed | The whole file without `proof`, as canonical JSON ([RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)) |
| `proof.proofValue` | The signature, in base64url |
| Public key | [`/.well-known/open-pass-keys.json`](https://getopenpass.dev/.well-known/open-pass-keys.json), the one whose `kid` is after the `#` in `proof.verificationMethod` |

`proof.type` is `upstream-ed25519-jcs-v1`. Upstream was the project's first name, and it stays so older files still check out.

## Check one with Node.js

Save this as `verify.mjs`. It uses nothing but Node:

```js
import { createPublicKey, verify } from "node:crypto";

// RFC 8785: keys sorted, no spaces
const canonical = (v) =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`
  : JSON.stringify(v);

const { proof, ...stamp } = await (await fetch(process.argv[2])).json();
const { keys } = await (await fetch("https://getopenpass.dev/.well-known/open-pass-keys.json")).json();
const key = keys.find((k) => k.kid === proof.verificationMethod.split("#")[1]);

const ok = verify(null, Buffer.from(canonical(stamp)), createPublicKey({ key, format: "jwk" }), Buffer.from(proof.proofValue, "base64url"));
console.log(ok ? `Real: ${stamp.name}, ${stamp.credentialSubject.id}` : "Not signed by Open Pass");
```

```bash
node verify.mjs https://getopenpass.dev/v/sjsreehari/open-pass/15/credential.json
```

Change one letter in the file and it says "Not signed by Open Pass".

Always take the key from `getopenpass.dev` and not from an address inside the file, or anyone could sign with a key of their own.

## What it proves

The signature says that Open Pass read this from GitHub's public record. It doesn't say the change was good, or that the GitHub account belongs to the person who showed you the file. To be sure of that, ask them to do something only the account's owner can.
