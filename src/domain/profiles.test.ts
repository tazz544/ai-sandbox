import { describe, expect, it } from "vitest";
import { evaluatePoint } from "@/domain/assess";
import {
  builtInProfiles,
  conservativeProfile,
  standardVfrProfile,
} from "@/domain/profiles";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";
import type { MinimaProfile, RuleId } from "@/domain/types";
import { texts } from "@/shared/texts";

const ALL_RULES: RuleId[] = [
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

describe("FR-05 built-in profiles", () => {
  it("FR-05: builtInProfiles lists Standardowy VFR and Konserwatywny", () => {
    expect(builtInProfiles).toHaveLength(2);
    const std = builtInProfiles.find((p) => p.id === "standard-vfr");
    const con = builtInProfiles.find((p) => p.id === "conservative");
    expect(std?.name).toBe(texts.profiles.standardVfr);
    expect(con?.name).toBe(texts.profiles.conservative);
    expect(std?.builtIn).toBe(true);
    expect(con?.builtIn).toBe(true);
    for (const ruleId of ALL_RULES) {
      expect(std?.thresholds[ruleId]).toBeDefined();
      expect(con?.thresholds[ruleId]).toBeDefined();
    }
    expect(standardVfrProfile.thresholds["R-VIS"]).toEqual({
      noGo: 1500,
      marginal: 5000,
    });
  });

  it("FR-05: profile swap changes point status", () => {
    const wx = baselineWeather({ visibilityM: 4000 });
    const std = evaluatePoint(wx, standardVfrProfile, baselineFlight);
    const con = evaluatePoint(wx, conservativeProfile, baselineFlight);
    expect(std.find((r) => r.ruleId === "R-VIS")?.status).toBe("MARGINAL");
    expect(con.find((r) => r.ruleId === "R-VIS")?.status).toBe("NO_GO");
  });

  it("FR-05: custom profile thresholds", () => {
    const custom: MinimaProfile = {
      id: "custom",
      name: "Test",
      builtIn: false,
      thresholds: {
        ...standardVfrProfile.thresholds,
        "R-VIS": { noGo: 3000, marginal: 6000 },
      },
    };
    const wx = baselineWeather({ visibilityM: 5500 });
    const customVis = evaluatePoint(wx, custom, baselineFlight).find(
      (r) => r.ruleId === "R-VIS",
    );
    const stdVis = evaluatePoint(wx, standardVfrProfile, baselineFlight).find(
      (r) => r.ruleId === "R-VIS",
    );
    expect(customVis?.status).toBe("MARGINAL");
    expect(customVis?.threshold).toBe(6000);
    expect(stdVis?.status).toBe("GO");
  });
});
