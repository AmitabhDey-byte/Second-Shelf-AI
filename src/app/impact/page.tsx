import { SiteHeader } from "@/components/site-header";
import { summaryMetrics } from "@/lib/mock-data";

const outcomes = [
  {
    title: "Financial recovery",
    copy:
      "Rescue value from inventory that would otherwise be written off, discounted blindly, or disposed of at a loss.",
  },
  {
    title: "Waste reduction",
    copy:
      "Divert near-expiry goods, packaging, and usable overstock away from landfill or incineration workflows.",
  },
  {
    title: "Faster operations",
    copy:
      "Cut the time teams spend manually calling brokers, scanning warehouses, and negotiating last-minute liquidation.",
  },
];

export default function ImpactPage() {
  return (
    <main className="shell">
      <SiteHeader current="impact" />

      <section className="pageIntro">
        <div className="sectionHeaderGroup">
          <span className="brandPill">Impact lens</span>
          <h1 className="pageTitle">Why Second Shelf AI matters beyond resale</h1>
          <p className="sectionCopy">
            The platform is built to align business incentives with sustainability by
            making value recovery faster than waste disposal.
          </p>
        </div>
      </section>

      <section className="featureGrid">
        {summaryMetrics.map((metric) => (
          <article className="featureCard" key={metric.label}>
            <span className="featureIndex">Live metric</span>
            <h3>{metric.value}</h3>
            <p>{metric.label}</p>
            <p className="metaText">{metric.subtext}</p>
          </article>
        ))}
      </section>

      <section className="bandSection splitBand">
        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Business value</span>
            <h2 className="sectionTitle">A better incentive loop for supply teams</h2>
          </div>
          <div className="timelineStack">
            {outcomes.map((outcome, index) => (
              <div className="timelineStep" key={outcome.title}>
                <span className="timelineIndex">{index + 1}</span>
                <div>
                  <strong>{outcome.title}</strong>
                  <p className="metaText">{outcome.copy}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Solution Challenge fit</span>
            <h2 className="sectionTitle">A practical circular-economy story</h2>
            <p className="sectionCopy">
              Second Shelf AI supports more sustainable consumption patterns by extending
              the usable life of goods already in the supply chain.
            </p>
          </div>
          <div className="insightBand">
            <div className="insightCard">
              <span className="metricLabel">Primary SDG fit</span>
              <strong>SDG 12</strong>
              <span className="metaText">Responsible consumption and production</span>
            </div>
            <div className="insightCard">
              <span className="metricLabel">Operational value</span>
              <strong>Less write-off</strong>
              <span className="metaText">Stronger gross margins for sellers</span>
            </div>
            <div className="insightCard">
              <span className="metricLabel">User value</span>
              <strong>Lower cost supply</strong>
              <span className="metaText">Affordable sourcing for buyers in need</span>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
