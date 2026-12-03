import type {
  ApiErrorBody,
  RouteAssessment,
  RouteRequest,
  Waypoint,
} from "@/domain/types";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error.message);
    this.name = "ApiError";
    this.code = body.error.code;
    this.status = status;
    this.body = body;
  }
}

async function parseJsonError(response: Response): Promise<ApiError> {
  const body = (await response.json()) as ApiErrorBody;
  return new ApiError(response.status, body);
}

export async function postRouteAssessment(
  request: RouteRequest,
  scenario: string | null,
  signal?: AbortSignal,
): Promise<RouteAssessment> {
  const url = new URL("/api/route/assess", window.location.origin);
  if (scenario) {
    url.searchParams.set("scenario", scenario);
  }
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok) {
    throw await parseJsonError(response);
  }
  return (await response.json()) as RouteAssessment;
}

export async function searchPlaces(
  phrase: string,
  signal?: AbortSignal,
): Promise<Waypoint[]> {
  const url = new URL("/api/places/search", window.location.origin);
  url.searchParams.set("q", phrase);
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw await parseJsonError(response);
  }
  return (await response.json()) as Waypoint[];
}
