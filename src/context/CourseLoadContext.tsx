"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "cit-cpe-course-load-v1";
const STORAGE_EVENT = "cit-cpe-course-load-change";
const EMPTY_MAP: Record<string, number> = {};

let cachedRaw: string | null = null;
let cachedMap: Record<string, number> = EMPTY_MAP;

function getSnapshot(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedMap;
    cachedRaw = raw;
    if (!raw) {
      cachedMap = EMPTY_MAP;
      return cachedMap;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const validEntries: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "number" && Number.isFinite(v) && v > 0) {
          validEntries[k] = v;
        }
      }
      cachedMap = validEntries;
      return cachedMap;
    }
  } catch {
    // Ignore malformed storage data
  }
  cachedMap = EMPTY_MAP;
  return cachedMap;
}

function getServerSnapshot(): Record<string, number> {
  return EMPTY_MAP;
}

function subscribe(callback: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) {
      callback();
    }
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(STORAGE_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORAGE_EVENT, onCustom);
  };
}

function writeEnrolledMap(next: Record<string, number>) {
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedMap = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

interface CourseLoadContextValue {
  enrolledMap: Record<string, number>;
  totalUnits: number;
  enrolledCount: number;
  canUndoClear: boolean;
  lastClearedCount: number;
  announcement: string;
  setCourseEnrollment: (code: string, units: number, enrolled: boolean) => void;
  loadPreset: (entries: Record<string, number>) => void;
  clearAll: () => void;
  undoClear: () => void;
  dismissUndo: () => void;
}

const CourseLoadContext = createContext<CourseLoadContextValue | null>(null);

export function CourseLoadProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const enrolledMap = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const [lastClearedMap, setLastClearedMap] = useState<Record<
    string,
    number
  > | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const setCourseEnrollment = useCallback(
    (code: string, units: number, enrolled: boolean) => {
      clearUndoTimer();
      setLastClearedMap(null);
      const prev = getSnapshot();
      if (enrolled) {
        const next = { ...prev, [code]: units };
        writeEnrolledMap(next);
        const total = Object.values(next).reduce((s, u) => s + u, 0);
        setAnnouncement(
          `Enrolled in ${code} (${units} units). Total load: ${total} units.`
        );
      } else {
        const next = { ...prev };
        delete next[code];
        writeEnrolledMap(next);
        const total = Object.values(next).reduce((s, u) => s + u, 0);
        setAnnouncement(
          `Dropped ${code}. Total load: ${total} units.`
        );
      }
    },
    [clearUndoTimer]
  );

  const loadPreset = useCallback(
    (entries: Record<string, number>) => {
      clearUndoTimer();
      setLastClearedMap(null);
      writeEnrolledMap(entries);
      const count = Object.keys(entries).length;
      const total = Object.values(entries).reduce((s, u) => s + u, 0);
      setAnnouncement(
        `Loaded sample balanced schedule: ${count} courses, ${total} units.`
      );
    },
    [clearUndoTimer]
  );

  const clearAll = useCallback(() => {
    const prev = getSnapshot();
    const count = Object.keys(prev).length;
    if (count === 0) return;

    clearUndoTimer();
    setLastClearedMap(prev);
    writeEnrolledMap({});
    setAnnouncement(
      `Cleared ${count} ${count === 1 ? "course" : "courses"}. Undo available.`
    );

    undoTimerRef.current = setTimeout(() => {
      setLastClearedMap(null);
    }, 8000);
  }, [clearUndoTimer]);

  const undoClear = useCallback(() => {
    if (!lastClearedMap) return;
    clearUndoTimer();
    writeEnrolledMap(lastClearedMap);
    const count = Object.keys(lastClearedMap).length;
    setLastClearedMap(null);
    setAnnouncement(
      `Restored ${count} ${count === 1 ? "course" : "courses"}.`
    );
  }, [clearUndoTimer, lastClearedMap]);

  const dismissUndo = useCallback(() => {
    clearUndoTimer();
    setLastClearedMap(null);
  }, [clearUndoTimer]);

  const values = Object.values(enrolledMap);
  const totalUnits = values.reduce((sum, u) => sum + u, 0);
  const enrolledCount = values.length;
  const lastClearedCount = lastClearedMap
    ? Object.keys(lastClearedMap).length
    : 0;

  return (
    <CourseLoadContext.Provider
      value={{
        enrolledMap,
        totalUnits,
        enrolledCount,
        canUndoClear: lastClearedCount > 0,
        lastClearedCount,
        announcement,
        setCourseEnrollment,
        loadPreset,
        clearAll,
        undoClear,
        dismissUndo,
      }}
    >
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
    </CourseLoadContext.Provider>
  );
}

export function useCourseLoad() {
  const ctx = useContext(CourseLoadContext);
  if (!ctx) {
    throw new Error("useCourseLoad must be used inside CourseLoadProvider");
  }
  return ctx;
}
