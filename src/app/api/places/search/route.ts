import type { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/app/api/_lib/errorResponse";
import { placesSearchQuerySchema } from "@/domain/schemas";
import {
  GeocodingUnavailableError,
  searchPlaces,
} from "@/infrastructure/geocoding/searchPlaces";

export async function GET(request: NextRequest) {
  try {
    const query = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = placesSearchQuerySchema.safeParse(query);
    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", {
        details: z.treeifyError(parsed.error),
      });
    }

    return Response.json(await searchPlaces(parsed.data.q));
  } catch (error) {
    if (error instanceof GeocodingUnavailableError) {
      return errorResponse("GEOCODING_UNAVAILABLE");
    }
    console.error("GET /api/places/search failed", error);
    return errorResponse("INTERNAL_ERROR");
  }
}
