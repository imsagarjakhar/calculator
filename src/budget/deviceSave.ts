import { upgradeBudget, validBudget, type Budget } from "./model";

// Opt-in only. The key below exists only while the person has saving switched
// on (or until they delete it): its presence is the consent.
export const savedBudgetKey = "intimetec-salary-budget-saved-v1";
// Earlier versions wrote this on every edit without asking and never read it.
const legacyKey = "intimetec-salary-budget-v1";

export type SavedCopy =
  | { status: "ok"; plan: Budget }
  | { status: "none" | "unreadable" | "blocked" };

export function loadSavedBudget(): SavedCopy {
  let text: string | null;
  try {
    text = localStorage.getItem(savedBudgetKey);
  } catch {
    return { status: "blocked" };
  }
  if (text === null) return { status: "none" };
  try {
    const value: unknown = JSON.parse(text);
    if (validBudget(value)) return { status: "ok", plan: upgradeBudget(value) };
  } catch {
    // Damaged text is reported below, never restored.
  }
  return { status: "unreadable" };
}
export function removeLegacyBudget() {
  try {
    localStorage.removeItem(legacyKey);
  } catch {
    // Blocked storage holds nothing this page can remove.
  }
}
/** Creates or replaces the copy. False when storage is blocked or full. */
export function startSaving(plan: Budget) {
  try {
    localStorage.setItem(savedBudgetKey, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}
/** Updates an existing copy only, so a tab cannot bring back a deleted one. */
export function updateSavedBudget(plan: Budget) {
  try {
    if (localStorage.getItem(savedBudgetKey) === null) return "deleted";
  } catch {
    return "failed";
  }
  return startSaving(plan) ? "saved" : "failed";
}
export function deleteSavedBudget() {
  try {
    localStorage.removeItem(savedBudgetKey);
    localStorage.removeItem(legacyKey);
    return true;
  } catch {
    return false;
  }
}
