import Image from "next/image";
import Link from "next/link";
import { BlogVisualBlock } from "@/components/blog-visuals";
import { AuditLink } from "@/components/page-parts";
import { blogCopy, formatDate, readingMinutes, topics, type Post } from "@/content/blog";
import type { StudioService } from "@/content/service-pages";
import { site } from "@/content/site";

/**
 * Story article body inside the iPhone-style sheet matching COLLINS /story/lesi:
 * edge-to-edge / 1244px cover image, category eyebrow, serif title, 490px editorial column,
 * hairline divider, and 2-column Credits/Details metadata + Keep Reading links.
 */
export function StorySheetArticle({
  post,
  service,
  related,
  replaceLinks = true,
}: {
  post: Post;
  service?: StudioService;
  related: Post[];
  replaceLinks?: boolean;
}) {
  return (
    <article className="story-sheet-article">
      {post.cover && (
        <div className="story-sheet-cover">
          <Image
            src={post.cover.src}
            alt={post.cover.alt}
            width={1244}
            height={630}
            preload
            className="story-sheet-cover-img"
            sizes="(max-width: 767px) 100vw, (max-width: 1280px) 100vw, 1244px"
          />
        </div>
      )}

      <small className="story-sheet-eyebrow">{topics[post.topic]}</small>
      <h1>{post.title}</h1>

      <p className="story-sheet-lead">{post.description}</p>

      {post.sections.map(({ title, paragraphs, checklist, visual }, index) => (
        <section key={title} id={`section-${index + 1}`} className="story-sheet-section">
          <h2>{title}</h2>
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {visual && (
            <div className="story-sheet-visual">
              <BlogVisualBlock visual={visual} />
            </div>
          )}
          {checklist && (
            <ul className="story-sheet-checklist">
              {checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <hr className="story-sheet-rule" />

      <div className="story-sheet-credits-block">
        <h3>Details</h3>
        <dl className="story-sheet-credits">
          <div>
            <dt>Studio</dt>
            <dd>
              <Link href="/team">{post.author}</Link>
            </dd>
          </div>
          <div>
            <dt>Published</dt>
            <dd>
              <time dateTime={post.published}>{formatDate(post.published)}</time>
            </dd>
          </div>
          <div>
            <dt>Reading time</dt>
            <dd>{readingMinutes(post)} min read</dd>
          </div>
          <div>
            <dt>Topic</dt>
            <dd>
              <Link href={`/blog/topic/${post.topic}`}>{topics[post.topic]}</Link>
            </dd>
          </div>
          {service && (
            <div>
              <dt>Related service</dt>
              <dd>
                <Link href={`/services/${service.slug}`}>{service.name}</Link>
              </dd>
            </div>
          )}
        </dl>

        {!!post.sources?.length && (
          <div className="story-sheet-sources">
            <h3>{blogCopy.sources}</h3>
            <ul>
              {post.sources.map(({ href, label }) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="story-sheet-actions">
          {service && (
            <Link href={`/services/${service.slug}`} className="story-sheet-pill">
              {blogCopy.service} · {service.name}
            </Link>
          )}
          <AuditLink source="article" service={service?.slug}>
            {site.audit}
          </AuditLink>
        </div>
      </div>

      {related.length > 0 && (
        <>
          <hr className="story-sheet-rule" />
          <div className="story-sheet-related">
            <h3>{blogCopy.related}</h3>
            <div className="story-sheet-related-list">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/blog/${item.slug}`}
                  scroll={false}
                  replace={replaceLinks}
                  className="story-sheet-related-item"
                >
                  {item.cover && (
                    <div className="story-sheet-related-thumb">
                      <Image
                        src={item.cover.src}
                        alt={item.cover.alt}
                        fill
                        sizes="(max-width: 767px) 30vw, 140px"
                      />
                    </div>
                  )}
                  <div>
                    <span>
                      {topics[item.topic]} · {readingMinutes(item)} min read
                    </span>
                    <strong>{item.title}</strong>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
