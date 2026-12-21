import { cache } from "react";
import HomePageClient from "@/components/home/HomePageClient";
import JsonLd from "@/components/seo/JsonLd";
import {
  buildCourseItemListSchema,
  getUniqueListableCourses,
} from "@/lib/courseSchema";
import { getPublicAllTopics, getPublicArticles } from "@/lib/publicContent";
import { fetchJobTaxonomy, fetchJobs } from "@/lib/jobs";

export const metadata = {
  title: { absolute: "Jobs in the UAE & Gulf | asif.to" },
  description:
    "Search reviewed jobs in Dubai, Abu Dhabi, Riyadh, Doha and across the Gulf. Save jobs, set alerts, apply to employers directly, and sharpen your skills with free courses.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Jobs in the UAE & Gulf | asif.to",
    description:
      "Reviewed jobs from real employers across the UAE and the Gulf, refreshed daily.",
    url: "/",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

const getCourses = cache(async () => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) return [];

  try {
    const response = await fetch(`${baseUrl}/courses`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) return [];

    const body = await response.json();
    return getUniqueListableCourses(body.data || []);
  } catch (error) {
    console.error("Error fetching courses:", error);
    return [];
  }
});

export default async function HomePage() {
  const [courses, topicsData, articlesData, jobsData, taxonomyData] =
    await Promise.all([
      getCourses(),
      getPublicAllTopics(10),
      getPublicArticles(6),
      fetchJobs({ sort: "featured", limit: 6 }),
      fetchJobTaxonomy(),
    ]);

  const jobs = Array.isArray(jobsData?.data) ? jobsData.data : [];
  const jobTaxonomy = taxonomyData?.data || null;
  const totalJobs = jobsData?.pagination?.totalCount || 0;

  const initialTopics = topicsData?.topics || [];
  const initialArticles = Array.isArray(articlesData)
    ? articlesData
    : articlesData?.data || [];

  return (
    <>
      <JsonLd data={buildCourseItemListSchema(courses)} />
      <HomePageClient
        courses={courses}
        initialTopics={initialTopics}
        initialArticles={initialArticles}
        jobs={jobs}
        jobTaxonomy={jobTaxonomy}
        totalJobs={totalJobs}
      />
    </>
  );
}
