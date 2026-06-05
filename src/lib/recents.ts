// Recently-used commands, persisted to localStorage.
// Tiny module so it's easy to read and easy to swap for a real store later.

const KEY = "raycast:recents:v1";
const MAX = 6;

export interface RecentEntry {
  id: string;
  at: number; // epoch ms
  count: number;
}

function read(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is RecentEntry =>
        e && typeof e.id === "string" && typeof e.at === "number" && typeof e.count === "number",
    );
  } catch {
    return [];
  }
}

function write(entries: RecentEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX)));
  } catch {
    /* quota / private mode — ignore */
  }
}

export function getRecents(): RecentEntry[] {
  // newest first, then by frequency as a tiebreaker
  return read().sort((a, b) => b.at - a.at || b.count - a.count);
}

export function recordUse(id: string): RecentEntry[] {
  const now = Date.now();
  const list = read();
  const existing = list.find(e => e.id === id);
  if (existing) {
    existing.at = now;
    existing.count += 1;
  } else {
    list.unshift({ id, at: now, count: 1 });
  }
  const sorted = list.sort((a, b) => b.at - a.at).slice(0, MAX);
  write(sorted);
  return sorted;
}

export function clearRecents() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
