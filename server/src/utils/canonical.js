/**
 * Normalizes and computes a canonical URL.
 * If customSuffixOrUrl is a full URL (http:// or https://), it is preserved.
 * Otherwise, customSuffixOrUrl or defaultSlug is appended to basePath.
 *
 * @param {string} basePath - e.g. "/javascript", "/javascript/interview-questions/fundamentals", "/articles", "/courses"
 * @param {string} [customSuffixOrUrl] - e.g. "/my-slug", "my-slug", or "https://..."
 * @param {string} [defaultSlug] - e.g. "chapter-1"
 * @returns {string} - Full canonical URL e.g. "https://asif.to/javascript/chapter-1"
 */
export function formatCanonicalUrl(basePath = "", customSuffixOrUrl = "", defaultSlug = "") {
  const raw = String(customSuffixOrUrl || "").trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw;
  }

  const cleanBase = `/${String(basePath || "").trim().replace(/^\/+/, "").replace(/\/+$/, "")}`;
  let cleanSuffix = raw.replace(/^\/+/, "").replace(/\/+$/, "");

  const normalizedBase = cleanBase.replace(/^\/+/, "");
  if (normalizedBase && cleanSuffix.startsWith(normalizedBase)) {
    cleanSuffix = cleanSuffix.slice(normalizedBase.length).replace(/^\/+/, "");
  }

  const finalSlug = cleanSuffix || String(defaultSlug || "").trim().replace(/^\/+/, "");
  const siteBase = "https://asif.to";

  if (!finalSlug) {
    return cleanBase === "/" ? siteBase : `${siteBase}${cleanBase}`;
  }

  return cleanBase === "/" ? `${siteBase}/${finalSlug}` : `${siteBase}${cleanBase}/${finalSlug}`;
}

/**
 * Returns the path of a canonical URL that points at asif.to itself (absolute
 * or root-relative), or "" when it is empty, off-site or unparseable. Used so
 * sitemap/search URLs match the canonical the page declares.
 *
 * @param {string} canonicalUrl
 * @returns {string} e.g. "/nextjs/interview-questions/forms/what-is-x"
 */
export function sameSiteCanonicalPath(canonicalUrl = "") {
  const raw = String(canonicalUrl || "").trim();
  if (!raw) return "";
  if (!/^https?:\/\//i.test(raw) && !raw.startsWith("/")) return "";
  try {
    const url = new URL(raw, "https://asif.to");
    if (url.hostname.toLowerCase().replace(/^www\./, "") !== "asif.to") return "";
    const path = url.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? path : "";
  } catch {
    return "";
  }
}

/**
 * Same rule the web app uses for its canonical tag: a stored same-site canonical
 * counts only while it still names this page (same first segment and slug).
 * Renamed courses otherwise leave dead URLs in the sitemap.
 */
export function currentCanonicalPath(canonicalUrl = "", actualPath = "") {
  const path = sameSiteCanonicalPath(canonicalUrl);
  const a = path.split("/").filter(Boolean);
  const b = String(actualPath).split("/").filter(Boolean);
  return a.length > 1 && a[0] === b[0] && a.at(-1) === b.at(-1) ? path : "";
}

// /courses/:course/:chapter is a legacy route that only redirects to
// /:course/:chapter, so a chapter canonical in that shape is never the page.
export const isLegacyChapterPath = (path = "") => /^\/courses\/[^/]+\/[^/]+$/.test(path);
