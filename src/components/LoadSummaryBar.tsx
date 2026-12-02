"use client";

import { useState } from "react";
import { useCourseLoad } from "@/context/CourseLoadContext";
import { COURSES } from "@/data/courses";
import { formatSlot } from "@/lib/schedule";
import {
  CheckIcon,
  CopyIcon,
  LayersIcon,
  TrashIcon,
  UndoIcon,
  XIcon,
} from "@/components/Icons";

interface LoadSummaryBarProps {
  maxUnits: number;
  totalCourses: number;
}

export default function LoadSummaryBar({
  maxUnits,
  totalCourses,
}: LoadSummaryBarProps) {
  const {
    enrolledMap,
    totalUnits,
    enrolledCount,
    canUndoClear,
    lastClearedCount,
    clearAll,
    undoClear,
    dismissUndo,
  } = useCourseLoad();
  const [copied, setCopied] = useState(false);

  let statusLabel = "No Courses Selected";
  let statusClasses = "bg-[var(--bg-subtle)] text-[var(--text-secondary)]";

  if (totalUnits > 0 && totalUnits < 12) {
    statusLabel = "Underload (<12u)";
    statusClasses = "bg-[var(--info-bg)] text-[var(--info-text)]";
  } else if (totalUnits >= 12 && totalUnits <= 15) {
    statusLabel = "Recommended (12–15u)";
    statusClasses = "bg-[var(--accent-soft)] text-[var(--accent-text)]";
  } else if (totalUnits >= 16) {
    statusLabel = "Overload (16+u)";
    statusClasses = "bg-[var(--warn-bg)] text-[var(--warn-text)]";
  }

  const handleCopySchedule = async () => {
    const enrolled = COURSES.filter((c) => c.code in enrolledMap);
    if (enrolled.length === 0) return;

    const lines = [
      `CIT-U CpE Semester Plan (${totalUnits} units · ${enrolled.length} courses)`,
      ...enrolled.map(
        (c) =>
          `- ${c.code} ${c.title} (${c.units}u): ${c.slots.map((s) => `${formatSlot(s)} @ ${s.room}`).join(" | ")}`
      ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section
      aria-label="Enrolled course load summary"
      className="rounded-2xl bg-[var(--bg-surface)] px-5 py-4 shadow-[var(--glass-shadow)] backdrop-blur-xl sm:px-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <LayersIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Enrolled Semester Load
            </h2>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
              <span
                className="font-mono text-xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums sm:text-2xl"
                data-testid="total-units"
              >
                {totalUnits}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums sm:text-sm">
                / {maxUnits} catalog units · Target 12–15u
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {enrolledCount} of {totalCourses} courses
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 ${statusClasses}`}
          >
            {statusLabel}
          </span>

          {enrolledCount > 0 && (
            <>
              <button
                type="button"
                onClick={handleCopySchedule}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/75 hover:text-[var(--text-primary)] sm:min-h-[34px]"
                title="Copy enrolled schedule to clipboard"
              >
                {copied ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span className="text-[var(--accent-text)]">Copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>Copy Plan</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] sm:min-h-[34px]"
                title="Clear all enrolled courses"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </>
          )}
        </div>
      </div>

      {canUndoClear && (
        <div
          role="status"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2 text-xs backdrop-blur-md"
        >
          <span className="text-[var(--text-secondary)]">
            Cleared {lastClearedCount}{" "}
            {lastClearedCount === 1 ? "course" : "courses"} from your plan.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={undoClear}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-1 font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent-primary)] hover:text-white sm:min-h-[30px]"
            >
              <UndoIcon className="h-3.5 w-3.5" />
              <span>Undo Clear</span>
            </button>
            <button
              type="button"
              onClick={dismissUndo}
              aria-label="Dismiss undo notice"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-white/50 hover:text-[var(--text-primary)] sm:min-h-[30px] sm:min-w-[30px]"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
