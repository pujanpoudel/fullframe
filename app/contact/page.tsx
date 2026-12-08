import { pages } from "@/content/pages";
import { pageMetadata } from "@/lib/seo";

import { Contact } from "@/components/contact";

const copy = pages.contact;
const path = "/contact";
export const metadata = pageMetadata({ title: copy.label, description: copy.description, path });

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  return <Contact enquiry={await searchParams} />;
}
