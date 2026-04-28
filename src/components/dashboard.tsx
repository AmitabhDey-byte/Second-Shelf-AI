"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import { saveListing, subscribeToListings } from "@/lib/firestore-listings";
import { buildFallbackRecommendation } from "@/lib/matcher";
import { buyers, initialListings, summaryMetrics } from "@/lib/mock-data";
import type { Listing, MatchResponse, NewListingForm } from "@/lib/types";
import type { VisionExtraction } from "@/lib/vision";

const blankForm: NewListingForm = {
  title: "",
  category: "Food",
  quantity: 0,
  unit: "cases",
  location: "",
  expiryDays: 30,
  condition: "Sealed",
  estimatedValue: 0,
  notes: "",
};

function extractQuantity(rawText: string) {
  const match = rawText.match(/quantity\s*[:\-]?\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function extractLocation(rawText: string) {
  const hubMatch = rawText.match(/(?:distribution hub|location|city)\s*[:\-]?\s*([A-Za-z ]+)/i);
  return hubMatch?.[1]?.trim() ?? null;
}

function inferCategory(title: string, rawText: string) {
  const combined = `${title} ${rawText}`.toLowerCase();
  if (combined.includes("pharma") || combined.includes("syrup") || combined.includes("tablet")) {
    return "Pharma";
  }
  if (combined.includes("carton") || combined.includes("packaging")) {
    return "Packaging";
  }
  if (combined.includes("gift") || combined.includes("festival") || combined.includes("retail")) {
    return "Retail";
  }
  if (combined.includes("electronic") || combined.includes("adapter")) {
    return "Electronics";
  }
  return "Food";
}

function cleanNotes(rawText: string) {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter(
      (line) =>
        !/^quantity\s*[:\-]?\s*/i.test(line) &&
        !/^distribution hub\s*[:\-]?\s*/i.test(line) &&
        !/^location\s*[:\-]?\s*/i.test(line) &&
        !/^use before\s*[:\-]?\s*/i.test(line) &&
        !/^packed on\s*[:\-]?\s*/i.test(line),
    )
    .slice(0, 4)
    .join(". ");
}

function createListing(form: NewListingForm): Listing {
  return {
    id: `listing-${Date.now()}`,
    title: form.title,
    category: form.category,
    quantity: form.quantity,
    unit: form.unit,
    location: form.location,
    expiryDays: form.expiryDays,
    condition: form.condition,
    estimatedValue: form.estimatedValue,
    notes: form.notes,
  };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function urgencyClass(level: string) {
  if (level === "High") return "urgencyBadge urgencyHigh";
  if (level === "Medium") return "urgencyBadge urgencyMedium";
  return "urgencyBadge urgencyLow";
}

export function Dashboard() {
  const [listings, setListings] = useState(initialListings);
  const [selectedListingId, setSelectedListingId] = useState(initialListings[0]?.id ?? "");
  const [recommendation, setRecommendation] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [visionLoading, setVisionLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [matchStatus, setMatchStatus] = useState(
    "Choose a listing and generate AI buyer matches.",
  );
  const [firestoreStatus, setFirestoreStatus] = useState("Connecting to Firestore...");
  const [visionStatus, setVisionStatus] = useState(
    "Upload a package image to let Gemini prefill listing data.",
  );
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [form, setForm] = useState<NewListingForm>(blankForm);

  useEffect(() => {
    const unsubscribe = subscribeToListings(
      (remoteListings) => {
        if (remoteListings.length > 0) {
          setListings(remoteListings);
          setSelectedListingId((current) =>
            remoteListings.some((listing) => listing.id === current)
              ? current
              : remoteListings[0].id,
          );
          setFirestoreStatus("Live Firestore sync active");
          return;
        }

        setListings(initialListings);
        setSelectedListingId((current) => current || initialListings[0]?.id || "");
        setFirestoreStatus("Firestore connected, using starter listings until first save");
      },
      () => {
        setListings(initialListings);
        setSelectedListingId((current) => current || initialListings[0]?.id || "");
        setFirestoreStatus("Firestore unavailable, using local starter listings");
      },
    );

    return () => unsubscribe();
  }, []);

  const selectedListing =
    listings.find((listing) => listing.id === selectedListingId) ?? listings[0] ?? null;

  async function analyzeListing(listing: Listing) {
    setLoading(true);
    setMatchStatus(`Analyzing ${listing.title} for the best buyer fit...`);

    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          listing,
          buyers,
        }),
      });

      if (!response.ok) {
        throw new Error(`Recommendation request failed with ${response.status}`);
      }

      const result = (await response.json()) as MatchResponse;
      if (!result || !Array.isArray(result.matches)) {
        throw new Error("Recommendation response shape was invalid");
      }

      setRecommendation(result);
      setMatchStatus(
        `Found ${result.matches.length} buyer match${result.matches.length === 1 ? "" : "es"} for ${listing.title}.`,
      );
    } catch {
      const fallback = buildFallbackRecommendation(listing, buyers);
      setRecommendation(fallback);
      setMatchStatus(
        `Using the built-in recovery scorer for ${listing.title}. ${fallback.matches.length} buyer matches are ready.`,
      );
    } finally {
      setLoading(false);
    }
  }

  async function addListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const listing = createListing(form);
    setSaving(true);

    try {
      await saveListing({
        title: listing.title,
        category: listing.category,
        quantity: listing.quantity,
        unit: listing.unit,
        location: listing.location,
        expiryDays: listing.expiryDays,
        condition: listing.condition,
        estimatedValue: listing.estimatedValue,
        notes: listing.notes,
      });
      setFirestoreStatus("Listing saved to Firestore");
    } catch {
      const updated = [listing, ...listings];
      setListings(updated);
      setSelectedListingId(listing.id);
      setFirestoreStatus("Saved locally because Firestore write failed");
    } finally {
      setSaving(false);
      setForm(blankForm);
      setSelectedImage(null);
      setRecommendation(null);
      setVisionStatus("Upload a package image to let Gemini prefill listing data.");
    }
  }

  function onImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : null;
      setSelectedImage(result);
      setVisionStatus(`Image loaded: ${file.name}. Ready for Gemini analysis.`);
    };
    reader.readAsDataURL(file);
  }

  async function analyzeImage() {
    if (!selectedImage) {
      setVisionStatus("Choose an image first.");
      return;
    }

    setVisionLoading(true);
    setVisionStatus("Analyzing label text with Gemini...");

    try {
      const response = await fetch("/api/vision", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: selectedImage,
        }),
      });

      const result = (await response.json()) as VisionExtraction | { error: string };

      if (!response.ok || "error" in result) {
        setVisionStatus(
          `Gemini image analysis failed: ${"error" in result ? result.error : "Unknown error"}`,
        );
        return;
      }

      setForm((current) => {
        const rawText = result.rawText || "";
        const extractedQuantity = extractQuantity(rawText);
        const extractedLocation = extractLocation(rawText);
        const inferredCategory = inferCategory(result.title, rawText);
        const refinedNotes = cleanNotes(rawText) || result.notes;

        return {
          ...current,
          title: current.title || result.title,
          category: current.category === "Food" ? inferredCategory : current.category,
          quantity: current.quantity || extractedQuantity || current.quantity,
          location: current.location || extractedLocation || current.location,
          condition: current.condition === "Sealed" ? result.condition : current.condition,
          expiryDays: result.expiryDays ?? current.expiryDays,
          notes: current.notes || refinedNotes,
        };
      });
      setVisionStatus("Gemini extracted details and added them to the form.");
    } catch {
      setVisionStatus("Gemini image analysis failed. You can still enter details manually.");
    } finally {
      setVisionLoading(false);
    }
  }

  return (
    <main className="shell">
      <SiteHeader current="dashboard" />

      <header className="header">
        <section className="brandBlock">
          <span className="brandPill">Google Solution Challenge MVP</span>
          <h1 className="brandTitle">Second Shelf AI</h1>
          <p className="brandCopy">
            Turn surplus inventory into a second chance revenue stream with AI-assisted
            buyer discovery, expiry-aware prioritization, and a cleaner circular supply
            chain workflow.
          </p>
        </section>
        <aside className="headerAside">
          <div className="heroCard">
            <div className="heroHeadline">
              <div>
                <h2>Recovery control tower</h2>
                <p>
                  A working MVP for listing deadstock, surfacing likely buyers, and
                  tracking waste prevented in one place.
                </p>
              </div>
              <span className="statusPill">Live demo mode</span>
            </div>
            <div className="signalRow">
              <span className="metricTag">Gemini-ready matching</span>
              <span className="metricTag">Gemini image extraction</span>
              <span className="metricTag">Geo-aware buyer discovery</span>
            </div>
          </div>
        </aside>
      </header>

      <section className="heroGrid">
        <article className="heroCard">
          <div className="heroHeadline">
            <div>
              <h2>Why it matters</h2>
              <p>
                Businesses sit on surplus stock while nearby buyers scramble for affordable
                supply. This MVP closes that gap before products expire or margins vanish.
              </p>
            </div>
            <span className="tag">SDG-aligned circular commerce</span>
          </div>
          <div className="statRow">
            {summaryMetrics.map((metric) => (
              <div className="metricCard" key={metric.label}>
                <span className="metricLabel">{metric.label}</span>
                <strong className="metricValue">{metric.value}</strong>
                <span className="metricSubtext">{metric.subtext}</span>
              </div>
            ))}
          </div>
          <div className="actionsRow">
            <button
              className="primaryButton"
              onClick={() => selectedListing && analyzeListing(selectedListing)}
              type="button"
            >
              {loading ? "Analyzing listing..." : "Generate best buyer matches"}
            </button>
            <button
              className="secondaryButton"
              onClick={() => setRecommendation(null)}
              type="button"
            >
              Reset recommendation
            </button>
          </div>
          <p className="footerNote">{matchStatus}</p>
        </article>

        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">At-a-glance impact</span>
            <h2 className="sectionTitle">Marketplace snapshot</h2>
            <p className="sectionCopy">
              This demo starts with curated deadstock inventory and buyer demand so the
              recommendation engine has meaningful tradeoffs to evaluate.
            </p>
          </div>
            <div className="insightBand">
            <div className="insightCard">
              <span className="metricLabel">Active listings</span>
              <strong>{listings.length}</strong>
              <span className="metaText">Surplus items ready to re-enter circulation</span>
            </div>
            <div className="insightCard">
              <span className="metricLabel">Verified buyers</span>
              <strong>{buyers.length}</strong>
              <span className="metaText">Demand-side businesses waiting for stock</span>
            </div>
            <div className="insightCard">
              <span className="metricLabel">MVP mode</span>
              <strong>Gemini-first</strong>
              <span className="metaText">Multimodal extraction plus local scoring fallback</span>
            </div>
            </div>
          <p className="footerNote">
            Add `GEMINI_API_KEY` in your environment to switch recommendation generation
            from the built-in scorer to Gemini-assisted reasoning.
          </p>
          <p className="footerNote">{firestoreStatus}</p>
        </article>
      </section>

      <section className="workspaceGrid">
        <article className="panel">
          <div className="sectionHeader">
            <div className="sectionHeaderGroup">
              <span className="brandPill">Supply-side feed</span>
              <h2 className="sectionTitle">Available deadstock</h2>
              <p className="sectionCopy">
                Choose a listing and generate recommended buyers based on product fit,
                location relevance, urgency, and recovery potential.
              </p>
            </div>
            <button
              className="ghostButton"
              onClick={() => selectedListing && analyzeListing(selectedListing)}
              type="button"
            >
              Analyze selected
            </button>
          </div>

          <div className="listingStack">
            {listings.map((listing) => {
              const isSelected = listing.id === selectedListingId;

              return (
                <button
                  className="listingCard"
                  key={listing.id}
                  onClick={() => setSelectedListingId(listing.id)}
                  style={{
                    outline: isSelected ? "2px solid rgba(14, 122, 100, 0.35)" : "none",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                  type="button"
                >
                  <div className="listingTop">
                    <div>
                      <h3>{listing.title}</h3>
                      <p className="metaText">
                        {listing.category} inventory in {listing.location}
                      </p>
                    </div>
                    <span className={urgencyClass(listing.expiryDays <= 7 ? "High" : listing.expiryDays <= 21 ? "Medium" : "Low")}>
                      {listing.expiryDays <= 7
                        ? "High urgency"
                        : listing.expiryDays <= 21
                          ? "Medium urgency"
                          : "Low urgency"}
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
                      <div className="metaValue">{formatCurrency(listing.estimatedValue)}</div>
                    </div>
                    <div className="metaItem">
                      <div className="metaLabel">Shelf window</div>
                      <div className="metaValue">{listing.expiryDays} days left</div>
                    </div>
                    <div className="metaItem">
                      <div className="metaLabel">Condition</div>
                      <div className="metaValue">{listing.condition}</div>
                    </div>
                  </div>

                  <div className="tagRow">
                    <span className="tag">Quick recovery candidate</span>
                    <span className="tag">{listing.location}</span>
                    <span className="tag">{listing.category}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </article>

        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Seller onboarding</span>
            <h2 className="sectionTitle">Add a fresh surplus listing</h2>
            <p className="sectionCopy">
              This form uses Gemini image understanding to pull label details, notes, and
              expiry hints directly from packaging photos.
            </p>
          </div>

          <form className="formGrid" onSubmit={addListing}>
            <div className="fullField">
              <label htmlFor="photo">Product image</label>
              <input accept="image/*" id="photo" onChange={onImageChange} type="file" />
            </div>

            {selectedImage ? (
              <div className="fullField">
                <Image
                  alt="Selected inventory preview"
                  height={220}
                  src={selectedImage}
                  style={{
                    width: "100%",
                    maxHeight: 220,
                    objectFit: "cover",
                    borderRadius: 16,
                    border: "1px solid rgba(92, 67, 39, 0.14)",
                  }}
                  unoptimized
                  width={640}
                />
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="title">Product title</label>
              <input
                id="title"
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Example: Chilled yogurt cups"
                value={form.title}
              />
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                value={form.category}
              >
                <option>Food</option>
                <option>Pharma</option>
                <option>Retail</option>
                <option>Packaging</option>
                <option>Electronics</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="quantity">Quantity</label>
              <input
                id="quantity"
                min={0}
                onChange={(event) =>
                  setForm({ ...form, quantity: Number(event.target.value) || 0 })
                }
                type="number"
                value={form.quantity}
              />
            </div>

            <div className="field">
              <label htmlFor="unit">Unit</label>
              <input
                id="unit"
                onChange={(event) => setForm({ ...form, unit: event.target.value })}
                placeholder="cases, pallets, boxes"
                value={form.unit}
              />
            </div>

            <div className="field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                onChange={(event) => setForm({ ...form, location: event.target.value })}
                placeholder="Mumbai"
                value={form.location}
              />
            </div>

            <div className="field">
              <label htmlFor="expiry">Days until expiry</label>
              <input
                id="expiry"
                min={1}
                onChange={(event) =>
                  setForm({ ...form, expiryDays: Number(event.target.value) || 1 })
                }
                type="number"
                value={form.expiryDays}
              />
            </div>

            <div className="field">
              <label htmlFor="condition">Condition</label>
              <input
                id="condition"
                onChange={(event) => setForm({ ...form, condition: event.target.value })}
                placeholder="Sealed, open-box, cold chain maintained"
                value={form.condition}
              />
            </div>

            <div className="field">
              <label htmlFor="value">Estimated value (INR)</label>
              <input
                id="value"
                min={0}
                onChange={(event) =>
                  setForm({ ...form, estimatedValue: Number(event.target.value) || 0 })
                }
                type="number"
                value={form.estimatedValue}
              />
            </div>

            <div className="fullField">
              <label htmlFor="notes">Listing notes</label>
              <textarea
                id="notes"
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Shelf-life notes, packaging details, handling constraints, preferred pickup window"
                value={form.notes}
              />
            </div>

            <div className="actionsRow">
              <button className="ghostButton" onClick={analyzeImage} type="button">
                {visionLoading ? "Reading image..." : "Analyze image with Gemini"}
              </button>
              <button
                className="primaryButton"
                disabled={!form.title || !form.location || saving}
                type="submit"
              >
                {saving ? "Saving..." : "Save listing"}
              </button>
              <button
                className="secondaryButton"
                onClick={() => setForm(blankForm)}
                type="button"
              >
                Clear form
              </button>
            </div>
            <p className="footerNote">{visionStatus}</p>
          </form>
        </article>
      </section>

      <section className="workspaceGrid" style={{ marginTop: 20 }}>
        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Demand-side intelligence</span>
            <h2 className="sectionTitle">Recommended buyers</h2>
            <p className="sectionCopy">
              Recommendation output explains why a buyer is a fit, how much value could be
              recovered, and whether to push a fast handoff.
            </p>
          </div>

          {recommendation ? (
            <div className="matchStack">
              <div className="buyerCard">
                <div className="buyerTop">
                  <div>
                    <h4>Matching engine status</h4>
                    <p className="metaText">
                      Provider: {recommendation.provider} | Listing:{" "}
                      {recommendation.listingTitle}
                    </p>
                  </div>
                  <span className="tag">{recommendation.summary}</span>
                </div>
              </div>

              {recommendation.matches.map((match) => (
                <div className="buyerCard" key={match.buyerId}>
                  <div className="matchTop">
                    <div>
                      <h4>{match.buyerName}</h4>
                      <p className="metaText">{match.reason}</p>
                    </div>
                    <span className="scoreBadge">{match.score}/100 fit score</span>
                  </div>
                  <div className="metaRow">
                    <div className="metaItem">
                      <div className="metaLabel">Expected recovery</div>
                      <div className="metaValue">{match.expectedRecovery}</div>
                    </div>
                    <div className="metaItem">
                      <div className="metaLabel">Suggested move</div>
                      <div className="metaValue">{match.routeType}</div>
                    </div>
                  </div>
                  <div className="tagRow">
                    <span className={urgencyClass(match.urgency)}>
                      {match.urgency} urgency
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="emptyState">
              Pick any listing from the left and run the recommendation engine. The MVP
              will produce buyer matches even without external AI keys, then upgrade to
              Gemini reasoning as soon as `GEMINI_API_KEY` is configured.
            </div>
          )}
        </article>

        <article className="panel">
          <div className="sectionHeaderGroup">
            <span className="brandPill">Buyer network</span>
            <h2 className="sectionTitle">Verified demand partners</h2>
            <p className="sectionCopy">
              A starter buyer pool for the MVP, spanning grocery, discount retail, pharma,
              and food-service demand.
            </p>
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
                  <span className="tag">{buyer.priorityTier} tier</span>
                </div>
                <div className="tagRow">
                  {buyer.needs.map((need) => (
                    <span className="tag" key={need}>
                      {need}
                    </span>
                  ))}
                </div>
                <p className="metaText">
                  Max preferred distance: {buyer.maxDistanceKm} km | Typical intake:{" "}
                  {buyer.minQuantity}+ units
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </main>
  );
}
