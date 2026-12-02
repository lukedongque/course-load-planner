"use client";

import { useCourseLoad } from "@/context/CourseLoadContext";
import type { Course, DayOfWeek, ScheduleSlot } from "@/data/courses";
import {
  calculateBurnoutMetrics,
  findCourseConflicts,
  formatHour,
  WEEK_DAYS,
  type BurnoutLevel,
} from "@/lib/schedule";
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckIcon,
  FlameIcon,
  SparklesIcon,
} from "@/components/Icons";

interface ConflictBurnoutRadarProps {
  courses: Course[];
}

interface DayBlock {
  course: Course;
  slot: ScheduleSlot;
  slotIndex: number;
  colIndex: number;
  colCount: number;
}

const TIMETABLE_START = 8;
const TIMETABLE_END = 18;
const TIMETABLE_SPAN = TIMETABLE_END - TIMETABLE_START;
const HOUR_MARKS = [8, 10, 12, 14, 16, 18];

function getBurnoutStyle(level: BurnoutLevel): {
  badge: string;
  bar: string;
  hint: string;
} {
  switch (level) {
    case "Idle":
      return {
        badge: "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
        bar: "bg-[var(--text-muted)]",
        hint: "Select courses to model your weekly commitment.",
      };
    case "Light":
      return {
        badge: "bg-[var(--info-bg)] text-[var(--info-text)]",
        bar: "bg-[var(--info-solid)]",
        hint: "Plenty of breathing room for org work, projects, or part-time prep.",
      };
    case "Balanced":
      return {
        badge: "bg-[var(--accent-soft)] text-[var(--accent-text)]",
        bar: "bg-[var(--accent-primary)]",
        hint: "Sweet spot: sustainable mix of lecture, lab, and self-study hours.",
      };
    case "Heavy":
      return {
        badge: "bg-[var(--warn-bg)] text-[var(--warn-text)]",
        bar: "bg-amber-500",
        hint: "Tightly packed week — protect your evenings for lab deliverables.",
      };
    case "Burnout Risk":
      return {
        badge: "bg-[var(--danger-bg)] text-[var(--danger-text)]",
        bar: "bg-[var(--danger-solid)]",
        hint: "High overload risk (38+ hrs/wk). Consider dropping one intense subject.",
      };
  }
}

function layoutDayBlocks(
  rawBlocks: { course: Course; slot: ScheduleSlot; slotIndex: number }[]
): DayBlock[] {
  if (rawBlocks.length === 0) return [];

  const sorted = [...rawBlocks].sort(
    (a, b) => a.slot.startHour - b.slot.startHour || a.slot.endHour - b.slot.endHour
  );

  const clusters: typeof sorted[] = [];
  let currentCluster: typeof sorted = [];
  let clusterEnd = -Infinity;

  for (const item of sorted) {
    if (currentCluster.length === 0 || item.slot.startHour < clusterEnd) {
      currentCluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.slot.endHour);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterEnd = item.slot.endHour;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const positioned: DayBlock[] = [];

  for (const cluster of clusters) {
    const colEndTimes: number[] = [];
    const assignments: { item: (typeof sorted)[number]; colIndex: number }[] =
      [];

    for (const item of cluster) {
      let placedCol = colEndTimes.findIndex(
        (endTime) => endTime <= item.slot.startHour
      );
      if (placedCol === -1) {
        placedCol = colEndTimes.length;
        colEndTimes.push(item.slot.endHour);
      } else {
        colEndTimes[placedCol] = item.slot.endHour;
      }
      assignments.push({ item, colIndex: placedCol });
    }

    const colCount = colEndTimes.length;
    for (const { item, colIndex } of assignments) {
      positioned.push({
        ...item,
        colIndex,
        colCount,
      });
    }
  }

  return positioned;
}

export default function ConflictBurnoutRadar({
  courses,
}: ConflictBurnoutRadarProps) {
  const { enrolledMap, setCourseEnrollment, loadPreset } = useCourseLoad();
  const enrolledCourses = courses.filter((c) => c.code in enrolledMap);

  const conflicts = findCourseConflicts(enrolledCourses);
  const metrics = calculateBurnoutMetrics(enrolledCourses);
  const burnoutStyle = getBurnoutStyle(metrics.burnoutLevel);
  const maxWeeklyScale = Math.max(45, metrics.totalWeeklyHours);

  const handleLoadSample = () => {
    const sampleCodes = ["CPEPE361", "CPE363", "ES085", "CPE463"];
    const preset: Record<string, number> = {};
    for (const c of courses) {
      if (sampleCodes.includes(c.code)) {
        preset[c.code] = c.units;
      }
    }
    loadPreset(preset);
  };

  return (
    <section
      aria-label="Weekly conflict and burnout radar"
      className="rounded-2xl bg-[var(--bg-surface)] p-6 shadow-[var(--glass-shadow)] backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <FlameIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Conflict &amp; Burnout Radar
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {burnoutStyle.hint}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enrolledCourses.length > 0 && conflicts.length === 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-text)]">
              <CheckIcon className="h-3.5 w-3.5" />
              Zero conflicts
            </span>
          )}
          <span
            data-testid="burnout-level"
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-150 ${burnoutStyle.badge}`}
          >
            {metrics.burnoutLevel}
          </span>
        </div>
      </div>

      {/* Metrics + Burnout Meter */}
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 backdrop-blur-md">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Class / wk
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
            {metrics.classHoursPerWeek}h
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 backdrop-blur-md">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Est. Study / wk
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
            {metrics.studyHoursPerWeek}h
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 backdrop-blur-md">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Total Load
          </p>
          <p
            data-testid="total-weekly-hours"
            className="mt-0.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums"
          >
            {metrics.totalWeeklyHours}h
          </p>
        </div>

        <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 backdrop-blur-md">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Busiest Class Day
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
            {metrics.busiestDay
              ? `${metrics.busiestDay.day} (${metrics.busiestDay.hours}h)`
              : "—"}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
          role="progressbar"
          aria-valuenow={metrics.totalWeeklyHours}
          aria-valuemin={0}
          aria-valuemax={maxWeeklyScale}
          aria-label="Weekly workload intensity"
        >
          <div
            className={`h-full rounded-full transition-[width,background-color] duration-200 ease-out ${burnoutStyle.bar}`}
            style={{ width: `${metrics.burnoutPct}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
          <span>0h</span>
          <span>15h Balanced</span>
          <span>28h Heavy</span>
          <span>38h+ Risk</span>
        </div>
      </div>

      {/* Conflict Alerts */}
      {conflicts.length > 0 && (
        <div
          role="alert"
          className="mt-5 rounded-xl bg-[var(--bg-conflict)] p-4 backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--danger-text)]">
            <AlertTriangleIcon className="h-4 w-4 shrink-0 text-[var(--danger-solid)]" />
            <span>
              {conflicts.length}{" "}
              {conflicts.length === 1
                ? "Schedule Conflict Detected"
                : "Schedule Conflicts Detected"}
            </span>
          </div>
          <ul className="mt-2.5 space-y-2">
            {conflicts.map((conflict, idx) => (
              <li
                key={`${conflict.courseA.code}-${conflict.courseB.code}-${conflict.day}-${idx}`}
                className="flex flex-col gap-2 rounded-lg bg-white/75 px-3.5 py-2.5 text-xs backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="text-[var(--danger-text)]">
                  <span className="font-mono font-semibold">
                    {conflict.courseA.code}
                  </span>{" "}
                  and{" "}
                  <span className="font-mono font-semibold">
                    {conflict.courseB.code}
                  </span>{" "}
                  overlap on{" "}
                  <span className="font-semibold">{conflict.day}</span>{" "}
                  <span className="font-mono tabular-nums">
                    ({formatHour(conflict.overlapStart)}–
                    {formatHour(conflict.overlapEnd)})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCourseEnrollment(
                        conflict.courseA.code,
                        conflict.courseA.units,
                        false
                      )
                    }
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-[var(--danger-bg)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--danger-text)] transition-colors hover:bg-red-200/90 sm:min-h-[30px]"
                  >
                    Drop {conflict.courseA.code}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCourseEnrollment(
                        conflict.courseB.code,
                        conflict.courseB.units,
                        false
                      )
                    }
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-[var(--danger-bg)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--danger-text)] transition-colors hover:bg-red-200/90 sm:min-h-[30px]"
                  >
                    Drop {conflict.courseB.code}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Weekly Timetable Grid */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Live Weekly Timetable</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-sm bg-[var(--accent-primary)]"
              />
              Lec
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-sm bg-[var(--lab-text)]"
              />
              Lab
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-sm bg-[var(--danger-solid)]"
              />
              Clash
            </span>
            <span className="font-mono text-[10px]">8A–6P</span>
          </div>
        </div>

        {enrolledCourses.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-[var(--bg-subtle)] px-4 py-10 text-center backdrop-blur-md">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Your weekly timetable is empty
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--text-muted)]">
              Select courses in the Course Selection tab to preview class blocks
              and detect overlaps in real time.
            </p>
            <button
              type="button"
              onClick={handleLoadSample}
              className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent-primary)] hover:text-white sm:min-h-[36px]"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              <span>Load Sample Balanced Schedule</span>
            </button>
          </div>
        ) : (
          <div>
            <p className="mb-1.5 text-[11px] text-[var(--text-muted)] sm:hidden">
              Swipe horizontally to view Thu–Sat · Tap any block to drop
            </p>
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[540px] rounded-xl bg-[var(--bg-subtle)] p-3 backdrop-blur-md">
                {/* Day headers */}
                <div className="grid grid-cols-[44px_repeat(6,minmax(0,1fr))] gap-2 pb-2">
                  <div />
                  {WEEK_DAYS.map((day) => (
                    <div
                      key={day}
                      className="text-center font-mono text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Timeline grid */}
                <div className="grid grid-cols-[44px_repeat(6,minmax(0,1fr))] gap-2">
                  {/* Hour axis */}
                  <div className="relative h-[360px]">
                    {HOUR_MARKS.map((hour) => {
                      const topPct =
                        ((hour - TIMETABLE_START) / TIMETABLE_SPAN) * 100;
                      return (
                        <span
                          key={hour}
                          className="absolute right-1 -translate-y-1/2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums"
                          style={{ top: `${topPct}%` }}
                        >
                          {formatHour(hour).replace(":00 ", "")}
                        </span>
                      );
                    })}
                  </div>

                  {/* Day columns */}
                  {WEEK_DAYS.map((day: DayOfWeek) => {
                    const rawBlocks = enrolledCourses.flatMap((course) =>
                      course.slots
                        .filter((slot) => slot.days.includes(day))
                        .map((slot, slotIndex) => ({
                          course,
                          slot,
                          slotIndex,
                        }))
                    );

                    const dayBlocks = layoutDayBlocks(rawBlocks);

                    return (
                      <div
                        key={day}
                        className="relative h-[360px] rounded-lg bg-white/55 backdrop-blur-sm"
                      >
                        {/* Subtle hour guide lines */}
                        {HOUR_MARKS.slice(1, -1).map((hour) => {
                          const topPct =
                            ((hour - TIMETABLE_START) / TIMETABLE_SPAN) * 100;
                          return (
                            <div
                              key={hour}
                              className="pointer-events-none absolute inset-x-0 h-px bg-[var(--text-primary)]/10"
                              style={{ top: `${topPct}%` }}
                            />
                          );
                        })}

                        {/* Course blocks */}
                        {dayBlocks.map(
                          ({ course, slot, slotIndex, colIndex, colCount }) => {
                            const topPct =
                              ((slot.startHour - TIMETABLE_START) /
                                TIMETABLE_SPAN) *
                              100;
                            const heightPct =
                              ((slot.endHour - slot.startHour) /
                                TIMETABLE_SPAN) *
                              100;
                            const leftPct = (colIndex / colCount) * 100;
                            const widthPct = 100 / colCount;

                            const hasConflict = conflicts.some(
                              (c) =>
                                c.day === day &&
                                (c.courseA.code === course.code ||
                                  c.courseB.code === course.code) &&
                                Math.max(slot.startHour, c.overlapStart) <
                                  Math.min(slot.endHour, c.overlapEnd)
                            );

                            return (
                              <button
                                key={`${course.code}-${slotIndex}`}
                                type="button"
                                onClick={() =>
                                  setCourseEnrollment(
                                    course.code,
                                    course.units,
                                    false
                                  )
                                }
                                aria-label={`${course.code} ${course.title}, ${day} ${formatHour(slot.startHour)} to ${formatHour(slot.endHour)}, ${slot.room} ${slot.kind}. Click to drop course.`}
                                title={`${course.code} (${course.title}) · ${formatHour(slot.startHour)}–${formatHour(slot.endHour)} · ${slot.room} (Click to drop)`}
                                className={`absolute cursor-pointer overflow-hidden rounded-md px-1.5 py-1 text-left text-[10px] leading-tight shadow-sm backdrop-blur-md transition-all hover:brightness-95 ${
                                  hasConflict
                                    ? "z-10 bg-[var(--danger-bg)] text-[var(--danger-text)]"
                                    : slot.kind === "Lab"
                                      ? "bg-[var(--lab-bg)] text-[var(--lab-text)]"
                                      : "bg-[var(--bg-enrolled)] text-[var(--accent-text)]"
                                }`}
                                style={{
                                  top: `${topPct}%`,
                                  height: `${heightPct}%`,
                                  left: `calc(${leftPct}% + 2px)`,
                                  width: `calc(${widthPct}% - 4px)`,
                                }}
                              >
                                <div className="flex items-center justify-between gap-0.5 font-mono font-bold">
                                  <span className="truncate">{course.code}</span>
                                  {hasConflict && (
                                    <span className="shrink-0 rounded bg-[var(--danger-solid)] px-1 text-[8px] text-white">
                                      CLASH
                                    </span>
                                  )}
                                </div>
                                <div className="truncate text-[9px] opacity-90">
                                  {slot.room} · {slot.kind}
                                </div>
                              </button>
                            );
                          }
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
