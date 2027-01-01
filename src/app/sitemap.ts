import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";
import { DOCS, docPath } from "@/lib/docs";
import { FEATURED } from "@/lib/featured";
import { inLang, LANG_LIST } from "@/lib/lang";
import { WRITTEN } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const at = (path: string) => `${appUrl()}${path}`;
  const written = ["/", "/readme-badges", "/github-profile-readme", "/how-it-works", "/travel-back", "/studio", "/verify"];
  return [
    ...LANG_LIST.flatMap((lang) => written.filter((path) => lang === "en" || path !== "/travel-back").map((path) => ({ url: at(inLang(lang, path)), lastModified: WRITTEN, images: path === "/" ? [at("/brand/og.png")] : undefined }))),
    ...DOCS.map(({ slug }) => ({ url: at(docPath(slug)), lastModified: WRITTEN })),
    ...FEATURED.flatMap((login) => ["", "/badges", "/travel-back"].map((page) => ({ url: at(`/@${login}${page}`) }))),
  ];
}
