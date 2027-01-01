import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

// A page drawn on the server can show a component from a "use client" file, but
// anything else it takes from there, like a list, arrives as an empty stand-in
// and breaks the page. Types and the build don't notice, so this does.

const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => join("src", f));
const code = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const inBrowser = (f: string) => code.get(f)!.startsWith('"use client"');
const find = (from: string, name: string) => {
  const at = name.startsWith("@/") ? join("src", name.slice(2)) : name.startsWith(".") ? join(dirname(from), name) : null;
  return at && [`${at}.ts`, `${at}.tsx`, join(at, "index.ts"), join(at, "index.tsx")].find((f) => existsSync(f));
};

type Import = { to: string; names: string[] };
const imports = (f: string): Import[] =>
  ts.createSourceFile(f, code.get(f)!, ts.ScriptTarget.Latest).statements.flatMap((s) => {
    if (!ts.isImportDeclaration(s) || s.importClause?.isTypeOnly) return [];
    const to = find(f, (s.moduleSpecifier as ts.StringLiteral).text), named = s.importClause?.namedBindings;
    return to ? [{ to, names: named && ts.isNamedImports(named) ? named.elements.filter((e) => !e.isTypeOnly).map((e) => (e.propertyName ?? e.name).text) : [] }] : [];
  });

it("keeps lists and helpers the server needs out of browser files", () => {
  // everything Next draws on the server, followed through to the first browser file
  const seen = new Set<string>(), queue = files.filter((f) => /[\\/](page|layout|route|not-found|loading|sitemap|robots)\.tsx?$/.test(f) && !inBrowser(f));
  const wrong: string[] = [];
  for (let f = queue.pop(); f; f = queue.pop()) {
    if (seen.has(f)) continue;
    seen.add(f);
    for (const { to, names } of imports(f)) {
      if (!inBrowser(to)) queue.push(to);
      // components are written LikeThis
      else wrong.push(...names.filter((n) => !/^[A-Z][a-z]/.test(n)).map((n) => `${f} takes ${n} from ${to}`));
    }
  }
  expect(seen.size).toBeGreaterThan(50);
  expect(wrong).toEqual([]);
});
