import { useSyncExternalStore } from "react";
function setTheme(light: boolean) {
  document.documentElement.dataset.theme = light ? "light" : "dark";
  window.dispatchEvent(new Event("planner-theme-change"));
}
function subscribeTheme(sync: () => void) {
  const storage = (e: StorageEvent) => {
    if (e.key === "planner-theme" || e.key === null)
      setTheme(e.newValue === "light");
  };
  const refresh = () => {
    try {
      setTheme(localStorage.getItem("planner-theme") === "light");
    } catch {}
  };
  window.addEventListener("planner-theme-change", sync);
  window.addEventListener("storage", storage);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.removeEventListener("planner-theme-change", sync);
    window.removeEventListener("storage", storage);
    window.removeEventListener("pageshow", refresh);
  };
}
export function useLightTheme() {
  return useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "light",
    () => false,
  );
}
export function chooseTheme(light: boolean) {
  setTheme(light);
  try {
    localStorage.setItem("planner-theme", light ? "light" : "dark");
  } catch {
    /* Theme still applies in this tab. */
  }
}
