import { GitHubError } from "@/lib/github";
import { makeRoom, readMerge } from "@/lib/merged";
import { within } from "@/lib/visitor";

type Ctx = { params: Promise<{ owner: string; repo: string; number: string }> };
const say = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// GET /api/merged/{owner}/{repo}/{number}: does this pull request earn a stamp, and if not, why?
// Our GitHub Action asks before it says anything to anyone, so this answer has to keep its shape.
export async function GET(_req: Request, { params }: Ctx) {
  const { owner, repo, number } = await params;
  if (!/^\d{1,10}$/.test(number)) return say({ error: "not a pull request" }, 400);
  try {
    if (!(await within("merged", 300))) return say({ error: "slow down" }, 429);
    const merge = await readMerge(owner, repo, Number(number));
    if (!merge) return say({ error: "GitHub doesn't know this pull request" }, 404);
    await makeRoom(merge);
    return say({ merged: merge.pull.merged, counts: !merge.why, ...(merge.why && { why: merge.why }) });
  } catch (e) {
    if (e instanceof GitHubError) return say({ error: e.message }, 503);
    console.error(e);
    return say({ error: "couldn't read this" }, 500);
  }
}
