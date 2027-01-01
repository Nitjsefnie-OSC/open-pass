import { skillIndex } from "@/lib/docs";

// Served at /.well-known/agent-skills/index.json (see next.config.ts rewrites).
export const dynamic = "force-static";
export const GET = () => Response.json(skillIndex(), { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400", "Access-Control-Allow-Origin": "*" } });
