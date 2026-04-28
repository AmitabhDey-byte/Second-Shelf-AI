import Link from "next/link";
import { buyers, initialListings, summaryMetrics } from "@/lib/mock-data";
import { SiteHeader } from "@/components/site-header";

const benefits = [
  {
    title: "Recover stranded inventory",
    copy:
      "Convert near-expiry, seasonal, or overproduced stock into sellable opportunities before it becomes a write-off.",
  },
  {
    title: "Match with the right buyer fast",
    copy:
      "Use AI-assisted buyer discovery to rank the businesses most likely to absorb surplus inventory at the right speed.",
  },
  {
    title: "Cut waste and prove impact",
    copy:
      "Track recovered value, material saved, and inventory diverted from disposal in one operating layer.",
  },
];

const flow = [
  "Seller uploads surplus stock and optional package images.",
  "Vision extracts label details while Gemini reasons about the best buyer fit.",
  "The platform recommends quick-turn buyers, recovery value, and suggested handoff routes.",
  "Teams confirm the transfer and track waste prevented in real time.",
];

export default function Home() {
  return (
    <main className="shell">
      <SiteHeader current="home" />

      <section className="landingHero">
        <div className="landingCopy revealUp">
          <span className="brandPill">Circular commerce for modern supply chains</span>
          <h1 className="landingTitle">
            Give excess inventory a second shelf before it becomes waste.
          </h1>
          <p className="landingText">
            Second Shelf AI helps businesses rescue deadstock with image-assisted
            listing, buyer discovery, and recovery recommendations built for speed.
          </p>
          <div className="actionsRow">
            <Link className="primaryButton" href="/dashboard">
              Open live MVP
            </Link>
            <Link className="secondaryButton" href="/marketplace">
              See marketplace pages
            </Link>
          </div>
          <div className="signalRow">
            <span className="metricTag">Gemini-powered matching</span>
            <span className="metricTag">Vision-assisted intake</span>
            <span className="metricTag">Firestore-backed listings</span>
          </div>
        </div>

        <div className="landingVisual revealUpDelay">
          <div className="floatingPanel">
            <div className="floatingPanelHeader">
              <span className="brandPill">Live value recovery</span>
              <strong>Surplus inventory exchange</strong>
            </div>
            <div className="visualStats">
              {summaryMetrics.map((metric) => (
                <div className="miniMetric" key={metric.label}>
                  <span>{metric.label}</span>
                  <strong>{metric.value}</strong>
                </div>
              ))}
            </div>
            <div className="miniStream">
              {initialListings.slice(0, 3).map((listing) => (
                <div className="miniListing" key={listing.id}>
                  <div>
                    <strong>{listing.title}</strong>
                    <p>
                      {listing.quantity} {listing.unit} in {listing.location}
                    </p>
                  </div>
                  <span className={listing.expiryDays <= 7 ? "urgencyBadge urgencyHigh" : "urgencyBadge urgencyMedium"}>
                    {listing.expiryDays} days
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bandSection">
        <div className="sectionHeaderGroup">
          <span className="brandPill">Why it wins</span>
          <h2 className="sectionTitle">Built for a problem that is expensive and ignored</h2>
          <p className="sectionCopy">
            Most tools track inventory. Very few help businesses rescue slow-moving stock
            before it turns into waste, margin loss, or disposal cost.
          </p>
        </div>
        <div className="featureGrid">
          {benefits.map((benefit, index) => (
            <article className="featureCard revealCard" key={benefit.title} style={{ animationDelay: `${index * 90}ms` }}>
              <span className="featureIndex">0{index + 1}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bandSection splitBand">
        <article className="panel revealUp">
          <div className="sectionHeaderGroup">
            <span className="brandPill">How it works</span>
            <h2 className="sectionTitle">A deadstock workflow your team can actually use</h2>
          </div>
          <div className="timelineStack">
            {flow.map((step, index) => (
              <div className="timelineStep" key={step}>
                <span className="timelineIndex">{index + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="panel revealUpDelay">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Demand network</span>
            <h2 className="sectionTitle">Verified buyers already in the loop</h2>
            <p className="sectionCopy">
              Start with targeted buyers in grocery, discount retail, healthcare, and
              packaging reuse, then grow the network as the platform scales.
            </p>
          </div>
          <div className="listingStack">
            {buyers.slice(0, 3).map((buyer) => (
              <div className="buyerCard" key={buyer.id}>
                <div className="buyerTop">
                  <div>
                    <h4>{buyer.name}</h4>
                    <p className="metaText">
                      {buyer.industry} in {buyer.location}
                    </p>
                  </div>
                  <span className="tag">{buyer.priorityTier} tier</span>
                </div>
                <div className="tagRow">
                  {buyer.needs.slice(0, 3).map((need) => (
                    <span className="tag" key={need}>
                      {need}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
