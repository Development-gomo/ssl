import Image from "next/image";
import Link from "next/link";
import { localizePath } from "@/lib/languages-config";
import { formatDate, stripHtml } from "@/lib/utils";

export default function PostCard({ post, language }) {
  const href = localizePath(`/blog/${post.slug}`, language);

  return (
    <article className="post-card">
      {post.featuredImage && (
        <Link href={href} className="post-card-image" tabIndex={-1} aria-hidden="true">
          <Image
            src={post.featuredImage.url}
            alt={post.featuredImage.alt}
            width={post.featuredImage.width}
            height={post.featuredImage.height}
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        </Link>
      )}
      <div className="post-card-body">
        {post.categories[0] && (
          <Link href={localizePath(`/category/${post.categories[0].slug}`, language)} className="pill">
            {post.categories[0].name}
          </Link>
        )}
        <h3>
          <Link href={href}>{stripHtml(post.title)}</Link>
        </h3>
        <p className="muted">{stripHtml(post.excerpt).slice(0, 140)}</p>
        <time className="meta" dateTime={post.date}>
          {formatDate(post.date, language?.hreflang)}
        </time>
      </div>
    </article>
  );
}
