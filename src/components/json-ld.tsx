import { serializeJsonLd } from "@/lib/seo/json-ld";

/** Structured data for crawlers. A data block, so the CSP does not apply to it. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
