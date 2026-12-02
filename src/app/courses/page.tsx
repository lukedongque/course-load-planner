import LoadSummaryBar from "@/components/LoadSummaryBar";
import WorkspaceTabs from "@/components/WorkspaceTabs";
import { COURSES } from "@/data/courses";

export default function CoursesPage() {
  const maxUnits = COURSES.reduce((sum, course) => sum + course.units, 0);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Course Load Planner
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Plan your CIT-U Computer Engineering semester load, catch timetable
          clashes early, and balance weekly study hours.
        </p>
      </header>

      <div className="space-y-6">
        <LoadSummaryBar maxUnits={maxUnits} totalCourses={COURSES.length} />
        <WorkspaceTabs courses={COURSES} />
      </div>
    </main>
  );
}
