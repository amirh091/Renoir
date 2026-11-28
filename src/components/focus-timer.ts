"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

interface TimerState {
  duration: number;
  left: number;
  end: number | null;
  task: string;
  started: boolean;
  preference: number;
}
const key = "aether-focus";
let memoryState: string | null = null;
function snapshot() {
  try {
    return localStorage.getItem(key) ?? memoryState;
  } catch {
    return memoryState;
  }
}
function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) callback();
  };
  window.addEventListener("storage", storage);
  window.addEventListener("aether-focus-change", callback);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener("aether-focus-change", callback);
  };
}
function persist(state: TimerState) {
  memoryState = JSON.stringify(state);
  try {
    localStorage.setItem(key, memoryState);
  } catch {
    /* Keep a functional in-memory timer when storage is unavailable. */
  }
  window.dispatchEvent(new Event("aether-focus-change"));
}
const serverSnapshot = () => null;
export function useFocusTimer(
  defaultMinutes: number,
  onFinish: (n: number) => void,
) {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const timer = useMemo<TimerState>(() => {
    const initial = {
      duration: defaultMinutes,
      left: defaultMinutes * 60,
      end: null,
      task: "",
      started: false,
      preference: defaultMinutes,
    };
    try {
      const v = raw ? JSON.parse(raw) : null;
      if (
        !v ||
        ![15, 25, 45, 50].includes(v.duration) ||
        !Number.isFinite(v.left) ||
        v.left < 0 ||
        v.left > v.duration * 60 ||
        (v.end !== null && !Number.isFinite(v.end)) ||
        typeof v.started !== "boolean"
      )
        return initial;
      if (!v.started && v.preference !== defaultMinutes) return initial;
      return { ...initial, ...v };
    } catch {
      return initial;
    }
  }, [raw, defaultMinutes]);
  const [now, setNow] = useState(() => Date.now());
  const complete = useRef(onFinish);
  useEffect(() => {
    complete.current = onFinish;
  }, [onFinish]);
  useEffect(() => {
    if (!timer.end) return;
    const end = timer.end;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= end && snapshot() === raw) {
        persist({
          ...timer,
          end: null,
          left: timer.duration * 60,
          started: false,
        });
        complete.current(timer.duration);
      }
    };
    const first = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 500);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(id);
    };
  }, [raw, timer]);
  const remaining = timer.end
    ? Math.max(0, Math.ceil((timer.end - now) / 1000))
    : timer.left;
  const time = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  const change = (patch: Partial<TimerState>) =>
    persist({ ...timer, ...patch, preference: defaultMinutes });
  return {
    ...timer,
    remaining,
    time,
    setDuration: (n: number) =>
      change({ duration: n, left: n * 60, end: null, started: false }),
    setTask: (id: string) => change({ task: id }),
    start: () => {
      const t = Date.now();
      setNow(t);
      change({ started: true, end: t + timer.left * 1000 });
    },
    pause: () =>
      change({
        end: null,
        left: timer.end
          ? Math.max(1, Math.ceil((timer.end - Date.now()) / 1000))
          : timer.left,
      }),
    reset: () =>
      change({ end: null, left: timer.duration * 60, started: false }),
  };
}
