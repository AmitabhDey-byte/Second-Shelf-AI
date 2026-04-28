import { SiteHeader } from "@/components/site-header";
import { buyers, initialListings } from "@/lib/mock-data";

function formatValue(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function MarketplacePage() {
  return (
    <main className="shell">
      <SiteHeader current="marketplace" />

      <section className="pageIntro">
        <div className="sectionHeaderGroup">
          <span className="brandPill">Marketplace intelligence</span>
          <h1 className="pageTitle">Live supply and demand signals</h1>
          <p className="sectionCopy">
            A marketplace view that helps teams understand which inventory is at risk,
            which buyers are active, and where the fastest recovery opportunities sit.
          </p>
        </div>
      </section>

      <section className="workspaceGrid">
        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Surplus inventory</span>
            <h2 className="sectionTitle">Ready-to-move listings</h2>
          </div>
          <div className="listingStack">
            {initialListings.map((listing) => (
              <div className="listingCard" key={listing.id}>
                <div className="listingTop">
                  <div>
                    <h3>{listing.title}</h3>
                    <p className="metaText">
                      {listing.category} inventory in {listing.location}
                    </p>
                  </div>
                  <span className={listing.expiryDays <= 7 ? "urgencyBadge urgencyHigh" : listing.expiryDays <= 30 ? "urgencyBadge urgencyMedium" : "urgencyBadge urgencyLow"}>
                    {listing.expiryDays} days left
                  </span>
                </div>
                <div className="metaRow">
                  <div className="metaItem">
                    <div className="metaLabel">Quantity</div>
                    <div className="metaValue">
                      {listing.quantity} {listing.unit}
                    </div>
                  </div>
                  <div className="metaItem">
                    <div className="metaLabel">Estimated value</div>
                    <div className="metaValue">{formatValue(listing.estimatedValue)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Buyer pool</span>
            <h2 className="sectionTitle">High-intent partners</h2>
          </div>
          <div className="listingStack">
            {buyers.map((buyer) => (
              <div className="buyerCard" key={buyer.id}>
                <div className="buyerTop">
                  <div>
                    <h4>{buyer.name}</h4>
                    <p className="metaText">
                      {buyer.industry} in {buyer.location}
                    </p>
                  </div>
                  <span className="tag">{buyer.priorityTier} priority</span>
                </div>
                <div className="tagRow">
                  {buyer.needs.map((need) => (
                    <span className="tag" key={need}>
                      {need}
                    </span>
                  ))}
                </div>
                <p className="metaText">
                  Intake starts at {buyer.minQuantity}+ units and works best within{" "}
                  {buyer.maxDistanceKm} km.
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
