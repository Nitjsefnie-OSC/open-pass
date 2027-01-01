import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "@/components/ShareSheet";
import { markStarred } from "@/components/starred";

afterEach(() => vi.unstubAllGlobals());

describe("asking for a star", () => {
  it("waits until something was shared or downloaded", () => {
    const sheet = renderToStaticMarkup(createElement(Sheet, { item: { image: "/share/demo/passport", url: "https://getopenpass.dev/@demo", text: "Hi:", name: "demo" }, onClose: () => {} }));
    expect(sheet).toContain("Copy caption");
    expect(sheet).not.toContain("Star us on GitHub");
  });

  it("remembers in the browser that the link was followed", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: (k: string, v: string) => kept.set(k, v), getItem: (k: string) => kept.get(k) ?? null });
    markStarred();
    expect([...kept]).toEqual([["open-pass-star", "yes"]]);
  });

  it("doesn't break where the browser refuses to remember", () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("private window"); } });
    expect(markStarred).not.toThrow();
  });
});
