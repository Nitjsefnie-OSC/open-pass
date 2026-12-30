import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MobileNav } from "@/components/MobileNav";
import { SiteHeader } from "@/components/SiteChrome";

describe("responsive site navigation", () => {
  it("keeps the menu button within the existing mobile header height", () => {
    const html = renderToStaticMarkup(<MobileNav />);

    expect(html).toContain("size-9");
    expect(html).not.toContain("size-10");
  });

  it("uses the mobile menu instead of overflowing header links on narrow screens", () => {
    const html = renderToStaticMarkup(<SiteHeader />);

    expect(html).toContain("max-[430px]:hidden");
    expect(html).toContain("max-lg:hidden");
    expect(html).not.toContain("max-[350px]:hidden");
    expect(html).not.toContain("max-[375px]:hidden");
  });
});
