"use client";

import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TimeFormatProvider } from "@/shared/timeFormat";

let browserQueryClient: QueryClient | undefined;

function getQueryClient(): QueryClient {
  // Keep server renders isolated and preserve the browser cache across renders.
  if (typeof window === "undefined") {
    return new QueryClient();
  }
  browserQueryClient ??= new QueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <TimeFormatProvider>{children}</TimeFormatProvider>
    </QueryClientProvider>
  );
}
