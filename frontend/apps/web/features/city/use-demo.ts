import { useMemo, useState, useSyncExternalStore } from "react";
import { initial, parseDemo, type Demo } from "./model";

const key = "vaxe.nhatrang.preview-v1";
function read() {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(key, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(key, refresh);
  };
}
function decode(raw: ReturnType<typeof read>) {
  if (raw === undefined) return { demo: initial, damaged: false };
  try {
    return { demo: parseDemo(raw), damaged: false };
  } catch {
    return { demo: initial, damaged: true };
  }
}
export function useDemo() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const { demo: stored, damaged } = useMemo(() => decode(raw), [raw]);
  const [temporary, setTemporary] = useState<Demo | null>(null);
  const demo = temporary ?? stored;
  function update(patch: Partial<Demo>) {
    const next = { ...demo, ...patch };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(key));
      setTemporary(null);
    } catch {
      setTemporary(next);
    }
  }
  return {
    demo,
    update,
    damaged,
    offline: raw === undefined || temporary !== null,
  };
}
