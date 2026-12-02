export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export type WorkloadLevel = "Moderate" | "Heavy" | "Intense";

export interface ScheduleSlot {
  days: DayOfWeek[];
  startHour: number;
  endHour: number;
  room: string;
  kind: "Lecture" | "Lab";
}

export interface Course {
  id: string;
  code: string;
  title: string;
  units: number;
  slots: ScheduleSlot[];
  studyHoursPerWeek: number;
  workload: WorkloadLevel;
}

export const COURSES: Course[] = [
  {
    id: "c1",
    code: "CPEPE361",
    title: "Software Dev 1",
    units: 3,
    studyHoursPerWeek: 6,
    workload: "Heavy",
    slots: [
      {
        days: ["Mon", "Wed"],
        startHour: 9,
        endHour: 10.5,
        room: "NGE 302",
        kind: "Lecture",
      },
      {
        days: ["Fri"],
        startHour: 13,
        endHour: 15,
        room: "CPE Lab 2",
        kind: "Lab",
      },
    ],
  },
  {
    id: "c2",
    code: "CPE363",
    title: "Software Design",
    units: 3,
    studyHoursPerWeek: 6,
    workload: "Heavy",
    slots: [
      {
        days: ["Tue", "Thu"],
        startHour: 10,
        endHour: 11.5,
        room: "NGE 304",
        kind: "Lecture",
      },
      {
        days: ["Fri"],
        startHour: 9,
        endHour: 11,
        room: "CPE Lab 1",
        kind: "Lab",
      },
    ],
  },
  {
    id: "c3",
    code: "ES085",
    title: "Computer Prog 2",
    units: 2,
    studyHoursPerWeek: 4,
    workload: "Moderate",
    slots: [
      {
        days: ["Mon", "Wed"],
        startHour: 13,
        endHour: 14.5,
        room: "GLE 201",
        kind: "Lab",
      },
    ],
  },
  {
    id: "c4",
    code: "CPE463",
    title: "Computer Arch",
    units: 4,
    studyHoursPerWeek: 8,
    workload: "Intense",
    slots: [
      {
        days: ["Tue", "Thu"],
        startHour: 13.5,
        endHour: 15.5,
        room: "NGE 401",
        kind: "Lecture",
      },
      {
        days: ["Sat"],
        startHour: 9,
        endHour: 12,
        room: "Hardware Lab",
        kind: "Lab",
      },
    ],
  },
  {
    id: "c5",
    code: "CPE365",
    title: "Embedded Systems",
    units: 3,
    studyHoursPerWeek: 7,
    workload: "Intense",
    slots: [
      {
        days: ["Tue", "Thu"],
        startHour: 10.5,
        endHour: 12,
        room: "Hardware Lab",
        kind: "Lab",
      },
    ],
  },
  {
    id: "c6",
    code: "MATH211",
    title: "Differential Equations",
    units: 3,
    studyHoursPerWeek: 5,
    workload: "Moderate",
    slots: [
      {
        days: ["Mon", "Wed", "Fri"],
        startHour: 10,
        endHour: 11,
        room: "ACAD 205",
        kind: "Lecture",
      },
    ],
  },
];
