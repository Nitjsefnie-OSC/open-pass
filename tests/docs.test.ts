import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import * as page from "@/app/api/docs/[slug]/route";
import * as index from "@/app/api/skills/route";
import * as skill from "@/app/api/skills/[name]/route";
import sitemap from "@/app/sitemap";
import { appUrl } from "@/lib/config";
import { parseDesign, SHAPES } from "@/lib/design/schema";
import { DOCS, docHtml, docPath, docText, headingId, SKILLS } from "@/lib/docs";
import { assistantPrompt, BADGE_GUIDE, mergeWorkflow, projectPrompt } from "@/lib/guide";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { CLASSES, KINDS } from "@/lib/work";

const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const SITE = "https://getopenpass.dev";
const files = ["README.md", "AGENTS.md", "CONTRIBUTING.md", "action/README.md", ...DOCS.map((d) => `docs/${d.file}.md`), ...SKILLS.map((s) => `skills/${s}/SKILL.md`)];
/** Code blocks of one language, without the indent they have inside a list. */
const blocks = (text: string, lang: string) =>
  [...text.matchAll(new RegExp(`^( *)\`\`\`${lang}\\n([\\s\\S]*?)\\n\\1\`\`\`$`, "gm"))].map(([, pad, code]) => code.replace(new RegExp(`^${pad}`, "gm"), ""));
const headings = (text: string) => [...text.replace(/^ *```[\s\S]*?^ *```$/gm, "").matchAll(/^#+ (.+)$/gm)].map((m) => headingId(m[1]));

it("lists every page there is", () => {
  expect(readdirSync("docs").filter((f) => f.endsWith(".md")).sort()).toEqual(DOCS.map((d) => `${d.file}.md`).sort());
  expect(readdirSync("skills").sort()).toEqual([...SKILLS].sort());
  const overview = read("docs/README.md");
  for (const d of DOCS.slice(1)) expect(overview).toContain(`](${d.file}.md)`);
});

describe.each(files)("%s", (file) => {
  const text = read(file);
  it("links to files and headings that exist", () => {
    for (const [, href] of text.replace(/^ *```[\s\S]*?^ *```$/gm, "").matchAll(/\]\(([^()\s]+)\)/g)) {
      if (/^[a-z]+:/.test(href)) continue;
      const [path, hash] = href.split("#"), to = path ? join(dirname(file), path) : file;
      expect(existsSync(to), `${href} in ${file}`).toBe(true);
      if (hash) expect(headings(read(to)), `${href} in ${file}`).toContain(hash);
    }
  });
  it("gives the workflow the site gives", () => {
    for (const code of blocks(text, "yaml").filter((c) => c.startsWith("name: Open Pass"))) expect(code).toBe(mergeWorkflow);
  });
  it("gives the prompts the site gives", () => {
    for (const code of blocks(text, "text")) expect([projectPrompt(SITE), assistantPrompt(SITE, "USERNAME")]).toContain(code);
  });
  it("has JSON that can be copied", () => {
    for (const code of blocks(text, "json")) expect(() => JSON.parse(code)).not.toThrow();
  });
});

describe("what the docs say is what the code does", () => {
  const design = read("docs/stamp-design.md");
  it("the example design is used in full", () => {
    const example = JSON.parse(blocks(design, "json")[0]);
    expect(parseDesign(example)).toEqual(example);
  });
  it("names every shape, kind and class", () => {
    for (const word of [...SHAPES, ...KINDS, ...CLASSES]) expect(design).toContain(`\`${word}\``);
  });
  it("has every badge with the numbers it takes", () => {
    const rows = [...read("docs/badges.md").matchAll(/^\| [^|]+ \| `(\w+)` \| (.+) \|$/gm)].map(([, kind, steps]) => [kind, steps.split(" | ")]);
    const short = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n));
    expect(rows).toEqual(BADGE_GUIDE.map((b) => [b.kind, b.steps.map((n) => (b.kind === "top" ? b.step(n) : short(n)))]));
  });
});

describe("for AI assistants", () => {
  it("every page is there as plain text with whole addresses", async () => {
    for (const d of DOCS) {
      const res = await page.GET(new Request("http://localhost"), { params: Promise.resolve({ slug: d.slug }) }), body = await res.text();
      expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
      expect(body).toBe(docText(d));
      for (const [, href] of body.replace(/^ *```[\s\S]*?^ *```$/gm, "").matchAll(/\]\(([^()\s]+)\)/g)) expect(href).toMatch(/^(https?:\/\/|#)/);
    }
  });
  it("llms.txt leads to all of them and to the workflow", () => {
    const short = llmsTxt();
    for (const d of DOCS) expect(short).toContain(`${appUrl()}/docs/${d.slug}.md`);
    expect(short).toContain(mergeWorkflow);
    expect(llmsFullTxt()).toContain("# Guide for AI agents");
  });
  it("search engines hear of every page", () => {
    const listed = sitemap().map((p) => p.url);
    for (const d of DOCS) expect(listed).toContain(`${appUrl()}${docPath(d.slug)}`);
  });
  it("skills can be found, and match what they are listed with", async () => {
    const { $schema, skills } = await index.GET().json();
    expect($schema).toBe("https://schemas.agentskills.io/discovery/0.2.0/schema.json");
    expect(skills).toHaveLength(SKILLS.length);
    for (const s of skills) {
      const body = await (await skill.GET(new Request("http://localhost"), { params: Promise.resolve({ name: s.name }) })).text();
      expect(body).toContain(`name: ${s.name}\n`);
      expect(s.description.length).toBeGreaterThan(50);
      expect(s.description.length).toBeLessThanOrEqual(1024);
      expect(s.digest).toBe(`sha256:${createHash("sha256").update(body).digest("hex")}`);
      expect(s.url).toBe(`/.well-known/agent-skills/${s.name}/SKILL.md`);
    }
  });
  it("nobody's project is changed without a yes", () => {
    expect(read("skills/add-open-pass/SKILL.md")).toMatch(/Go on only after a yes/);
    expect(read("docs/ai-agents.md")).toMatch(/Don't add it without a yes/);
  });
});

it("pages have no broken pieces", () => {
  for (const d of DOCS) {
    const html = docHtml(d);
    expect(html).toMatch(/^<h1 id=/);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toMatch(/href="(?!https:)[^"]*\.md[#"]|<script|undefined/);
  }
});
