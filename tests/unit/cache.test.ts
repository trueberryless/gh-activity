import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { getCachedActivity, setCachedActivity } from "../../src/libs/cache";

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size;
    },
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("activity cache", () => {
  test("returns activity that was stored less than an hour ago", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    setCachedActivity("octocat", { events: [], nextPage: 2 });

    vi.setSystemTime(new Date("2026-01-01T00:59:00Z"));

    expect(getCachedActivity("octocat")).toMatchObject({
      events: [],
      nextPage: 2,
    });
  });

  test("drops activity that is older than an hour", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    setCachedActivity("octocat", { events: [], nextPage: null });

    vi.setSystemTime(new Date("2026-01-01T01:00:01Z"));

    expect(getCachedActivity("octocat")).toBeNull();
  });

  test("removes expired and corrupt entries when storing activity", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    setCachedActivity("expired", { events: [], nextPage: null });
    store.set("github_events_broken", "{");
    store.set("theme", "dark");

    vi.setSystemTime(new Date("2026-01-01T00:30:00Z"));
    setCachedActivity("fresh", { events: [], nextPage: null });

    vi.setSystemTime(new Date("2026-01-01T01:00:01Z"));
    setCachedActivity("octocat", { events: [], nextPage: null });

    expect([...store.keys()]).toEqual([
      "theme",
      "github_events_fresh",
      "github_events_octocat",
    ]);
  });

  test("ignores a missing or corrupt entry", () => {
    expect(getCachedActivity("nobody")).toBeNull();

    store.set("github_events_broken", "{");

    expect(getCachedActivity("broken")).toBeNull();
  });
});
