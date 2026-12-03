import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/app/api/_lib/errorResponse";
import { nearestStationQuerySchema } from "@/domain/schemas";
import { findNearestStation } from "@/infrastructure/weather/stations";

export async function GET(request: NextRequest) {
  try {
    const query = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = nearestStationQuerySchema.safeParse(query);
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", {
        details: z.treeifyError(parsed.error),
      });
    }

    const { lat, lon, radiusKm } = parsed.data;
    // `null` on the wire when no station lies within the radius (Q12).
    return Response.json(findNearestStation({ lat, lon }, radiusKm));
  } catch (error) {
    console.error("GET /api/stations/nearest failed", error);
    return errorResponse("INTERNAL_ERROR");
  }
}
