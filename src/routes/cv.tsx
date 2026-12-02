import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const CVBuilder = lazy(() => import("@/components/cv-builder"));
export const Route = createFileRoute("/cv")({
  head: () => ({ meta: [
    { title: "CV Builder — Join&Acquire" },
    { name: "description", content: "Create an achievement-focused student CV and download an ATS-friendly PDF. Drafts stay on your device." },
    { property: "og:title", content: "CV Builder — Join&Acquire" },
    { property: "og:description", content: "Build an English student CV with measurable achievements and a private, on-device PDF download." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: CVPage,
});
function CVPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  if (!user) return <div lang="en" className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl font-bold">Sign in to build your CV</h1><Button asChild className="mt-6"><Link to="/auth">Sign in</Link></Button></div>;
  return <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12"><ClientOnly fallback={<Loader2 className="size-6 animate-spin" />}><Suspense fallback={<Loader2 className="size-6 animate-spin" />}><CVBuilder key={user.id} userId={user.id} /></Suspense></ClientOnly></div>;
}