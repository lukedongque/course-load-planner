"use client";

import { useState } from "react";
import { useCourseLoad } from "@/context/CourseLoadContext";
import type { Course } from "@/data/courses";
import { calculateBurnoutMetrics, findCourseConflicts } from "@/lib/schedule";
import ConflictBurnoutRadar from "@/components/ConflictBurnoutRadar";
import CourseCatalog from "@/components/CourseCatalog";
import { BookOpenIcon, CalendarIcon } from "@/components/Icons";

type WorkspaceTab = "courses" | "radar";

interface WorkspaceTabsProps {
  courses: Course[];
}

export default function WorkspaceTabs({ courses }: WorkspaceTabsProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("courses");
  const { enrolledMap, enrolledCount } = useCourseLoad();

  const enrolledCourses = courses.filter((c) => c.code in enrolledMap);
  const conflicts = findCourseConflicts(enrolledCourses);
  const metrics = calculateBurnoutMetrics(enrolledCourses);

  return (
    <div className="space-y-6">
      {/* Borderless Glass Segmented Workspace Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Planner views"
          className="inline-flex w-full rounded-2xl bg-[var(--bg-subtle)] p-1.5 shadow-[var(--glass-shadow)] backdrop-blur-xl sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            id="tab-courses"
            aria-selected={activeTab === "courses"}
            aria-controls="panel-courses"
            onClick={() => setActiveTab("courses")}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-150 sm:flex-initial ${
              activeTab === "courses"
                ? "bg-white/85 text-[var(--text-primary)] shadow-sm backdrop-blur-md"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BookOpenIcon className="h-4 w-4 shrink-0" />
            <span>Course Selection</span>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
              {courses.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-radar"
            aria-selected={activeTab === "radar"}
            aria-controls="panel-radar"
            onClick={() => setActiveTab("radar")}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-150 sm:flex-initial ${
              activeTab === "radar"
                ? "bg-white/85 text-[var(--text-primary)] shadow-sm backdrop-blur-md"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <CalendarIcon className="h-4 w-4 shrink-0" />
            <span>Timetable &amp; Radar</span>
            {conflicts.length > 0 ? (
              <span className="rounded-full bg-[var(--danger-solid)] px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                {conflicts.length} clash{conflicts.length > 1 ? "es" : ""}
              </span>
            ) : enrolledCount > 0 ? (
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-text)] tabular-nums">
                {metrics.totalWeeklyHours}h/wk
              </span>
            ) : null}
          </button>
        </div>

        {/* Calm 1-line live status when browsing courses */}
        {activeTab === "courses" && enrolledCount > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/45 hover:text-[var(--accent-primary)] sm:self-auto"
          >
            <span className="font-mono tabular-nums">
              {metrics.totalWeeklyHours}h/wk ({metrics.burnoutLevel})
            </span>
            <span>·</span>
            <span>
              {conflicts.length > 0
                ? `${conflicts.length} schedule clash${conflicts.length > 1 ? "es" : ""}`
                : "No conflicts"}
            </span>
            <span className="font-semibold text-[var(--accent-primary)]">
              View timetable →
            </span>
          </button>
        )}
      </div>

      {activeTab === "courses" ? (
        <div role="tabpanel" id="panel-courses" aria-labelledby="tab-courses">
          <CourseCatalog courses={courses} />
        </div>
      ) : (
        <div role="tabpanel" id="panel-radar" aria-labelledby="tab-radar">
          <ConflictBurnoutRadar courses={courses} />
        </div>
      )}
    </div>
  );
}
