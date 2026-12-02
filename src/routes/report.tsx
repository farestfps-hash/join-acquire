import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/report")({
  head: () => ({ meta: [
    { title: "Admissions Report — Join&Acquire" },
    { name: "description", content: "Reserved for the upcoming Join&Acquire admissions report." },
    { property: "og:title", content: "Admissions Report — Join&Acquire" },
    { property: "og:description", content: "Reserved for a future admissions report. No report is generated here." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: () => null,
});