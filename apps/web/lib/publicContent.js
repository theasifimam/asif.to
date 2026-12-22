import { cache } from "react";

const API_REVALIDATE_SECONDS = 60;

// Thrown when the API is unreachable or failing (network error, 5xx, 429).
// Primary page content must not turn that into a "not found" + noindex page:
// Google drops noindexed URLs within days, while a 5xx only makes it retry.
export class ContentUnavailableError extends Error {
  constructor(label, cause) {
    super(`Public content temporarily unavailable: ${label}`);
    this.name = "ContentUnavailableError";
    this.cause = cause;
  }
}

export function isTransientStatus(status) {
  return status === 429 || status >= 500;
}

async function fetchPublicData(path, errorLabel, { strict = false } = {}) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) return null;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      next: { revalidate: API_REVALIDATE_SECONDS },
    });
  } catch (error) {
    console.error(`Error fetching ${errorLabel}:`, error);
    if (strict) throw new ContentUnavailableError(errorLabel, error);
    return null;
  }

  if (!response.ok) {
    if (strict && isTransientStatus(response.status)) {
      console.error(`Error fetching ${errorLabel}: HTTP ${response.status}`);
      throw new ContentUnavailableError(errorLabel);
    }
    return null;
  }

  try {
    const body = await response.json();
    return body.data || null;
  } catch (error) {
    console.error(`Error parsing ${errorLabel}:`, error);
    if (strict) throw new ContentUnavailableError(errorLabel, error);
    return null;
  }
}

// Fetches the main content of an indexable page. A missing item (404) is still
// null; an API outage throws so the page answers 5xx instead of noindex.
function fetchPageContent(path, errorLabel) {
  return fetchPublicData(path, errorLabel, { strict: true });
}

export const getCourse = cache((courseSlug) =>
  fetchPageContent(`/courses/slug/${encodeURIComponent(courseSlug)}`, "course"),
);

const getPublicTopicByPath = cache((path) =>
  fetchPageContent(`/topics/public/${path}`, "public topic"),
);

export const getPublicAllTopics = cache((limit = 8) =>
  fetchPublicData(`/topics/public?limit=${encodeURIComponent(limit)}`, "all public topics"),
);

export const getPublicArticles = cache((limit = 6) =>
  fetchPublicData(`/articles?limit=${encodeURIComponent(limit)}`, "public articles"),
);

export const getArticleList = cache(() =>
  fetchPageContent("/articles", "article list"),
);

export function getPublicTopic(courseSlug, topicPath) {
  if (!Array.isArray(topicPath) || !topicPath.length) return null;

  const path = [courseSlug, ...topicPath].map(encodeURIComponent).join("/");
  return getPublicTopicByPath(path);
}

export const getChapterData = cache((courseSlug, chapterSlug) =>
  fetchPageContent(
    `/courses/slug/${encodeURIComponent(courseSlug)}/chapters/${encodeURIComponent(chapterSlug)}`, "chapter"),
);

const getPublicInterviewQuestionsCached = cache((courseSlug, page = 1) =>
  fetchPageContent(
    `/interview-questions/public/${encodeURIComponent(courseSlug)}?page=${encodeURIComponent(page)}&limit=15`, "interview questions"),
);

const getPublicInterviewQuestionCached = cache((courseSlug, questionSlug) =>
  fetchPageContent(
    `/interview-questions/public/${encodeURIComponent(courseSlug)}/${encodeURIComponent(questionSlug)}`, "interview question"),
);

export async function getPublicInterviewQuestions(courseSlug, page) {
  return getPublicInterviewQuestionsCached(courseSlug, page);
}

export async function getPublicInterviewQuestion(courseSlug, questionSlug) {
  return getPublicInterviewQuestionCached(courseSlug, questionSlug);
}

export const getPublicInterviewCategories = cache((courseSlug) => {
  const query = courseSlug ? `?course=${encodeURIComponent(courseSlug)}` : "";
  return fetchPageContent(`/topic-categories/public${query}`, "interview categories");
});

export const getPublicInterviewCategory = cache(
  (courseSlugOrCategorySlug, categorySlugOrPage, requestedPage = 1) => {
    let courseSlug = null;
    let categorySlug = courseSlugOrCategorySlug;
    let page = requestedPage;

    if (
      categorySlugOrPage &&
      typeof categorySlugOrPage === "string" &&
      isNaN(Number(categorySlugOrPage))
    ) {
      courseSlug = courseSlugOrCategorySlug;
      categorySlug = categorySlugOrPage;
    } else if (categorySlugOrPage) {
      page = Number(categorySlugOrPage) || 1;
    }

    const path = courseSlug
      ? `/topic-categories/public/${encodeURIComponent(courseSlug)}/${encodeURIComponent(categorySlug)}?page=${encodeURIComponent(page)}&limit=15`
      : `/topic-categories/public/${encodeURIComponent(categorySlug)}?page=${encodeURIComponent(page)}&limit=15`;

    return fetchPageContent(path, "interview category");
  },
);

export const getCheatsheets = cache(() =>
  fetchPublicData("/cheatsheets?status=published", "cheatsheets"),
);

export const getCheatsheet = cache((slug) =>
  fetchPageContent(`/cheatsheets/${encodeURIComponent(slug)}`, "cheatsheet"),
);

export const getCourses = cache(() =>
  fetchPublicData("/courses?status=published", "courses"),
);

export const getSeoSetting = cache((path) =>
  fetchPublicData(`/seo-settings/public?path=${encodeURIComponent(path)}`, "SEO setting"),
);

export const getSiteSetting = cache((site = "public") =>
  fetchPublicData(`/site-settings/public?site=${encodeURIComponent(site)}`, "site settings"),
);

export const getRelatedContent = cache(
  ({ type, slug, courseSlug, techId, categorySlug } = {}) => {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (slug) params.set("slug", slug);
    if (courseSlug) params.set("courseSlug", courseSlug);
    if (techId) params.set("techId", techId);
    if (categorySlug) params.set("categorySlug", categorySlug);

    return fetchPublicData(
      `/related-content/public?${params.toString()}`,
      "related recommendations",
    );
  },
);

export const getPublicUserProfile = cache((username) =>
  fetchPublicData(
    `/users/public/${encodeURIComponent(username)}`,
    "public user profile",
  ),
);
