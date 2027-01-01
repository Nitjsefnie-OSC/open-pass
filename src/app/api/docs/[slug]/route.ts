import { DOCS, docText, findDoc } from "@/lib/docs";
import { markdown } from "@/lib/llms";

// Served at /docs/<name>.md (see next.config.ts rewrites): one page of the docs as plain Markdown.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => DOCS.map(({ slug }) => ({ slug }));

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const doc = findDoc((await params).slug);
  return doc ? markdown(docText(doc)) : new Response("No such page\n", { status: 404 });
}
