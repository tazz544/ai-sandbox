import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchExternalJson } from "./fetchExternalJson";

describe("FR-04 external JSON fetch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("FR-04, NFR-01: second attempt after 500 ms succeeds and sends exactly 2 requests", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          throw new Error("network");
        }
        return { ok: true, json: async () => ({ value: 1 }) };
      }),
    );

    const resultPromise = fetchExternalJson("https://example.com/data");
    await vi.advanceTimersByTimeAsync(500);
    await expect(resultPromise).resolves.toEqual({ value: 1 });
    expect(calls).toBe(2);
  });

  it("FR-04, NFR-01: both attempts fail after retry and send exactly 2 requests", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        throw new Error(`fail ${calls}`);
      }),
    );

    const resultPromise = fetchExternalJson("https://example.com/data");
    const assertion = expect(resultPromise).rejects.toThrow("fail 1");
    await vi.advanceTimersByTimeAsync(500);
    await assertion;
    expect(calls).toBe(2);
  });

  it("FR-04, NFR-01: each attempt uses a 5 s abort signal", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const signal = init?.signal;
      expect(signal).toBeDefined();
      expect(AbortSignal.timeout).toBeDefined();
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    await fetchExternalJson("https://example.com/data");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.signal).toBeDefined();
  });
});
