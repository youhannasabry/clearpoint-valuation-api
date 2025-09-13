import { Dayjs } from "dayjs";
import { Condition, NormalizedComp, Subject } from "../types";
import { clamp, roundToNearest, stddev } from "./utils";

const CONDITION_MULTIPLIER: Record<Condition, number> = {
  fixer: 0.88,
  dated: 0.94,
  standard: 1.0,
  updated: 1.02,
  highend: 1.06,
  luxury: 1.1,
};

function weightForComp(subject: Subject, c: NormalizedComp) {
  const dist = clamp(1 - Math.pow(c.distanceMiles / 0.5, 2), 0, 1);
  const sizeRatio = c.sqft && subject.sqft ? c.sqft / subject.sqft : 1;
  const size = 1 / (1 + Math.abs(Math.log(sizeRatio)) * 3);
  const status = /pending|under contract/i.test(c.status) ? 1.0 : 0.9; //prioritize "in flight" comps slightly
  return Math.sqrt(dist * size * status);
}

export function computeFromComps(
  subject: Subject,
  comps: NormalizedComp[],
  condition: Condition,
  valuationDate: Dayjs
) {
  const enriched = comps.map((c) => ({
    ...c,
    weight: weightForComp(subject, c),
  }));
  const sorted = enriched.sort((a, b) => b.weight - a.weight).slice(0, 6);
  const sum = sorted.reduce((acc, c) => acc + c.weight, 0) || 1;
  const normalized = sorted.map((c) => ({ ...c, weight: c.weight / sum }));
  const basePpsf = normalized.reduce((acc, c) => acc + c.ppsf * c.weight, 0);
  const condMult = CONDITION_MULTIPLIER[condition];
  const indicated = basePpsf * (subject.sqft || 0) * condMult;
  const ppsfValues = normalized.map((c) => c.ppsf).filter(Boolean);
  const dispersion = stddev(ppsfValues);
  const n = normalized.length;
  const conf = clamp((n / 6) * (1 - clamp(dispersion / 30, 0, 1)), 0.4, 0.9);
  const pctBand = clamp(0.025 + dispersion / 1000, 0.025, 0.05);
  const estimate = roundToNearest(indicated, 100);
  const rangeLow = roundToNearest(indicated * (1 - pctBand), 100);
  const rangeHigh = roundToNearest(indicated * (1 + pctBand), 100);
  const listPriceSuggestion = roundToNearest(estimate - 2100, 100);
  return {
    estimate,
    rangeLow,
    rangeHigh,
    confidence: Number(conf.toFixed(2)),
    listPriceSuggestion,
    compsUsed: normalized,
  };
}
