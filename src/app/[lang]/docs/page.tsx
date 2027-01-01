import { docMeta, DocPage } from "@/components/docs/DocPage";

export const dynamicParams = false;
export { everyLang as generateStaticParams } from "@/lib/words";

export const metadata = docMeta("index");

export default function Docs() {
  return <DocPage slug="index" />;
}
