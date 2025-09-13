import { NormalizedComp, Subject } from "../../types";

const BASE = "https://api.rentcast.io/v1";

function getApiKey(): string {
  const key = process.env.RENTCAST_API_KEY || "";
  console.log("Getting API key:", key ? `SET (${key.length} chars)` : "NOT SET");
  return key;
}

// --- Types for a subset of the RentCast response ---
interface RentCastComparable {
  formattedAddress: string;
  status: string; // Active | Inactive | Pending | ...
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  squareFootage: number;
  distance: number; // miles
  removedDate?: string; // ISO
  lastSeenDate?: string; // ISO
}

interface RentCastValueResponse {
  price: number;
  priceRangeLow: number;
  priceRangeHigh: number;
  subjectProperty: {
    formattedAddress: string;
    bedrooms?: number;
    bathrooms?: number;
    squareFootage?: number;
    yearBuilt?: number;
  };
  comparables: RentCastComparable[];
}

export async function fetchValueAndComps(
  address: string,
  maxRadiusMiles: number,
  maxDays: number,
  compCount = 20
): Promise<{
  subject: Subject;
  avm: { price: number; low: number; high: number };
  comps: NormalizedComp[];
}> {
  const qs = new URLSearchParams({
    address,
    maxRadius: String(maxRadiusMiles),
    daysOld: String(maxDays),
    compCount: String(compCount),
    lookupSubjectAttributes: "true",
  });
  const apiKey = getApiKey();
  const res = await fetch(`${BASE}/avm/value?${qs.toString()}`, {
    headers: {
      Accept: "application/json",
      "X-Api-Key": apiKey,
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`RentCast error ${res.status}: ${body}`);
  }
  const data = (await res.json()) as RentCastValueResponse;
  const subject: Subject = {
    address: data.subjectProperty.formattedAddress || address,
    beds: data.subjectProperty.bedrooms ?? 0,
    baths: data.subjectProperty.bathrooms ?? 0,
    sqft: data.subjectProperty.squareFootage ?? 0,
    yearBuilt: data.subjectProperty.yearBuilt,
  };
  // Filter comps: exclude actives; honor ≤ daysOld and ≤ radius already applied by API
  const ALLOWED = new Set([
    "inactive",
    "pending",
    "contingent",
    "under contract",
    "sold",
    "closed",
  ]);
  const comps: NormalizedComp[] = (data.comparables || [])
    .filter((c) => !c.status || ALLOWED.has(String(c.status).toLowerCase()))
    .map(
      (c): NormalizedComp => ({
        address: c.formattedAddress,
        status: c.status,
        closeOrRemovedDate: c.removedDate || c.lastSeenDate,
        price: c.price,
        beds: c.bedrooms,
        baths: c.bathrooms,
        sqft: c.squareFootage,
        distanceMiles: Number(c.distance || 0),
        ppsf: c.squareFootage ? c.price / c.squareFootage : 0,
        weight: 0,
        source: "rentcast",
      })
    );
  return {
    subject,
    avm: {
      price: data.price,
      low: data.priceRangeLow,
      high: data.priceRangeHigh,
    },
    comps,
  };
}
