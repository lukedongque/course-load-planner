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

export interface BurnoutMetrics {
  classHoursPerWeek: number;
  studyHoursPerWeek: number;
  totalWeeklyHours: number;
  burnoutLevel: BurnoutLevel;
  burnoutPct: number;
  busiestDay: { day: DayOfWeek; hours: number } | null;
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
  const maxWeeklyThreshold = 45;
  const burnoutPct = Math.min(
    100,
    Math.round((totalWeeklyHours / maxWeeklyThreshold) * 100)
  );

  let burnoutLevel: BurnoutLevel = "Light";
  if (totalWeeklyHours >= 38) {
    burnoutLevel = "Burnout Risk";
  } else if (totalWeeklyHours >= 28) {
    burnoutLevel = "Heavy";
  } else if (totalWeeklyHours >= 15) {
    burnoutLevel = "Balanced";
  }

  let busiestDay: { day: DayOfWeek; hours: number } | null = null;
  for (const day of WEEK_DAYS) {
    if (dayHours[day] > 0 && (!busiestDay || dayHours[day] > busiestDay.hours)) {
      busiestDay = { day, hours: dayHours[day] };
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
