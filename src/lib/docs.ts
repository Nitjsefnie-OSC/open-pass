import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";
import { appUrl } from "./config";
import { REPO_URL } from "./seo";

// The written docs. The files in docs/ are what people read on GitHub, the same
// files become pages at /docs, and /docs/<name>.md gives them to AI assistants
// as they are. Every page made from them is made ahead of time, so the files are
// only read during a build.

type Doc = { slug: string; file: string; title: string; description: string; group: string };
const doc = (slug: string, title: string, description: string, group: string): Doc => ({ slug, file: slug === "index" ? "README" : slug, title, description, group });

/** In reading order. `title` is the short name in lists: the page's own heading is in its file. */
export const DOCS: Doc[] = [
  doc("index", "Overview", "Everything Open Pass can do for a README or a repository, and where to read about it.", "Start here"),
  doc("quick-start", "Quick start", "Put an open source badge in your README, or thank contributors to your project, in a few minutes.", "Start here"),
  doc("badges", "README badges", "Every GitHub README badge, its address, sizes and what each metal takes.", "Start here"),
  doc("add-to-your-project", "Add it to your project", "Thank open source contributors when you merge their first pull request, with one GitHub Actions workflow file.", "For maintainers"),
  doc("stamp-design", "Design your stamps", "Every field of .github/open-pass.json: inks, crest, shapes, names and their limits.", "For maintainers"),
  doc("ai-agents", "Guide for AI agents", "Steps for an AI coding assistant to add Open Pass to a GitHub repository or a README, with the rules to follow.", "For AI assistants"),
  doc("what-counts", "What counts", "Which pull requests earn a stamp, how work is sorted into kinds, and how stamps and visas grow.", "Reference"),
  doc("api", "Addresses and API", "Every picture address and JSON answer, with sizes, errors and limits. No key needed.", "Reference"),
  doc("verify", "Check a stamp yourself", "How stamps are signed, and how to check one with a few lines of Node.js.", "Reference"),
  doc("self-hosting", "Run your own copy", "Run Open Pass on your computer, a server or Vercel, with every setting explained.", "Run it and change it"),
  doc("architecture", "How it is built", "How a merge becomes a badge, where things are in the code, and where to start a change.", "Run it and change it"),
  doc("troubleshooting", "Troubleshooting", "Why a badge, a comment or a stamp design isn't showing up, and what to do.", "Run it and change it"),
];
export const findDoc = (slug: string) => DOCS.find((d) => d.slug === slug);
export const docPath = (slug: string) => (slug === "index" ? "/docs" : `/docs/${slug}`);
export const docOnGitHub = (d: Doc) => `${REPO_URL}/blob/main/docs/${d.file}.md`;

const read = (d: Doc) => readFileSync(join(process.cwd(), "docs", `${d.file}.md`), "utf8").replaceAll("\r\n", "\n");

/** Where a link written for GitHub leads from here. Files outside docs/ are only on GitHub. */
function follow(href: string, page: (slug: string) => string): string {
  if (href.startsWith("../")) return `${REPO_URL}/blob/main/${href.slice(3)}`;
  const [, file, hash = ""] = /^([\w-]+)\.md(#.*)?$/.exec(href) ?? [];
  return file ? page(file === "README" ? "index" : file) + hash : href;
}

/** A page as plain Markdown. Its links are whole addresses, so it can be read anywhere. */
export const docText = (d: Doc) => read(d).replace(/\]\(([^()\s]+)\)/g, (_, href: string) => `](${follow(href, (slug) => `${appUrl()}/docs/${slug}.md`)})`);

/** The same ids GitHub gives headings, so a link works in both places. */
export const headingId = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");

const marked = new Marked({
  walkTokens(token) {
    if (token.type === "link") token.href = follow(token.href, docPath);
  },
  renderer: {
    heading({ tokens, depth, text }) {
      return `<h${depth} id="${headingId(text)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
    },
    code({ text, lang }) {
      const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `<div class="doc-code${lang === "text" ? " is-text" : ""}"><pre tabindex="0"><code>${safe}</code></pre><button type="button">Copy</button></div>\n`;
    },
    table({ header, rows }) {
      const cells = (row: typeof header, tag: string) => `<tr>${row.map((c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`).join("")}</tr>`;
      return `<div class="doc-table" tabindex="0"><table><thead>${cells(header, "th")}</thead><tbody>${rows.map((r) => cells(r, "td")).join("")}</tbody></table></div>\n`;
    },
  },
});
/** A page as HTML. Only ever given our own files. */
export const docHtml = (d: Doc) => marked.parse(read(d), { async: false });

// ── Skills ──
// https://github.com/cloudflare/agent-skills-discovery-rfc: how an agent finds
// out what a website can teach it. The files are the ones in skills/.

export const SKILLS = ["add-open-pass", "github-readme-badges"] as const;
export const skillText = (name: (typeof SKILLS)[number]) => readFileSync(join(process.cwd(), "skills", name, "SKILL.md"), "utf8").replaceAll("\r\n", "\n");

export const skillIndex = () => ({
  $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
  skills: SKILLS.map((name) => {
    const text = skillText(name);
    return {
      name,
      type: "skill-md",
      description: /^description: (.+)$/m.exec(text)?.[1] ?? "",
      url: `/.well-known/agent-skills/${name}/SKILL.md`,
      digest: `sha256:${createHash("sha256").update(text).digest("hex")}`,
    };
  }),
});
