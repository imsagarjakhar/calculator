import { useEffect, useState } from "react";

/** State kept on this device. It falls back to memory when storage is blocked. */
export function useStored<T>(
  key: string,
  initial: T,
  valid: (value: unknown) => value is T,
) {
  const [value, setValue] = useState(initial);

  // Read after the first render, so prerendered and browser markup match.
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (valid(saved)) setValue(saved);
    } catch {
      // Unreadable or blocked storage keeps the initial value.
    }
    // The validator is stable in meaning; only a new key needs a new read.
  }, [key]);

  function save(next: T) {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The value then lasts until the page closes.
    }
  }
  return [value, save] as const;
}
