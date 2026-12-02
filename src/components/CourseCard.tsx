"use client";

import { useCourseLoad } from "@/context/CourseLoadContext";
import { COURSES, type Course, type WorkloadLevel } from "@/data/courses";
import { formatSlot, getConflictsForCandidate } from "@/lib/schedule";
import {
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  PlusIcon,
} from "@/components/Icons";

interface CourseCardProps {
  course: Course;
}

function getWorkloadBadgeClass(workload: WorkloadLevel): string {
  switch (workload) {
    case "Moderate":
      return "bg-[var(--bg-subtle)] text-[var(--text-secondary)]";
    case "Heavy":
      return "bg-[var(--warn-bg)] text-[var(--warn-text)]";
    case "Intense":
      return "bg-[var(--danger-bg)] text-[var(--danger-text)]";
  }
}

export default function CourseCard({ course }: CourseCardProps) {
  const { enrolledMap, setCourseEnrollment } = useCourseLoad();
  const isEnrolled = course.code in enrolledMap;

  const enrolledCourses = COURSES.filter((c) => c.code in enrolledMap);
  const conflicts = getConflictsForCandidate(course, enrolledCourses);
  const hasConflict = conflicts.length > 0;

  const uniqueConflictSummaries = Array.from(
    new Map(
      conflicts.map((c) => [
        `${c.courseB.code}-${c.day}`,
        `${c.courseB.code} (${c.day})`,
      ])
    ).values()
  );
  const primaryConflict = uniqueConflictSummaries[0];
  const extraConflictsCount = Math.max(0, uniqueConflictSummaries.length - 1);

  const handleToggle = () => {
    setCourseEnrollment(course.code, course.units, !isEnrolled);
  };

  return (
    <article
      className={`flex flex-col justify-between gap-5 rounded-2xl p-6 backdrop-blur-xl transition-all duration-150 ${
        isEnrolled && hasConflict
          ? "bg-[var(--bg-conflict)] shadow-[var(--glass-shadow-conflict)]"
          : isEnrolled
            ? "bg-[var(--bg-enrolled)] shadow-[var(--glass-shadow-enrolled)]"
            : "bg-[var(--bg-surface)] shadow-[var(--glass-shadow)] hover:bg-white/75"
      }`}
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-lg px-2.5 py-1 font-mono text-xs font-semibold tracking-wide ${
              isEnrolled && hasConflict
                ? "bg-[var(--danger-solid)] text-white"
                : isEnrolled
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
            }`}
          >
            {course.code}
          </span>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getWorkloadBadgeClass(course.workload)}`}
            >
              {course.workload}
            </span>
            <span className="font-mono text-xs font-medium text-[var(--text-secondary)] tabular-nums">
              {course.units} {course.units === 1 ? "Unit" : "Units"}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-lg font-semibold leading-snug text-[var(--text-primary)]">
            {course.title}
          </h3>

          <ul className="space-y-1.5">
            {course.slots.map((slot, index) => (
              <li
                key={index}
                className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
              >
                <ClockIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="font-mono text-[11px] tabular-nums">
                  {formatSlot(slot)}
                </span>
                <span className="text-[var(--text-muted)]">
                  · {slot.room} ({slot.kind})
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              ~{course.studyHoursPerWeek}h/wk study
            </span>

            {primaryConflict && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--danger-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--danger-text)]">
                <AlertTriangleIcon className="h-3 w-3 shrink-0 text-[var(--danger-solid)]" />
                {isEnrolled ? "Clashes" : "Conflicts"} with{" "}
                <span className="font-mono font-semibold">
                  {primaryConflict}
                </span>
                {extraConflictsCount > 0 && ` +${extraConflictsCount} more`}
              </span>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={isEnrolled}
        className={`inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-150 ${
          isEnrolled
            ? hasConflict
              ? "bg-white/80 text-[var(--danger-text)] shadow-sm hover:bg-white"
              : "bg-white/80 text-[var(--accent-text)] shadow-sm hover:bg-white"
            : hasConflict
              ? "bg-[var(--warn-bg)] text-[var(--warn-text)] hover:bg-amber-200/80"
              : "bg-[var(--accent-primary)] text-white shadow-sm hover:bg-[var(--accent-hover)]"
        }`}
      >
        {isEnrolled ? (
          <CheckIcon className="h-4 w-4 shrink-0" />
        ) : (
          <PlusIcon className="h-4 w-4 shrink-0" />
        )}
        <span>
          {isEnrolled
            ? "Enrolled (Drop)"
            : hasConflict
              ? "Enroll Anyway (Conflict)"
              : "Enroll Now"}
        </span>
      </button>
    </article>
  );
}
