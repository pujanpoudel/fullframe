import { isAdmin } from "@/lib/cms/auth";
import { readContent } from "@/lib/cms/store";
import { StudioAdmin } from "@/components/studio-admin";
import type { AdminPageSummary } from "@/components/studio-admin-list";
import { blogCopy } from "@/content/blog";
import { pages } from "@/content/pages";

export const dynamic = "force-dynamic";
export const metadata = { title: "Studio Admin", robots: { index: false, follow: false } };

const pageSummaries: AdminPageSummary[] = [
  { title: "Case Studies", href: "/work", description: pages.work.description },
  { title: "Services", href: "/services", description: "The studio’s services and what each engagement includes.",
    preview: "/work/form.webp" },
  { title: "Stories", href: "/blog", description: blogCopy.description },
  { title: "About", href: "/about", description: pages.about.description, details: pages.about.intro },
  { title: "Team", href: "/team", description: "An introduction to the studio and the disciplines behind the work." },
  { title: "Packages", href: "/packages", description: pages.packages.description },
  { title: "Contact", href: "/contact", description: pages.contact.description },
  { title: "Privacy", href: "/privacy", description: "How the studio handles enquiry information and optional analytics." },
];

export default async function AdminPage() {
  const authorized = await isAdmin();
  return <StudioAdmin initial={authorized ? await readContent("draft") : null} pageSummaries={pageSummaries} />;
}
