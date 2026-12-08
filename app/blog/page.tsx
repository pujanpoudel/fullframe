import { BlogStoriesView } from "@/components/blog-stories-view";
import { ArticleArchive } from "@/components/blog-sections";
import { readCollinsStoriesIndex } from "@/content/stories/collins-server";
import { pageMetadata } from "@/lib/seo";

const path = "/blog";
export const metadata = {
  ...pageMetadata({
    title: "Arts & Culture",
    description: "Learning to see.",
    path,
  }),
  alternates: { canonical: path, types: { "application/rss+xml": "/feed.xml" } },
};

export default async function BlogPage() {
  const data = await readCollinsStoriesIndex();
  return <BlogStoriesView data={data}><ArticleArchive /></BlogStoriesView>;
}
