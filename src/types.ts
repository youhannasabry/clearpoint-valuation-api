export type Condition =
  | "fixer"
  | "dated"
  | "standard"
  | "updated"
  | "highend"
  | "luxury";

export type Subject = {
  address: string;
  beds: number;
  baths: number;
  sqft: number;
  yearBuilt?: number;
};

export type NormalizedComp = {
  address: string;
  status: string;
  closeOrRemovedDate?: string;
  price: number;
  beds?: number;
  baths?: number;
  sqft: number;
  distanceMiles: number;
  ppsf: number;
  weight: number; // 0..1 after normalization
  source: "rentcast";
};
