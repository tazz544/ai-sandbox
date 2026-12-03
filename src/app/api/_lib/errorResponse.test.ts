import { describe, expect, it } from "vitest";
import { errorResponse } from "@/app/api/_lib/errorResponse";
import { texts } from "@/shared/texts";

describe("NFR-08 errorResponse", () => {
  it("NFR-08: VALIDATION_ERROR returns 400 Polish message", async () => {
    const res = errorResponse("VALIDATION_ERROR");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe(texts.api.errors.VALIDATION_ERROR);
    expect(body.error).not.toHaveProperty("stack");
  });

  it("NFR-08: route and service errors use correct HTTP status", async () => {
    expect((await errorResponse("ROUTE_TOO_SHORT")).status).toBe(422);
    expect((await errorResponse("ROUTE_TOO_LONG")).status).toBe(422);
    expect((await errorResponse("RATE_LIMITED")).status).toBe(429);
    expect((await errorResponse("WEATHER_PROVIDER_UNAVAILABLE")).status).toBe(
      502,
    );
  });
});
