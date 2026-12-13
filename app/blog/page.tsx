import { BlogStoriesView } from "@/components/blog-stories-view";
import { blogCopy } from "@/content/blog";
import { pageMetadata } from "@/lib/seo";

const path = "/blog";
export const metadata = {
  ...pageMetadata({ title: "Stories", description: blogCopy.description, path }),
  alternates: { canonical: path, types: { "application/rss+xml": "/feed.xml" } },
};

export default function BlogPage() {
  return <BlogStoriesView />;
}
