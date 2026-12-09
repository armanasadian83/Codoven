import { notFoundContent } from "@/lib/not-found";

export default function BrandedNotFound() {
  // The same fixed markup and stylesheet serve Next fallbacks and early 404s.
  return <><link rel="stylesheet" href="/styles/not-found.css" precedence="default" /><div dangerouslySetInnerHTML={{ __html: notFoundContent() }} /></>;
}
