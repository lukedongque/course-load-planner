"use client";

import { useMemo, useState } from "react";
import { useCourseLoad } from "@/context/CourseLoadContext";
import type { Course } from "@/data/courses";
import { getConflictsForCandidate } from "@/lib/schedule";
import CourseCard from "@/components/CourseCard";
import { SearchIcon, XIcon } from "@/components/Icons";

type FilterMode = "All" | "Enrolled" | "ConflictFree";

interface CourseCatalogProps {
  courses: Course[];
}

export default function CourseCatalog({ courses }: CourseCatalogProps) {
  const { enrolledMap, enrolledCount } = useCourseLoad();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("All");

  const enrolledCourses = useMemo(
    () => courses.filter((c) => c.code in enrolledMap),
    [courses, enrolledMap]
  );

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();

    return courses.filter((course) => {
      if (q) {
        const matchesCode = course.code.toLowerCase().includes(q);
        const matchesTitle = course.title.toLowerCase().includes(q);
        const matchesRoom = course.slots.some((s) =>
          s.room.toLowerCase().includes(q)
        );
        if (!matchesCode && !matchesTitle && !matchesRoom) return false;
      }

      if (filter === "Enrolled") {
        return course.code in enrolledMap;
      }
      if (filter === "ConflictFree") {
        if (course.code in enrolledMap) return true;
        return getConflictsForCandidate(course, enrolledCourses).length === 0;
      }

      return true;
    });
  }, [courses, enrolledMap, enrolledCourses, filter, query]);

  const filterOptions: { id: FilterMode; label: string }[] = [
    { id: "All", label: `All (${courses.length})` },
    { id: "Enrolled", label: `Enrolled (${enrolledCount})` },
    { id: "ConflictFree", label: "Conflict-Free" },
  ];

  return (
    <section aria-label="Available courses" className="space-y-5">
      <h2 className="sr-only">Available Courses</h2>

      {/* Borderless glass filter & search bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter courses"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                aria-pressed={active}
                className={`min-h-[44px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-all duration-150 sm:min-h-[34px] ${
                  active
                    ? "bg-[var(--accent-primary)] text-white shadow-sm"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[var(--glass-shadow)] hover:bg-white/80 hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search code, title, or room..."
            aria-label="Search courses by code, title, or room"
            className="min-h-[44px] w-full rounded-xl bg-[var(--bg-surface)] py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[var(--glass-shadow)] backdrop-blur-xl transition-colors focus:bg-white/85 focus:outline-none sm:min-h-[36px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-surface)] px-6 py-12 text-center shadow-[var(--glass-shadow)] backdrop-blur-xl">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No matching courses found
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Try clearing your search query or switching the active filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
            className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-white/80 sm:min-h-[36px]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
