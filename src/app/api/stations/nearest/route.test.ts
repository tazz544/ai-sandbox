import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/stations/nearest/route";
import { NextRequest } from "next/server";

function getNearest(params: string) {
  return GET(
    new NextRequest(`http://localhost/api/stations/nearest?${params}`),
  );
}

describe("FR-04 GET /api/stations/nearest", () => {
  it("FR-04: returns EPWR at airport position", async () => {
    const response = await getNearest("lat=51.1027&lon=16.8858");
    expect(response.status).toBe(200);
    const station = await response.json();
    expect(station?.icao).toBe("EPWR");
  });

  it("FR-04: radiusKm=10 returns null when no station in range", async () => {
    const response = await getNearest("lat=50.8989&lon=15.7856&radiusKm=10");
    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
  });

  it("FR-04: default radius finds EPWR within 30 km", async () => {
    const response = await getNearest("lat=50.92&lon=16.8858");
    expect(response.status).toBe(200);
    expect((await response.json())?.icao).toBe("EPWR");
  });

  it("FR-02: invalid lat returns VALIDATION_ERROR", async () => {
    const response = await getNearest("lat=91&lon=16.8858");
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  });
});
