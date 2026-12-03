import { cacheLife } from "next/cache";
import { fetchExternalJson } from "@/infrastructure/fetchExternalJson";

export interface CachedResponse<T = unknown> {
  data: T;
  fetchedAtUtc: string;
}

export async function fetchModelForecast(url: string): Promise<CachedResponse> {
  "use cache";
  cacheLife({ revalidate: 600, expire: 900 });
  return {
    data: await fetchExternalJson(url),
    fetchedAtUtc: new Date().toISOString(),
  };
}

export async function fetchMetar(url: string): Promise<CachedResponse> {
  "use cache";
  cacheLife({ revalidate: 240, expire: 300 });
  return {
    data: await fetchExternalJson(url),
    fetchedAtUtc: new Date().toISOString(),
  };
}

export async function fetchTaf(url: string): Promise<CachedResponse> {
  "use cache";
  cacheLife({ revalidate: 900, expire: 1800 });
  return {
    data: await fetchExternalJson(url),
    fetchedAtUtc: new Date().toISOString(),
  };
}
