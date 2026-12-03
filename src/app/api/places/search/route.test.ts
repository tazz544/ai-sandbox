import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { GET } from "@/app/api/places/search/route";
import { NextRequest } from "next/server";

describe("FR-01 GET /api/places/search", () => {
  beforeEach(() => {
    process.env.WEATHER_PROVIDER = "mock";
  });
  afterEach(() => {
    delete process.env.WEATHER_PROVIDER;
  });

  it("FR-01: finds EPWR by ICAO", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/places/search?q=EPWR"),
    );
    expect(response.status).toBe(200);
    const places = await response.json();
    expect(places[0].icao).toBe("EPWR");
  });

  it("FR-01: empty or one-character query is rejected", async () => {
    for (const q of ["", "a"]) {
      const response = await GET(
        new NextRequest(
          `http://localhost/api/places/search?q=${encodeURIComponent(q)}`,
        ),
      );
      expect(response.status).toBe(400);
      expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    }
    const missing = await GET(
      new NextRequest("http://localhost/api/places/search"),
    );
    expect(missing.status).toBe(400);
  });

  it("FR-02: short query is rejected", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/places/search?q=a"),
    );
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });
});
