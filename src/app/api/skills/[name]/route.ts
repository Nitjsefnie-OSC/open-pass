import { SKILLS, skillText } from "@/lib/docs";
import { markdown } from "@/lib/llms";

// Served at /.well-known/agent-skills/<name>/SKILL.md (see next.config.ts rewrites).
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SKILLS.map((name) => ({ name }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params, skill = SKILLS.find((s) => s === name);
  return skill ? markdown(skillText(skill)) : new Response("No such skill\n", { status: 404 });
}
