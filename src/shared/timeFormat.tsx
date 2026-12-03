"use client";

import { createContext, use, useState, type ReactNode } from "react";

export type TimeFormat = "local" | "utc";

interface TimeFormatValue {
  timeFormat: TimeFormat;
  setTimeFormat: (timeFormat: TimeFormat) => void;
}

const TimeFormatContext = createContext<TimeFormatValue | null>(null);

/** NFR-07: local time is the default; the header switch sets how every time is shown. */
export function TimeFormatProvider({ children }: { children: ReactNode }) {
  const [timeFormat, setTimeFormat] = useState<TimeFormat>("local");

  return (
    <TimeFormatContext.Provider value={{ timeFormat, setTimeFormat }}>
      {children}
    </TimeFormatContext.Provider>
  );
}

export function useTimeFormat(): TimeFormatValue {
  const value = use(TimeFormatContext);
  if (value === null) {
    throw new Error("useTimeFormat() needs a <TimeFormatProvider> above it");
  }
  return value;
}
