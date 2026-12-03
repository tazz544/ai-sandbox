const RETRY_DELAY_MS = 500;
const TIMEOUT_MS = 5000;

async function singleFetch(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response.json() as Promise<unknown>;
}

/** One 5 s attempt; on failure waits 500 ms and retries once (PROJECT-SPEC §8). */
export async function fetchExternalJson(url: string): Promise<unknown> {
  try {
    return await singleFetch(url);
  } catch (first) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    try {
      return await singleFetch(url);
    } catch {
      throw first;
    }
  }
}
