import { mergeStamp, readMerge } from "@/lib/merged";
import { image } from "@/lib/respond";
import { tileSvg } from "@/lib/stamp/render";

type Ctx = { params: Promise<{ owner: string; repo: string; file: string }> };

// /merged/{owner}/{repo}/{number}.svg : the stamp one pull request earned.
// Our GitHub Action puts it in a comment, so this address has to keep working.
export async function GET(_req: Request, { params }: Ctx) {
  const { owner, repo, file } = await params;
  const [, number] = /^(\d{1,10})\.svg$/.exec(file) ?? [];
  return image(async () => {
    const merge = number ? await readMerge(owner, repo, Number(number)) : null;
    const stamp = merge && (await mergeStamp(merge));
    return stamp && tileSvg(stamp, 200);
  });
}
