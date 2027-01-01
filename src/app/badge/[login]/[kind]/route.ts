import { careerBadge, careerSvg } from "@/lib/badge/badges";
import { isValidLogin } from "@/lib/config";
import { image } from "@/lib/respond";

type Ctx = { params: Promise<{ login: string; kind: string }> };

// Career totals: /badge/<login>/merged.svg
// Crew wings: /badge/<login>/crew.svg
// Before a badge is earned the address still gives a picture: the empty place for it, and what it takes
export async function GET(req: Request, { params }: Ctx) {
  const { login, kind } = await params;
  const q = new URL(req.url).searchParams;
  return image(async () => {
    if (!isValidLogin(login)) return null;
    const b = await careerBadge(login, kind.replace(/\.svg$/i, "").toLowerCase());
    if (!b) return null;
    const title = b.earned ? `@${login}: ${b.value} ${b.label}` : `${b.title}: @${login} hasn't earned this badge yet. It takes ${b.next?.need}`;
    return careerSvg(b.crew?.login ?? login, b, title, Math.min(800, Math.max(60, Number(q.get("size")) || 180)), q.get("still") !== "1");
  });
}
