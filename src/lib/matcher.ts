import type { Buyer, BuyerMatch, Listing, MatchResponse } from "@/lib/types";

function normalize(text: string) {
  return text.toLowerCase();
}

function inferUrgency(expiryDays: number): "High" | "Medium" | "Low" {
  if (expiryDays <= 7) return "High";
  if (expiryDays <= 30) return "Medium";
  return "Low";
}

function buildReason(listing: Listing, buyer: Buyer, keywordHit: boolean, locationHit: boolean) {
  const reasons = [];

  if (keywordHit) {
    reasons.push(`${buyer.name} already buys similar ${listing.category.toLowerCase()} stock`);
  }

  if (locationHit) {
    reasons.push(`the buyer operates in ${buyer.location} for faster transfer`);
  }

  if (listing.expiryDays <= 7) {
    reasons.push("the shelf-life window requires a rapid local handoff");
  } else {
    reasons.push("the buyer can absorb this quantity without distress pricing");
  }

  return reasons.join(", ");
}

export function buildFallbackRecommendation(
  listing: Listing,
  buyerPool: Buyer[],
): MatchResponse {
  const keywords = normalize(`${listing.title} ${listing.category} ${listing.notes}`)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  const matches = buyerPool
    .map((buyer) => {
      const buyerTerms = buyer.needs.map(normalize);
      const keywordHit = buyerTerms.some((term) => keywords.includes(term));
      const locationHit = normalize(buyer.location) === normalize(listing.location);
      const quantityFit = listing.quantity >= buyer.minQuantity;
      const urgency = inferUrgency(listing.expiryDays);

      let score = 45;
      if (keywordHit) score += 25;
      if (locationHit) score += 18;
      if (quantityFit) score += 8;
      if (buyer.priorityTier === "High") score += 6;
      if (urgency === "High" && locationHit) score += 6;
      if (urgency === "Low" && buyer.priorityTier === "Low") score -= 4;

      const cappedScore = Math.max(52, Math.min(97, score));
      const recoveryRate =
        urgency === "High" ? 0.64 : urgency === "Medium" ? 0.74 : 0.83;
      const expectedRecovery = `~${Math.round(listing.estimatedValue * recoveryRate).toLocaleString("en-IN")} INR`;

      const routeType =
        urgency === "High"
          ? "Immediate resale / same-day outreach"
          : locationHit
            ? "Direct local pickup"
            : "Brokered transfer";

      const match: BuyerMatch = {
        buyerId: buyer.id,
        buyerName: buyer.name,
        score: cappedScore,
        reason: buildReason(listing, buyer, keywordHit, locationHit),
        routeType,
        expectedRecovery,
        urgency,
      };

      return match;
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    provider: "Local fallback engine",
    listingTitle: listing.title,
    summary: "Top buyer matches ranked by fit, urgency, and recovery value.",
    matches,
  };
}
