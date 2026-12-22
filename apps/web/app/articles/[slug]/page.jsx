import ArticleClient from "@/components/articles/ArticleClient";
import { authorIdentity, buildPersonSchema } from "@/lib/authorIdentity";
import { assetUrl, contentCanonicalUrl, jsonLd, absoluteUrl } from "@/lib/seo";
import { notFound } from "next/navigation";
import { ContentUnavailableError, isTransientStatus } from "@/lib/publicContent";

export const dynamic = "force-dynamic";

async function getArticle(slugWithId) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  if (!slugWithId) return null;

  // Set when the API itself fails (network error, 5xx, 429). A miss on every
  // lookup then means "unknown", not "not found": we answer 5xx so Google
  // retries later instead of seeing a noindexed page and dropping the URL.
  let unavailable = false;
  async function lookup(path) {
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        next: { revalidate: 60 },
      });
      if (!response.ok) {
        if (isTransientStatus(response.status)) unavailable = true;
        return null;
      }
      const body = await response.json();
      return body?.data || null;
    } catch {
      unavailable = true;
      return null;
    }
  }

  const lastDash = slugWithId.lastIndexOf("-");
  const possibleId = lastDash >= 0 ? slugWithId.slice(lastDash + 1) : "";
  const looksLikeMongoId = /^[a-f0-9]{24}$/i.test(possibleId);

  const article =
    (looksLikeMongoId && (await lookup(`/articles/${possibleId}`))) ||
    (await lookup(`/articles/slug/${encodeURIComponent(slugWithId)}`)) ||
    (looksLikeMongoId && lastDash > 0
      ? await lookup(
          `/articles/slug/${encodeURIComponent(slugWithId.slice(0, lastDash))}`,
        )
      : null);

  if (!article && unavailable) throw new ContentUnavailableError("article");
  return article || null;
}

import { getImageUrl } from "@/lib/config";
import { processInternalLinks } from "@/lib/internalLinks";

// Old links end in "-<id>"; they show the same article, so point them all at the
// clean slug (the URL the sitemap lists) instead of declaring themselves canonical.
function articleCanonical(article, requestedSlug) {
  return contentCanonicalUrl(
    article.canonicalUrl,
    `/articles/${article.slug || requestedSlug}`,
  );
}

export async function generateMetadata({ params }) {
  const { slug: slugWithId } = await params;
  const article = await getArticle(slugWithId);

  if (!article) notFound();

  // Honour the SEO fields set in the admin editor; fall back to generated text.
  const description =
    article.seoDescription?.trim() ||
    (article.content
      ? article.content.replace(/<[^>]*>/g, "").substring(0, 160) + "..."
      : "Read the latest investigations on asif.to.");
  const canonical = articleCanonical(article, slugWithId);

  return {
    title: article.seoTitle?.trim() || `${article.title} | asif.to`,
    description: description,
    alternates: { canonical },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title: article.title,
      description: description,
      images: [getImageUrl(article.image || "/logo.jpeg")],
      type: "article",
      authors: [article.author?.fullName],
      publishedTime: article.createdAt,
      modifiedTime: article.updatedAt,
      url: canonical,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: description,
      images: [getImageUrl(article.image || "/logo.jpeg")],
    },
  };
}

export default async function ArticlePage({ params }) {
  const { slug: slugWithId } = await params;
  const article = await getArticle(slugWithId);
  if (!article) notFound();
  const canonical = articleCanonical(article, slugWithId);
  
  if (article && article.content) {
    const currentPath = `/articles/${slugWithId}`;
    if (Array.isArray(article.content)) {
      article.content = await Promise.all(
        article.content.map(block => processInternalLinks(block, currentPath))
      );
    } else {
      article.content = await processInternalLinks(article.content, currentPath);
    }
  }

  const schema = article
    ? {
        "@context": "https://schema.org",
        "@graph": [
          buildPersonSchema({
            image: article.author?.avatar
              ? assetUrl(article.author.avatar)
              : undefined,
          }),
          {
            "@type": "TechArticle",
            "@id": `${canonical}#article`,
            headline: article.title,
            description: article.seoDescription || undefined,
            url: canonical,
            image: article.image ? assetUrl(article.image) : undefined,
            datePublished: article.createdAt,
            dateModified: article.updatedAt || article.createdAt,
            author: { "@id": `${authorIdentity.url}#person` },
            publisher: {
              "@type": "Organization",
              name: "asif.to",
              url: absoluteUrl("", "/"),
            },
            mainEntityOfPage: canonical,
          },
        ],
      }
    : null;
  return (
    <>
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
        />
      )}
      <ArticleClient slug={slugWithId} initialData={article} />
    </>
  );
}
