/** Remembers whether pipeline plans should wait for approval. */
const KEY = "nm-review-plan";
const listeners = new Set<() => void>();

export function reviewPreference(): boolean {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";
}

export function setReviewPreference(on: boolean): void {
  window.localStorage.setItem(KEY, on ? "1" : "0");
  listeners.forEach((listener) => listener());
}

export function subscribeReviewPreference(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
