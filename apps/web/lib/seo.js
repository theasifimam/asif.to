const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://asif.to").replace(
  /\/$/,
  "",
);

const apiOrigin = (() => {
  const target = process.env.NEXT_PUBLIC_STORAGE_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!target) return siteUrl;

  try {
    return new URL(target).origin;
  } catch {
    return target.replace(/\/$/, "");
  }
})();

export function getSiteUrl() {
  return siteUrl;
}

export function absoluteUrl(value, fallbackPath = "/") {
  const candidate = String(value || fallbackPath).trim();
  if (/^https?:\/\//i.test(candidate)) return candidate;

  return `${siteUrl}/${candidate.replace(/^\/+/, "")}`;
}

const LEGACY_CHAPTER_PATH = /^\/courses\/[^/]+\/[^/]+\/?$/;

function sameSiteHost(hostname) {
  const bare = (value) => String(value || "").toLowerCase().replace(/^www\./, "");
  try {
    return bare(hostname) === bare(new URL(siteUrl).hostname);
  } catch {
    return false;
  }
}

// /courses/:course/:chapter only redirects to /:course/:chapter, so a chapter
// canonical stored with that legacy shape points Google at a redirect (and,
// with a stale course slug, at a dead URL). Ignore it and use the real path.
export function chapterCanonicalUrl(value, fallbackPath) {
  const stored = String(value || "").trim();
  if (stored) {
    try {
      const url = new URL(stored, `${siteUrl}/`);
      if (!(sameSiteHost(url.hostname) && LEGACY_CHAPTER_PATH.test(url.pathname))) {
        return absoluteUrl(stored, fallbackPath);
      }
    } catch {
      // Unparseable value: fall back to the chapter's own path.
    }
  }
  return absoluteUrl("", fallbackPath);
}

export function assetUrl(value) {
  const candidate = String(value || "/logo.png").trim();
  if (/^https?:\/\//i.test(candidate)) return candidate;

  let clean = candidate.replace(/^\/+/, "");
  if (!clean.startsWith("uploads/")) {
    if (clean.startsWith("article-")) {
      clean = `uploads/articles/${clean}`;
    } else if (clean.startsWith("avatar-")) {
      clean = `uploads/avatars/${clean}`;
    }
  }

  const origin = clean.startsWith("uploads/") ? apiOrigin : siteUrl;
  return `${origin}/${clean}`;
}

export function jsonLd(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
