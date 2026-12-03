import type { MinimaProfile, RuleId } from "@/domain/types";
import { texts } from "@/shared/texts";

const allRuleIds: RuleId[] = [
  "R-VIS",
  "R-CEIL",
  "R-CEIL-ALT",
  "R-WIND",
  "R-GUST",
  "R-GUST-SPREAD",
  "R-TS",
  "R-ICE",
  "R-FZRA",
  "R-DAYLIGHT",
];

function fullThresholds(
  entries: Partial<Record<RuleId, { noGo?: number; marginal?: number }>>,
): Record<RuleId, { noGo?: number; marginal?: number }> {
  const out = {} as Record<RuleId, { noGo?: number; marginal?: number }>;
  for (const id of allRuleIds) {
    out[id] = entries[id] ?? {};
  }
  return out;
}

export const standardVfrProfile: MinimaProfile = {
  id: "standard-vfr",
  name: texts.profiles.standardVfr,
  builtIn: true,
  thresholds: fullThresholds({
    "R-VIS": { noGo: 1500, marginal: 5000 },
    "R-CEIL": { noGo: 600, marginal: 1500 },
    "R-CEIL-ALT": { marginal: 500 },
    "R-WIND": { noGo: 35, marginal: 25 },
    "R-GUST": { noGo: 40, marginal: 30 },
    "R-GUST-SPREAD": { marginal: 15 },
    "R-TS": { noGo: 2000, marginal: 1000 },
    "R-ICE": { marginal: 1000 },
    "R-FZRA": {},
    "R-DAYLIGHT": {},
  }),
};

export const conservativeProfile: MinimaProfile = {
  id: "conservative",
  name: texts.profiles.conservative,
  builtIn: true,
  thresholds: fullThresholds({
    "R-VIS": { noGo: 5000, marginal: 8000 },
    "R-CEIL": { noGo: 1000, marginal: 2000 },
    "R-CEIL-ALT": { marginal: 500 },
    "R-WIND": { noGo: 25, marginal: 18 },
    "R-GUST": { noGo: 30, marginal: 20 },
    "R-GUST-SPREAD": { marginal: 10 },
    "R-TS": { noGo: 2000, marginal: 1000 },
    "R-ICE": { marginal: 1000 },
    "R-FZRA": {},
    "R-DAYLIGHT": {},
  }),
};

export const builtInProfiles: MinimaProfile[] = [
  standardVfrProfile,
  conservativeProfile,
];
