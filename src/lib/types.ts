export type Listing = {
  id: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  expiryDays: number;
  condition: string;
  estimatedValue: number;
  notes: string;
};

export type Buyer = {
  id: string;
  name: string;
  industry: string;
  location: string;
  needs: string[];
  minQuantity: number;
  maxDistanceKm: number;
  priorityTier: "High" | "Medium" | "Low";
};

export type BuyerMatch = {
  buyerId: string;
  buyerName: string;
  score: number;
  reason: string;
  routeType: string;
  expectedRecovery: string;
  urgency: "High" | "Medium" | "Low";
};

export type MatchResponse = {
  provider: string;
  listingTitle: string;
  summary: string;
  matches: BuyerMatch[];
};

export type SummaryMetric = {
  label: string;
  value: string;
  subtext: string;
};

export type NewListingForm = {
  title: string;
  category: string;
  quantity: number;
  unit: string;
  location: string;
  expiryDays: number;
  condition: string;
  estimatedValue: number;
  notes: string;
};
