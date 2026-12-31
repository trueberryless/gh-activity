import type { GitHubEvent } from "./github";

const CACHE_KEY_PREFIX = "github_events_";
const CACHE_EXPIRATION_MS = 60 * 60 * 1000;

export function getCachedActivity(username: string): CachedActivity | null {
  return readFreshActivity(getCacheKey(username), Date.now());
}

export function setCachedActivity(
  username: string,
  activity: Omit<CachedActivity, "timestamp">
) {
  try {
    removeExpiredActivity(Date.now());
    localStorage.setItem(
      getCacheKey(username),
      JSON.stringify({ ...activity, timestamp: Date.now() })
    );
  } catch (error) {
    console.warn("[gh-activity] Failed to cache activity.", error);
  }
}

function removeExpiredActivity(now: number) {
  const keys = Array.from({ length: localStorage.length }, (_, index) =>
    localStorage.key(index)
  );

  for (const key of keys) {
    if (!key?.startsWith(CACHE_KEY_PREFIX)) continue;
    if (!readFreshActivity(key, now)) localStorage.removeItem(key);
  }
}

function readFreshActivity(key: string, now: number): CachedActivity | null {
  try {
    const value = localStorage.getItem(key);
    if (!value) return null;

    const activity: CachedActivity = JSON.parse(value);

    return isCachedActivityFresh(activity, now) ? activity : null;
  } catch {
    return null;
  }
}

function isCachedActivityFresh(activity: CachedActivity, now: number) {
  return (
    Array.isArray(activity.events) &&
    typeof activity.timestamp === "number" &&
    now - activity.timestamp < CACHE_EXPIRATION_MS
  );
}

function getCacheKey(username: string) {
  return `${CACHE_KEY_PREFIX}${username}`;
}

export interface CachedActivity {
  events: GitHubEvent[];
  nextPage: number | null;
  timestamp: number;
}
