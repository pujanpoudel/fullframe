import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleArchive } from "@/components/blog-sections";
import { topics, type Topic } from "@/content/blog";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ topic: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(topics).map((topic) => ({ topic }));

function getTopic(value: string): Topic {
  if (!Object.hasOwn(topics, value)) notFound();
  return value as Topic;
}

export async function generateMetadata({ params }: Props) {
  const topic = getTopic((await params).topic);
  return pageMetadata({
    title: `${topics[topic]} articles`,
    description: `Read Fullframe Studio’s ${topics[topic].toLowerCase()} guides and checklists.`,
    path: `/blog/topic/${topic}`,
  });
}

export default async function TopicPage({ params }: Props) {
  const topic = getTopic((await params).topic);
  const name = topics[topic];
  return (
    <main id="main" className="stories-index-page stories-topic-page">
      <section className="stories-page-hero stories-topic-hero">
        <Link href="/blog" className="stories-back-link">
          ← Stories
        </Link>
        <hgroup className="stories-page-head">
          <h1>Topic</h1>
          <p>{name}</p>
        </hgroup>
      </section>
      <ArticleArchive topic={topic} />
    </main>
  );
}
