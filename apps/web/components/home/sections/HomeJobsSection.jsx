"use client";

import React from "react";
import Link from "next/link";
import { BriefcaseBusiness, ChevronRight, Globe2, MapPin, Tag } from "lucide-react";
import JobCard from "@/components/jobs/JobCard";
import { GULF_HUB } from "@/lib/jobs";

const formatCount = (value) => new Intl.NumberFormat("en").format(value || 0);

function BrowseList({ icon: Icon, title, items }) {
  if (!items.length) return null;
  return (
    <div className="rounded-3xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 sm:p-5 shadow-sm min-w-0">
      <h3 className="flex items-center gap-2 text-sm font-black tracking-tight text-zinc-900 dark:text-white">
        <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        {title}
      </h3>
      <ul className="mt-3 flex flex-col gap-0.5">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-blue-700 dark:hover:text-white transition-colors"
            >
              <span className="truncate">{item.label}</span>
              <span className="shrink-0 text-[11px] font-bold text-zinc-400">{formatCount(item.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function HomeJobsSection({ jobs = [], taxonomy = null }) {
  const countries = (taxonomy?.countries || [])
    .filter((country) => country.count > 0)
    .map((country) => ({
      href: country.slug === "uae" ? "/jobs" : `/jobs/country/${country.slug}`,
      label: country.label || country.name,
      count: country.count,
    }));
  const cities = (taxonomy?.locations || [])
    .filter((location) => location.slug && location.count > 0)
    .slice(0, 8)
    .map((location) => ({ href: `/jobs/location/${location.slug}`, label: location.name, count: location.count }));
  const categories = (taxonomy?.categories || [])
    .filter((category) => category.slug && category.count > 0)
    .slice(0, 8)
    .map((category) => ({ href: `/jobs/category/${category.slug}`, label: category.name, count: category.count }));

  if (!jobs.length && !countries.length && !cities.length && !categories.length) return null;

  return (
    <section id="jobs" className="scroll-mt-24 flex flex-col gap-6 min-w-0">
      {jobs.length > 0 && (
        <div className="min-w-0">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <BriefcaseBusiness className="w-4 h-4" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.16em]">Hiring now</span>
              </div>
              <h2 className="font-outfit mt-1 text-lg sm:text-2xl font-black tracking-tight">Featured &amp; latest jobs</h2>
              <p className="mt-0.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Fresh openings from employers across the Gulf.
              </p>
            </div>
            <Link
              href={`/jobs/country/${GULF_HUB.slug}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              View all jobs <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2 min-w-0">
            {jobs.map((job) => (
              <JobCard key={job._id || job.slug} job={job} compact />
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:gap-4 md:grid-cols-3 min-w-0">
        <BrowseList icon={Globe2} title="Jobs by country" items={countries} />
        <BrowseList icon={MapPin} title="Top cities" items={cities} />
        <BrowseList icon={Tag} title="Popular categories" items={categories} />
      </div>
    </section>
  );
}
