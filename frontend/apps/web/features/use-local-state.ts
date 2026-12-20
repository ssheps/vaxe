import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

export function useLocalState<T>(
  key: string,
  initial: T,
  parse: (raw: string | null) => T,
) {
  const subscribe = useCallback(
    (refresh: () => void) => {
      window.addEventListener("storage", refresh);
      window.addEventListener(key, refresh);
      return () => {
        window.removeEventListener("storage", refresh);
        window.removeEventListener(key, refresh);
      };
    },
    [key],
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const stored = useMemo(() => {
    try {
      return { value: parse(raw ?? null), damaged: false };
    } catch {
      return { value: initial, damaged: true };
    }
  }, [raw, initial, parse]);
  const [temporary, setTemporary] = useState<T | null>(null);
  function save(next: T) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(key));
      setTemporary(null);
    } catch {
      setTemporary(() => next);
    }
  }
  return {
    value: temporary ?? stored.value,
    save,
    damaged: stored.damaged && temporary === null,
    offline: raw === undefined || temporary !== null,
  };
}
