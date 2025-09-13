import { Router } from "express";
import { z } from "zod";
import dayjs from "dayjs";
import { fetchValueAndComps } from "../lib/providers/rentcast";
import { computeFromComps } from "../lib/valuation";
import { Condition } from "../types";

const router = Router();
const BodySchema = z.object({
  address: z.string().min(5),
  condition: z
    .enum(["fixer", "dated", "standard", "updated", "high-end", "luxury"])
    .default("standard"),
  photos: z.array(z.string().url()).optional(),
  valuationDate: z.string().datetime().optional(),
});

router.post("/value", async (req, res) => {
  const parsed = BodySchema.safeParse(req.body);
  if (!parsed.success)
    return res.status(400).json({ error: parsed.error.flatten() });
  const { address, condition } = parsed.data;
  const valuationDate = parsed.data.valuationDate
    ? dayjs(parsed.data.valuationDate)
    : dayjs();
  try {
    const { subject, avm, comps } = await fetchValueAndComps(
      address,
      0.5,
      180,
      24
    );
    if (!comps.length)
      return res.status(422).json({
        error:
          "No comps after filtering (≤0.5 mi, ≤180 days, actives excluded).",
      });

    const valuation = computeFromComps(
      subject,
      comps,
      condition as Condition,
      valuationDate
    );
    return res.json({
      subject: {
        address: subject.address,
        beds: subject.beds,
        baths: subject.baths,
        sqft: subject.sqft,
        yearBuilt: subject.yearBuilt,
        condition,
      },
      valuation: {
        estimate: valuation.estimate,
        rangeLow: valuation.rangeLow,
        rangeHigh: valuation.rangeHigh,
        confidence: valuation.confidence,
        listPriceSuggestion: valuation.listPriceSuggestion,
      },
      compsUsed: valuation.compsUsed.map((c) => ({
        address: c.address,
        status: c.status,
        closeOrRemovedDate: c.closeOrRemovedDate,
        price: c.price,
        sqft: c.sqft,
        bedBath: c.beds && c.baths ? `${c.beds}/${c.baths}` : undefined,
        distanceMiles: Number(c.distanceMiles.toFixed(2)),
        ppsf: Number(c.ppsf.toFixed(2)),
        weight: Number(c.weight.toFixed(2)),
        source: c.source,
      })),
      analysis: {
        method: "Weighted $/sf (distance • size) with condition adjustment",
        assumptions: [
          "Data source: RentCast AVM/comps",
          "≤ 0.5 mi, ≤ 180 days, closed & pending allowed; actives excluded",
          "Condition multipliers: fixer -12%, dated -6%, standard 0%, updated +2%, high-end +6%, luxury +10%",
          "Rounded to nearest $100",
        ],
        notes: [
          "Subject attributes pulled from public records via provider; condition comes from request payload",
          "Comps filtered by status and normalized for size & distance",
        ],
        narrative: `Comps within 0.5 mi and 180 days were weighted by distance,
size similarity and status. The resulting blended $/sf was adjusted for
condition to reach a quick-sale estimate with confidence derived from comp
dispersion and count.`,
      },
    });
  } catch (err: any) {
    console.error(err);
    return res.status(502).json({
      error: "Upstream data provider error",
      details: String(err?.message || err),
    });
  }
});

router.get("/comps", async (req, res) => {
  const address = String(req.query.address || "");
  const maxDistanceMiles = Number(req.query.maxDistanceMiles ?? 0.5);
  const maxDays = Number(req.query.maxDays ?? 180);
  if (!address) return res.status(400).json({ error: "address is required" });
  try {
    const { subject, avm, comps } = await fetchValueAndComps(
      address,
      maxDistanceMiles,
      maxDays,
      24
    );
    return res.json({ subject, avm, comps });
  } catch (err: any) {
    console.error(err);
    return res.status(502).json({
      error: "Upstream data provider error",
      details: String(err?.message || err),
    });
  }
});

export default router;
