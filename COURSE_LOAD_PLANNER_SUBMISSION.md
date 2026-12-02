# Course Load Planner — Code Explanation

**Name:** [Your Full Name]  
**Section:** [Your Section]  
**Public URL:** [https://YOUR-VERCEL-URL.vercel.app/courses](https://YOUR-VERCEL-URL.vercel.app/courses)

---

## 1. List Rendering and Enrollment

In `src/app/courses/page.tsx`, the page remains a Next.js **Server Component** and stores the four CIT-U CPE courses in an array of objects, each with a unique `id` (`c1` through `c4`). Calling `courses.map()` returns a new array of `<CourseCard />` JSX elements—one per course object. React uses `key={course.id}` as a stable identifier for each card, while `code`, `title`, and `units` are passed down as typed props.

```tsx
// src/app/courses/page.tsx (Server Component)
{courses.map((course) => (
  <CourseCard
    key={course.id}
    code={course.code}
    title={course.title}
    units={course.units}
  />
))}
```

In `src/components/CourseCard.tsx`, `"use client";` is required on Line 1 because the component uses `useState` and an `onClick` handler, which require browser interactivity. Each card initializes `useState(false)` so it starts unenrolled and toggles independently. Clicking the button flips `isEnrolled` to `!isEnrolled`, and a ternary expression updates the button label between `Enroll Now` and `Enrolled (Click to Drop)`.

```tsx
// src/components/CourseCard.tsx (Client Component)
const [isEnrolled, setIsEnrolled] = useState(false);

const handleToggle = () => {
  const nextState = !isEnrolled;
  setIsEnrolled(nextState);
  setCourseEnrollment(code, units, nextState);
};

<span>{isEnrolled ? "Enrolled (Click to Drop)" : "Enroll Now"}</span>
```

---

## 2. Personal Feature: Real-Time Enrolled Units Total & Active Load Status

I added a real-time **Enrolled Units Total** summary bar (`src/components/LoadSummaryBar.tsx`) backed by `src/context/CourseLoadContext.tsx`, extending the card's **Active Load** badge.

Whenever a card toggles enrollment, `setCourseEnrollment(code, units, enrolled)` updates `enrolledMap`. JavaScript calculates total units with `Object.values(enrolledMap).reduce((sum, u) => sum + u, 0)`, enrolled course count with `values.length`, and progress bar width with `Math.min(100, Math.round((totalUnits / maxUnits) * 100))`.

```ts
// src/context/CourseLoadContext.tsx
const values = Object.values(enrolledMap);
const totalUnits = values.reduce((sum, u) => sum + u, 0);
const enrolledCount = values.length;
```

**Live Testing:** I opened the deployed Vercel URL in a private window to confirm it loaded without a login, verified all four courses started at `0 / 12 units`, enrolled and dropped courses to confirm independent toggling and accurate unit totals, and checked both phone and desktop viewports for zero horizontal scrolling.

---

## 3. AI Use Declaration

I used **Antigravity (Gemini)** to help scaffold the Next.js App Router project, design the responsive Tailwind CSS UI, and structure `CourseLoadContext` for the Enrolled Units Total feature. I verified and adapted all output by reviewing the Server/Client component boundaries, running `npm run build` and `npm run lint`, and testing the enrollment, drop, and responsive behaviors in the browser.
