import type { Course, DayOfWeek, ScheduleSlot } from "@/data/courses";

export const WEEK_DAYS: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface ScheduleConflict {
  courseA: Course;
  courseB: Course;
  day: DayOfWeek;
  overlapStart: number;
  overlapEnd: number;
}

export type BurnoutLevel =
  | "Idle"
  | "Light"
  | "Balanced"
  | "Heavy"
  | "Burnout Risk";

export const BURNOUT_THRESHOLDS = {
  balanced: 25,
  heavy: 45,
  risk: 55,
  maxScale: 65,
} as const;

export interface BurnoutMetrics {
  classHoursPerWeek: number;
  studyHoursPerWeek: number;
  totalWeeklyHours: number;
  burnoutLevel: BurnoutLevel;
  burnoutPct: number;
  busiestDay: { days: DayOfWeek[]; hours: number } | null;
}

export function formatHour(hour: number): string {
  const wholeHours = Math.floor(hour);
  const minutes = Math.round((hour - wholeHours) * 60);
  const period = wholeHours >= 12 ? "PM" : "AM";
  const displayHour = wholeHours % 12 === 0 ? 12 : wholeHours % 12;
  const displayMinutes = minutes.toString().padStart(2, "0");
  return `${displayHour}:${displayMinutes} ${period}`;
}

export function formatSlot(slot: ScheduleSlot): string {
  return `${slot.days.join("/")} · ${formatHour(slot.startHour)}–${formatHour(slot.endHour)}`;
}

export function findCourseConflicts(enrolledCourses: Course[]): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  for (let i = 0; i < enrolledCourses.length; i++) {
    for (let j = i + 1; j < enrolledCourses.length; j++) {
      const courseA = enrolledCourses[i];
      const courseB = enrolledCourses[j];

      for (const slotA of courseA.slots) {
        for (const slotB of courseB.slots) {
          const overlapStart = Math.max(slotA.startHour, slotB.startHour);
          const overlapEnd = Math.min(slotA.endHour, slotB.endHour);

          if (overlapStart < overlapEnd) {
            const sharedDays = slotA.days.filter((d) => slotB.days.includes(d));
            for (const day of sharedDays) {
              conflicts.push({
                courseA,
                courseB,
                day,
                overlapStart,
                overlapEnd,
              });
            }
          }
        }
      }
    }
  }

  return conflicts;
}

export function getConflictsForCandidate(
  candidate: Course,
  enrolledCourses: Course[]
): ScheduleConflict[] {
  const others = enrolledCourses.filter((c) => c.code !== candidate.code);
  const conflicts: ScheduleConflict[] = [];

  for (const other of others) {
    for (const slotA of candidate.slots) {
      for (const slotB of other.slots) {
        const overlapStart = Math.max(slotA.startHour, slotB.startHour);
        const overlapEnd = Math.min(slotA.endHour, slotB.endHour);

        if (overlapStart < overlapEnd) {
          const sharedDays = slotA.days.filter((d) => slotB.days.includes(d));
          for (const day of sharedDays) {
            conflicts.push({
              courseA: candidate,
              courseB: other,
              day,
              overlapStart,
              overlapEnd,
            });
          }
        }
      }
    }
  }

  return conflicts;
}

export function calculateBurnoutMetrics(enrolledCourses: Course[]): BurnoutMetrics {
  if (enrolledCourses.length === 0) {
    return {
      classHoursPerWeek: 0,
      studyHoursPerWeek: 0,
      totalWeeklyHours: 0,
      burnoutLevel: "Idle",
      burnoutPct: 0,
      busiestDay: null,
    };
  }

  const dayHours: Record<DayOfWeek, number> = {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
  };

  let classHoursPerWeek = 0;
  let studyHoursPerWeek = 0;

  for (const course of enrolledCourses) {
    studyHoursPerWeek += course.studyHoursPerWeek;
    for (const slot of course.slots) {
      const duration = slot.endHour - slot.startHour;
      classHoursPerWeek += duration * slot.days.length;
      for (const day of slot.days) {
        dayHours[day] += duration;
      }
    }
  }

  const totalWeeklyHours = classHoursPerWeek + studyHoursPerWeek;
  const burnoutPct = Math.min(
    100,
    Math.round((totalWeeklyHours / BURNOUT_THRESHOLDS.maxScale) * 100)
  );

  let burnoutLevel: BurnoutLevel = "Light";
  if (totalWeeklyHours >= BURNOUT_THRESHOLDS.risk) {
    burnoutLevel = "Burnout Risk";
  } else if (totalWeeklyHours >= BURNOUT_THRESHOLDS.heavy) {
    burnoutLevel = "Heavy";
  } else if (totalWeeklyHours >= BURNOUT_THRESHOLDS.balanced) {
    burnoutLevel = "Balanced";
  }

  let busiestDay: { days: DayOfWeek[]; hours: number } | null = null;
  for (const day of WEEK_DAYS) {
    const hours = dayHours[day];
    if (hours <= 0) continue;
    if (!busiestDay || hours > busiestDay.hours) {
      busiestDay = { days: [day], hours };
    } else if (hours === busiestDay.hours) {
      busiestDay.days.push(day);
    }
  }

  return {
    classHoursPerWeek,
    studyHoursPerWeek,
    totalWeeklyHours,
    burnoutLevel,
    burnoutPct,
    busiestDay,
  };
}

function getCourseWeeklyHours(course: Course): number {
  const classHours = course.slots.reduce(
    (sum, slot) => sum + (slot.endHour - slot.startHour) * slot.days.length,
    0
  );
  return classHours + course.studyHoursPerWeek;
}

/**
 * Finds a conflict-free schedule within [minUnits, maxUnits] that achieves
 * a Balanced workload with minimal total weekly hours.
 */
export function findBalancedSchedule(
  courses: Course[],
  minUnits = 12,
  maxUnits = 15
): Record<string, number> {
  let bestCombo: Course[] | null = null;
  let bestHours = Infinity;
  let bestIsBalanced = false;

  const current: Course[] = [];

  function search(index: number, units: number, hours: number) {
    if (units > maxUnits) return;

    if (units >= minUnits) {
      const isBalanced =
        hours >= BURNOUT_THRESHOLDS.balanced &&
        hours < BURNOUT_THRESHOLDS.heavy;

      const isBetter =
        !bestCombo ||
        (isBalanced && !bestIsBalanced) ||
        (isBalanced === bestIsBalanced && hours < bestHours);

      if (isBetter) {
        bestCombo = [...current];
        bestHours = hours;
        bestIsBalanced = isBalanced;
      }
    }

    for (let i = index; i < courses.length; i++) {
      const candidate = courses[i];
      if (units + candidate.units > maxUnits) continue;
      if (getConflictsForCandidate(candidate, current).length > 0) continue;

      current.push(candidate);
      search(i + 1, units + candidate.units, hours + getCourseWeeklyHours(candidate));
      current.pop();
    }
  }

  search(0, 0, 0);

  const result: Record<string, number> = {};
  if (bestCombo) {
    for (const course of bestCombo as Course[]) {
      result[course.code] = course.units;
    }
  }
  return result;
}
