"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, MapPin, Search } from "lucide-react";
import { JOB_COUNTRIES, GULF_HUB } from "@/lib/jobs";

const POPULAR_SEARCHES = [
  "Software engineer",
  "Accountant",
  "Sales",
  "Marketing",
  "Data analyst",
  "Project manager",
];

const formatCount = (value) => new Intl.NumberFormat("en").format(value || 0);

/** Where a homepage search lands: a city page, a country page, or the all-Gulf hub. */
export function jobSearchHref(keyword = "", place = "") {
  const [kind, slug] = place.split(":");
  const path =
    kind === "location" && slug
      ? `/jobs/location/${slug}`
      : kind === "country" && slug
        ? slug === "uae"
          ? "/jobs"
          : `/jobs/country/${slug}`
        : `/jobs/country/${GULF_HUB.slug}`;
  const query = keyword.trim();
  return query ? `${path}?keyword=${encodeURIComponent(query)}` : path;
}

export default function HomeJobsHero({ taxonomy = null, totalJobs = 0 }) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [place, setPlace] = useState("");

  const countries = (taxonomy?.countries || []).filter((country) => country.count > 0);
  const locations = (taxonomy?.locations || []).filter((location) => location.slug).slice(0, 12);
  const countryList = countries.length ? countries : JOB_COUNTRIES;

  const onSubmit = (event) => {
    event.preventDefault();
    router.push(jobSearchHref(keyword, place));
  };

  return (
    <section className="relative overflow-hidden rounded-4xl sm:rounded-[2.5rem] bg-linear-to-br from-blue-500/10 via-indigo-500/10 to-sky-500/10 p-5 sm:p-9 border border-blue-500/15 dark:border-blue-500/20 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-zinc-900/90 shadow-sm min-w-0">
      <div className="absolute -right-12 -top-12 w-80 h-80 rounded-full bg-blue-600/15 blur-3xl pointer-events-none" />
      <div className="absolute -left-12 -bottom-12 w-80 h-80 rounded-full bg-indigo-600/15 blur-3xl pointer-events-none" />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/60 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 max-w-full whitespace-nowrap text-[10px] sm:text-[11px] font-black tracking-wide sm:tracking-wider uppercase mb-3.5 text-zinc-700 dark:text-zinc-300 shadow-xs backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {totalJobs > 0 ? `${formatCount(totalJobs)} live jobs across the Gulf` : "Live jobs across the Gulf"}
        </div>

        <h1 className="font-outfit text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.1] text-balance text-zinc-900 dark:text-white">
          Find your next job in the{" "}
          <span className="text-blue-600 dark:text-blue-400">UAE &amp; Gulf.</span>
        </h1>

        <p className="mt-3 max-w-2xl text-xs sm:text-sm leading-relaxed font-medium text-zinc-600 dark:text-zinc-400">
          Reviewed openings from real employers in Dubai, Abu Dhabi, Riyadh, Doha and beyond, refreshed
          every day. Save jobs, get alerts and apply straight to the company.
        </p>

        <form
          role="search"
          aria-label="Search jobs"
          onSubmit={onSubmit}
          className="mt-5 flex flex-col sm:flex-row gap-2 rounded-3xl sm:rounded-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-2 shadow-md"
        >
          <label className="flex flex-1 min-w-0 items-center gap-2 px-3 h-11 rounded-full">
            <Search className="w-4 h-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="sr-only">Job title, skill or company</span>
            <input
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Job title, skill or company"
              maxLength={200}
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none"
            />
          </label>
          <label className="flex sm:w-56 min-w-0 items-center gap-2 px-3 h-11 sm:rounded-full border-t sm:border-t-0 sm:border-l border-zinc-200 dark:border-zinc-800">
            <MapPin className="w-4 h-4 shrink-0 text-zinc-400" aria-hidden="true" />
            <span className="sr-only">Location</span>
            <select
              value={place}
              onChange={(event) => setPlace(event.target.value)}
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-zinc-900 dark:text-white focus:outline-none dark:*:bg-zinc-900"
            >
              <option value="">All Gulf</option>
              <optgroup label="Countries">
                {countryList.map((country) => (
                  <option key={country.code} value={`country:${country.slug}`}>
                    {country.label || country.name}
                  </option>
                ))}
              </optgroup>
              {locations.length > 0 && (
                <optgroup label="Cities">
                  {locations.map((location) => (
                    <option key={`${location.country}-${location.slug}`} value={`location:${location.slug}`}>
                      {location.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>
          <button
            type="submit"
            className="h-11 inline-flex items-center justify-center gap-2 px-6 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-black shadow-md active:scale-95 transition-all"
          >
            <BriefcaseBusiness className="w-4 h-4" />
            Search jobs
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">Popular:</span>
          {POPULAR_SEARCHES.map((term) => (
            <Link
              key={term}
              href={jobSearchHref(term)}
              className="min-h-9 inline-flex items-center rounded-full bg-white/80 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 px-3 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 hover:border-blue-300 dark:hover:border-blue-500/40 active:scale-95 transition-all"
            >
              {term}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
