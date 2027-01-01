import { docMeta, DocPage } from "@/components/docs/DocPage";
import { DOCS } from "@/lib/docs";
import { everyLang } from "@/lib/words";

// every page for each language, made ahead of time. The overview is at /docs itself
export const dynamicParams = false;
export const generateStaticParams = () => everyLang().flatMap((lang) => DOCS.filter((d) => d.slug !== "index").map(({ slug }) => ({ ...lang, slug })));

type Props = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Props) => docMeta((await params).slug);

export default async function Doc({ params }: Props) {
  return <DocPage slug={(await params).slug} />;
}
