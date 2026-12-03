import type { Status } from "@/domain/types";

const STATUS_RANK: Record<Status, number> = {
  NO_GO: 4,
  MARGINAL: 3,
  UNKNOWN: 2,
  GO: 1,
};

export function worstStatus(statuses: Status[]): Status {
  return statuses.reduce<Status>(
    (best, s) => (STATUS_RANK[s] > STATUS_RANK[best] ? s : best),
    "GO",
  );
}
