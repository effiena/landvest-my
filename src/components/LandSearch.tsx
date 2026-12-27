"use client";

import { useEffect, useMemo, useState } from "react";
import ImageCarousel from "@/components/ImageCarousel";
import { getSafeWhatsAppLink } from "@/lib/whatsapp";
import { getPropertyUrl } from "@/lib/property-url";

function formatPropertyPrice(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  const cleaned = String(value)
    .replace(/^RM\s*/i, "")
    .replace(/,/g, "")
    .trim();

  const number = Number(cleaned);

  if (!Number.isFinite(number)) {
    return String(value);
  }

  return `RM ${number.toLocaleString("en-MY", {
    maximumFractionDigits: 0,
  })}`;
}


function formatLandArea(land: any) {
  const value = land.areaValue ?? land.acreage ?? 0;
  const unit = land.areaUnit ?? "acre";

  if (unit === "psf") {
    return `${Number(value).toLocaleString()} PSF`;
  }

  if (unit === "hektar") {
    return `${Number(value).toLocaleString()} Hektar`;
  }

  return `${Number(value).toLocaleString()} Acres`;
}


function getNumericPrice(value: unknown): number | null {
  if (value === null || value === undefined) return null;

  const text = String(value).trim().toLowerCase();
  const match = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(million|mil|m|k)?\b/);

  if (!match) return null;

  const amount = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;

  const suffix = match[2];
  if (suffix === "million" || suffix === "mil" || suffix === "m") {
    return amount * 1_000_000;
  }
  if (suffix === "k") return amount * 1_000;

  return amount;
}

function getBedroomCount(land: any): number | null {
  const text = [
    land?.title,
    land?.description,
    land?.propertyType,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Prefer explicit bedroom wording, including common Malaysian wording.
  const explicit = text.match(
    /(?:^|\b)(\d+)\s*(?:bedrooms?|beds?|bilik\s*tidur)\b/i
  );

  if (explicit) return Number(explicit[1]);

  // "3 room" is accepted only for residential listings because "rooms"
  // elsewhere may describe offices, factories, or other property types.
  const category = String(land?.propertyCategory || "").toUpperCase();
  const type = String(land?.propertyType || "").toLowerCase();
  const residential =
    category === "HOUSE" ||
    category === "HIGH_RISE" ||
    /house|condominium|apartment|service residence|flat|townhouse|semi-d|bungalow/i.test(type);

  if (residential) {
    const roomMatch = text.match(/\b(\d+)\s*rooms?\b/i);
    if (roomMatch) return Number(roomMatch[1]);
  }

  return null;
}

export default function LandSearch({ lands }: { lands: any[] }) {
  const [search, setSearch] = useState("");
  const [listingType, setListingType] = useState("SALE");
  const [category, setCategory] = useState("all");
  const [propertyType, setPropertyType] = useState("all");
  const [state, setState] = useState("all");
  const [city, setCity] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [bedrooms, setBedrooms] = useState("all");
  const [selectedLand, setSelectedLand] = useState<any | null>(null);
  const [copiedLandId, setCopiedLandId] = useState<string | null>(null);

  const handleCopyLink = async (land: any) => {
    const propertyUrl = getPropertyUrl(land, window.location.origin);

    try {
      await navigator.clipboard.writeText(propertyUrl);
      setCopiedLandId(String(land.id));
    } catch {
      window.prompt("Copy this property link:", propertyUrl);
    }
  };

  useEffect(() => {
    const propertyId = new URLSearchParams(window.location.search).get("property");
    if (!propertyId) return;

    const matchingLand = lands.find(
      (land) => String(land.id) === propertyId
    );

    if (matchingLand) setSelectedLand(matchingLand);
  }, [lands]);

  useEffect(() => {
    if (!selectedLand) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedLand(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedLand]);

  const PROPERTY_TYPES: Record<string, string[]> = {
    HOUSE: [
      "Terrace House",
      "Semi-D",
      "Bungalow",
      "Cluster House",
      "Townhouse",
    ],
    HIGH_RISE: [
      "Condominium",
      "Apartment",
      "Service Residence",
      "Flat",
    ],
    LAND: [
      "Residential Land",
      "Agricultural Land",
      "Commercial Land",
      "Industrial Land",
    ],
    COMMERCIAL: [
      "Shoplot",
      "Office",
      "Factory",
      "Warehouse",
      "Commercial Building",
    ],
  };

  const MALAYSIA_STATES = [
    "Johor",
    "Kedah",
    "Kelantan",
    "Melaka",
    "Negeri Sembilan",
    "Pahang",
    "Perak",
    "Perlis",
    "Pulau Pinang",
    "Sabah",
    "Sarawak",
    "Selangor",
    "Terengganu",
    "Kuala Lumpur",
    "Labuan",
    "Putrajaya",
  ];

  const states = MALAYSIA_STATES;

  const cities = useMemo(() => {
    const filteredByFilters = lands.filter((land) => {
      const matchesCategory =
        category === "all" ||
        land.propertyCategory === category;

      const matchesPropertyType =
        propertyType === "all" ||
        land.propertyType === propertyType;

      const matchesState =
        state === "all" ||
        land.state?.toLowerCase() === state.toLowerCase();

      return (
        matchesCategory &&
        matchesPropertyType &&
        matchesState
      );
    });

    return Array.from(
      new Set(
        filteredByFilters
          .map((land) => land.city)
          .filter(Boolean)
      )
    ).sort();
  }, [lands, category, propertyType, state]);

  const filteredLands = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = lands.filter((land) => {
      const matchesListingType =
        String(land.listingType || "SALE").toUpperCase() === listingType;
      const searchableText = [
        land.title,
        land.location,
        land.state,
        land.city,
        land.description,
        land.propertyCategory,
        land.propertyType,
        land.acreage,
        land.price,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        query === "" || searchableText.includes(query);

      const matchesCategory =
        category === "all" ||
        land.propertyCategory === category;

      const matchesPropertyType =
        propertyType === "all" ||
        land.propertyType === propertyType;

      const matchesState =
        state === "all" ||
        land.state?.toLowerCase() === state.toLowerCase();

      const matchesCity =
        city === "all" ||
        land.city?.toLowerCase() === city.toLowerCase();

      const bedroomCount = getBedroomCount(land);
      const matchesBedrooms =
        bedrooms === "all" ||
        (bedroomCount !== null &&
          (bedrooms === "5+"
            ? bedroomCount >= 5
            : bedroomCount === Number(bedrooms)));

      return (
        matchesListingType &&
        matchesSearch &&
        matchesCategory &&
        matchesPropertyType &&
        matchesState &&
        matchesCity &&
        matchesBedrooms
      );
    });

    if (sortOrder === "price-asc") {
      return [...filtered].sort((a, b) => {
        const priceA = getNumericPrice(
          listingType === "RENT" ? a.monthlyRent : a.price
        );
        const priceB = getNumericPrice(
          listingType === "RENT" ? b.monthlyRent : b.price
        );

        // Listings with unrecognisable prices appear after priced listings.
        if (priceA === null && priceB === null) return 0;
        if (priceA === null) return 1;
        if (priceB === null) return -1;

        return priceA - priceB;
      });
    }

    // Default: newest listings first, matching the existing homepage order.
    return filtered;
  }, [
    lands,
    listingType,
    search,
    category,
    propertyType,
    state,
    city,
    sortOrder,
    bedrooms,
  ]);

  const handleCategoryChange = (
    value: string
  ) => {
    setCategory(value);
    setPropertyType("all");
    setCity("all");
  };

  const handlePropertyTypeChange = (
    value: string
  ) => {
    setPropertyType(value);
    setCity("all");
  };

  const handleStateChange = (
    value: string
  ) => {
    setState(value);
    setCity("all");
  };

  const clearFilters = () => {
    setListingType("SALE");
    setSearch("");
    setCategory("all");
    setPropertyType("all");
    setState("all");
    setCity("all");
    setSortOrder("newest");
    setBedrooms("all");
  };

  const hasFilters =
    search ||
    category !== "all" ||
    propertyType !== "all" ||
    state !== "all" ||
    city !== "all" ||
    sortOrder !== "newest" ||
    bedrooms !== "all";

  return (
    <>
      <style>{`
        @media (min-width: 760px) {
    .propvest-detail-body {
      grid-template-columns: minmax(0, 1.5fr) minmax(360px, 1fr) !important;
      gap: 28px !important;
      padding: 28px !important;
      align-items: start;
    }
  }

  @media (max-width: 600px) {
          .propvest-card-copy-link {
            padding: 6px 7px !important;
            font-size: 10px !important;
            line-height: 1.2 !important;
            border-radius: 6px !important;
            white-space: nowrap !important;
          }

          .propvest-sales-category-access {
            margin-left: 8px !important;
            margin-right: 8px !important;
            margin-bottom: 10px !important;
            gap: 8px !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
          .propvest-sales-category-access button {
            min-height: 56px !important;
            padding: 7px 6px !important;
            gap: 3px !important;
            font-size: 12px !important;
            border-radius: 9px !important;
          }
          .propvest-sales-filters {
            margin-left: 8px !important;
            margin-right: 8px !important;
            margin-bottom: 10px !important;
            padding: 9px !important;
            gap: 7px !important;
            border-radius: 10px !important;
          }
          .propvest-sales-filters input,
          .propvest-sales-filters select {
            box-sizing: border-box;
            min-height: 40px !important;
            min-width: 0;
            font-size: 16px !important;
          }
          .propvest-sales-filters input {
            padding-top: 8px !important;
            padding-bottom: 8px !important;
          }
          .propvest-sales-filters select {
            padding-left: 8px !important;
            padding-right: 8px !important;
          }
          .propvest-sales-filters > div {
            flex: 1 1 100% !important;
            width: 100% !important;
            min-width: 0 !important;
          }
          .propvest-sales-filters > select {
            flex: 1 1 calc(50% - 4px) !important;
            width: calc(50% - 4px) !important;
            min-width: 0 !important;
            padding-left: 7px !important;
            padding-right: 4px !important;
          }
          .propvest-sales-results {
            margin-left: 8px !important;
            margin-right: 8px !important;
          }
          .propvest-sales-grid {
            padding-left: 8px !important;
            padding-right: 8px !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
          }
          .propvest-sales-grid > article {
            min-width: 0 !important;
          }
          .propvest-sales-grid > article > div:last-child {
            padding: 8px !important;
            min-width: 0 !important;
          }
          .propvest-sales-grid h2 {
            font-size: 14px !important;
            line-height: 1.35 !important;
            margin: 0 0 6px !important;
            display: -webkit-box !important;
            -webkit-box-orient: vertical !important;
            -webkit-line-clamp: 3 !important;
            overflow: hidden !important;
            overflow-wrap: anywhere !important;
          }
          .propvest-sales-grid p {
            font-size: 11px !important;
            line-height: 1.4 !important;
            margin: 4px 0 !important;
            overflow-wrap: anywhere !important;
          }
          .propvest-sales-grid p:nth-of-type(3) {
            font-size: 15px !important;
            font-weight: 700 !important;
            margin: 7px 0 !important;
          }
          .propvest-sales-grid a {
            display: inline-flex !important;
            width: auto !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            padding: 6px 9px !important;
            margin-top: 5px !important;
            font-size: 11px !important;
            line-height: 1.3 !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
      {/* SALE / RENT TOGGLE */}
      <section
        style={{
          margin: "0 40px 15px",
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 10,
        }}
      >
        {[
          { value: "SALE", label: "🏡 FOR SALE" },
          { value: "RENT", label: "🔑 FOR RENT" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setListingType(item.value);
              setSelectedLand(null);
            }}
            aria-pressed={listingType === item.value}
            style={{
              minHeight: 48,
              borderRadius: 10,
              border: listingType === item.value
                ? "2px solid #145A43"
                : "1px solid #E2E8F0",
              background: listingType === item.value
                ? "#145A43"
                : "#FFFFFF",
              color: listingType === item.value
                ? "#FFFFFF"
                : "#173B32",
              fontWeight: 700,
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* SALES CATEGORY QUICK ACCESS */}
      <section className="propvest-sales-category-access" style={styles.categoryQuickAccess}>
        {[
          {
            value: "HOUSE",
            label: "Houses",
            icon: "🏠",
          },
          {
            value: "HIGH_RISE",
            label: "High-Rise",
            icon: "🏢",
          },
          {
            value: "LAND",
            label: "Land",
            icon: "🌳",
          },
          {
            value: "COMMERCIAL",
            label: "Commercial",
            icon: "🏬",
          },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() =>
              handleCategoryChange(
                category === item.value
                  ? "all"
                  : item.value
              )
            }
            aria-pressed={category === item.value}
            style={{
              ...styles.categoryQuickButton,
              ...(category === item.value
                ? styles.categoryQuickButtonActive
                : {}),
            }}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </section>

      {/* SEARCH & FILTER */}
      <section className="propvest-sales-filters" style={styles.filterSection}>
        <div style={styles.searchBox}>
          <span style={styles.searchIcon}>🔎</span>

          <input
            type="text"
            placeholder="Search property, location, state, city..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            style={styles.searchInput}
          />
        </div>

        {/* PROPERTY TYPE */}
        <select
          value={propertyType}
          onChange={(e) =>
            handlePropertyTypeChange(e.target.value)
          }
          style={styles.filterSelect}
          disabled={category === "all"}
        >
          <option value="all">
            🏷️ All Property Types
          </option>

          {(category !== "all"
            ? PROPERTY_TYPES[category] || []
            : []
          ).map((item) => (
            <option
              key={item}
              value={item}
            >
              {item}
            </option>
          ))}
        </select>

        {/* STATE */}
        <select
          value={state}
          onChange={(e) =>
            handleStateChange(e.target.value)
          }
          style={styles.filterSelect}
        >
          <option value="all">
            🇲🇾 All States
          </option>

          {states.map((item) => (
            <option
              key={item}
              value={item}
            >
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort listings"
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
          style={styles.filterSelect}
        >
          <option value="newest">Sort: Newest First</option>
          <option value="price-asc">Price: Low to High</option>
        </select>

        <select
          aria-label="Filter by bedrooms"
          value={bedrooms}
          onChange={(event) => setBedrooms(event.target.value)}
          style={styles.filterSelect}
        >
          <option value="all">Bedrooms: Any</option>
          <option value="1">1 Bedroom</option>
          <option value="2">2 Bedrooms</option>
          <option value="3">3 Bedrooms</option>
          <option value="4">4 Bedrooms</option>
          <option value="5+">5+ Bedrooms</option>
        </select>

        {hasFilters && (
          <button
            onClick={clearFilters}
            style={styles.clearButton}
          >
            Clear
          </button>
        )}
      </section>

      {/* RESULT COUNT */}
      <div className="propvest-sales-results" style={styles.resultCount}>
        Showing{" "}
        <strong>
          {filteredLands.length}
        </strong>{" "}
        of{" "}
        <strong>
          {lands.length}
        </strong>{" "}
        listings
      </div>

      {/* GRID */}
      <section className="propvest-sales-grid" style={styles.grid}>
        {filteredLands.map((land) => (
          <article
            key={land.id}
            style={{ ...styles.card, cursor: "pointer" }}
            onClick={() => setSelectedLand(land)}
            role="button"
            tabIndex={0}
            aria-label={`View details for ${land.title}`}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setSelectedLand(land);
              }
            }}
          >
            <ImageCarousel
              images={land.images}
              onCardClick={() => setSelectedLand(land)}
            />

            <div
              style={{
                ...styles.content,
                cursor: "pointer",
                padding: "14px 16px",
              }}
            >
              <h2 style={{ ...styles.cardTitle, margin: "0 0 8px" }}>
                {land.title}
              </h2>

              <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                📍 {land.location || [land.city, land.state].filter(Boolean).join(", ") || "Location not specified"}
              </p>

              <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                📐 {formatLandArea(land)}
              </p>

              {(land.bedrooms != null || land.bathrooms != null) && (
                <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                  🛏️ {land.bedrooms ?? "—"} Bedrooms
                  {" • "}
                  🚿 {land.bathrooms ?? "—"} Bathrooms
                </p>
              )}

              {(land.lotType || land.tenure) && (
                <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                  🏷️ {[land.lotType, land.tenure].filter(Boolean).join(" • ")}
                </p>
              )}

              {listingType === "RENT" && (
                <>
                  {land.furnishing && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      🛋️ Furnishing: {land.furnishing}
                    </p>
                  )}
                  {land.rentalDeposit && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      💵 Deposit: {land.rentalDeposit}
                    </p>
                  )}
                  {land.availability && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      📅 Availability: {land.availability}
                    </p>
                  )}
                </>
              )}

              {listingType === "RENT" && (
                <>
                  {land.furnishing && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      🛋️ Furnishing: {land.furnishing}
                    </p>
                  )}
                  {land.rentalDeposit && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      💵 Deposit: {land.rentalDeposit}
                    </p>
                  )}
                  {land.availability && (
                    <p style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                      📅 Availability: {land.availability}
                    </p>
                  )}
                </>
              )}

              {listingType === "SALE" && (() => {
                const amount = Number(
                  String(land.price ?? "").replace(/[^0-9.]/g, "")
                );

                if (!Number.isFinite(amount) || amount <= 0) return null;

                const months = 35 * 12;
                const calculateMonthly = (principal: number, annualRate: number) => {
                  const monthlyRate = annualRate / 12;
                  return principal * monthlyRate /
                    (1 - Math.pow(1 + monthlyRate, -months));
                };
                const monthly90 = calculateMonthly(amount * 0.9, 0.04);
                const monthly100 = calculateMonthly(amount, 0.045);

                return (
                  <div style={{ ...styles.text, margin: "5px 0", fontSize: 14 }}>
                    <p>💰 90% Loan (4.0%): RM {Math.round(monthly90).toLocaleString("en-MY")}/month</p>
                    <p>💰 Full Loan (4.5%): RM {Math.round(monthly100).toLocaleString("en-MY")}/month</p>
                    <small>35 years • Estimated only</small>
                  </div>
                );
              })()}

              <div style={styles.priceShareRow}>
                <p style={{ ...styles.price, margin: "10px 0 12px" }}>
                  {listingType === "RENT"
                    ? `${formatPropertyPrice(land.monthlyRent)} / month`
                    : formatPropertyPrice(land.price)}
                </p>

                <button
                  type="button"
                  className="propvest-card-copy-link"
                  style={{ ...styles.copyLink, marginTop: 0, marginLeft: 0, flexShrink: 0 }}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleCopyLink(land);
                  }}
                >
                  {copiedLandId === String(land.id) ? "Link Copied!" : "Copy Link"}
                </button>
              </div>

              <a
                href={getSafeWhatsAppLink(land.whatsapp) || undefined}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  ...styles.whatsapp,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onClick={(event) => event.stopPropagation()}
              >
                WhatsApp Contact
              </a>


            </div>
          </article>
        ))}
      </section>

      {/* NO RESULTS */}
      {filteredLands.length === 0 && (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>
            🔍
          </div>

          <h3>
            No property listings found
          </h3>

          <p>
            Try another keyword, property type,
            state, or city.
          </p>

          <button
            onClick={clearFilters}
            style={styles.emptyButton}
          >
            Clear Filters
          </button>
        </div>
      )}

      {selectedLand && (
        <div
          style={styles.detailOverlay}
          onClick={() => setSelectedLand(null)}
          role="presentation"
        >
          <section
            style={styles.detailModal}
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedLand.title} property details`}
            onClick={(event) => event.stopPropagation()}
          >
            <div style={styles.detailHeader}>
              <h2 style={styles.detailHeading}>
                {selectedLand.title}
              </h2>
              <button
                type="button"
                style={styles.detailClose}
                onClick={() => setSelectedLand(null)}
                aria-label="Close property details"
              >
                ×
              </button>
            </div>

            <div className="propvest-detail-body" style={styles.detailBody}>
              <div style={styles.detailGallery}>
                <ImageCarousel images={selectedLand.images ?? []} variant="detail" />
              </div>

              <div style={styles.detailInformation}>
                <p style={styles.detailPrice}>
                  {formatPropertyPrice(selectedLand.price)}
                </p>

                <p style={styles.detailText}>
                  📍 {selectedLand.location || "Location not specified"}
                </p>

                <p style={styles.detailText}>
                  🗺️ {[selectedLand.city, selectedLand.state]
                    .filter(Boolean)
                    .join(", ") || "Area not specified"}
                </p>

                {selectedLand.propertyCategory && (
                  <p style={styles.detailText}>
                    🏠 {selectedLand.propertyCategory}
                  </p>
                )}

                {selectedLand.propertyType && (
                  <p style={styles.detailText}>
                    🏷️ {selectedLand.propertyType}
                  </p>
                )}

                {selectedLand.builtUpSize != null && (
                  <p style={styles.detailText}>
                    📏 Built-up Size: {Number(selectedLand.builtUpSize).toLocaleString("en-MY")} sqft
                  </p>
                )}

                {(selectedLand.bedrooms != null || selectedLand.bathrooms != null) && (
                  <p style={styles.detailText}>
                    🛏️ {selectedLand.bedrooms ?? "—"} Bedrooms
                    {" • "}
                    🚿 {selectedLand.bathrooms ?? "—"} Bathrooms
                  </p>
                )}

                {selectedLand.tenure && (
                  <p style={styles.detailText}>
                    📄 {selectedLand.tenure}
                  </p>
                )}

                {selectedLand.lotType && (
                  <p style={styles.detailText}>
                    🏷️ {selectedLand.lotType}
                  </p>
                )}

                {listingType === "RENT" && (
                  <>
                    {selectedLand.furnishing && (
                      <p style={styles.detailText}>
                        🛋️ Furnishing: {selectedLand.furnishing}
                      </p>
                    )}
                    {selectedLand.rentalDeposit && (
                      <p style={styles.detailText}>
                        💵 Deposit: {selectedLand.rentalDeposit}
                      </p>
                    )}
                    {selectedLand.availability && (
                      <p style={styles.detailText}>
                        📅 Availability: {selectedLand.availability}
                      </p>
                    )}
                  </>
                )}

                {listingType === "RENT" && (
                  <>
                    {selectedLand.furnishing && (
                      <p style={styles.detailText}>
                        🛋️ Furnishing: {selectedLand.furnishing}
                      </p>
                    )}
                    {selectedLand.rentalDeposit && (
                      <p style={styles.detailText}>
                        💵 Deposit: {selectedLand.rentalDeposit}
                      </p>
                    )}
                    {selectedLand.availability && (
                      <p style={styles.detailText}>
                        📅 Availability: {selectedLand.availability}
                      </p>
                    )}
                  </>
                )}

                {selectedLand.marketValue && (
                  <p style={styles.detailText}>
                    🏦 Market Value: {formatPropertyPrice(selectedLand.marketValue)}
                  </p>
                )}

                {listingType === "SALE" && (() => {
                  const amount = Number(String(selectedLand.price ?? "").replace(/[^0-9.]/g, ""));
                  if (!Number.isFinite(amount) || amount <= 0) return null;

                  const months = 35 * 12;
                  const calculateMonthly = (principal: number, annualRate: number) => {
                    const monthlyRate = annualRate / 12;
                    return principal * monthlyRate /
                      (1 - Math.pow(1 + monthlyRate, -months));
                  };
                  const monthly90 = calculateMonthly(amount * 0.9, 0.04);
                  const monthly100 = calculateMonthly(amount, 0.045);

                  return (
                    <div style={styles.detailText}>
                      <p>💰 90% Loan (4.0%): RM {Math.round(monthly90).toLocaleString("en-MY")}/month</p>
                      <p>💰 Full Loan (4.5%): RM {Math.round(monthly100).toLocaleString("en-MY")}/month</p>
                      <small>35 years • Estimated only</small>
                    </div>
                  );
                })()}

                <p style={styles.detailText}>
                  📐 {formatLandArea(selectedLand)}
                </p>

                <div style={styles.detailDescription}>
                  <h3 style={styles.detailSectionTitle}>
                    Property Description
                  </h3>
                  <p>
                    {selectedLand.description || "No description provided."}
                  </p>
                </div>

                <a
                  href={getSafeWhatsAppLink(selectedLand.whatsapp) || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.whatsapp}
                >
                  WhatsApp Agent
                </a>

                <button
                  type="button"
                  style={styles.copyLink}
                  onClick={() => void handleCopyLink(selectedLand)}
                >
                  {copiedLandId === String(selectedLand.id) ? "Link Copied!" : "Copy Link"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

const styles: any = {
  categoryQuickAccess: {
    margin: "0 40px 15px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: 12,
  },

  categoryQuickButton: {
    minHeight: 72,
    padding: "12px 10px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    background: "#FFFFFF",
    color: "#176B87",
    border: "1px solid #E2E8F0",
    borderRadius: 12,
    boxShadow: "0 3px 10px rgba(0,0,0,0.05)",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    textAlign: "center",
  },

  categoryQuickButtonActive: {
    background: "#145A43",
    color: "#FFFFFF",
    border: "1px solid #145A43",
    boxShadow: "0 4px 12px rgba(30,89,72,0.2)",
  },

  filterSection: {
    margin: "0 40px 15px",
    padding: 15,
    background: "#fff",
    borderRadius: 12,
    boxShadow:
      "0 4px 14px rgba(0,0,0,0.06)",
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },

  searchBox: {
    flex: "1 1 320px",
    minWidth: 240,
    display: "flex",
    alignItems: "center",
    background: "#F7F5EF",
    border:
      "1px solid #E2E8F0",
    borderRadius: 8,
    padding: "0 12px",
  },

  searchIcon: {
    fontSize: 17,
  },

  searchInput: {
    width: "100%",
    border: "none",
    outline: "none",
    background: "transparent",
    padding: "12px 10px",
    fontSize: 15,
    color: "#000000",
    WebkitTextFillColor: "#000000",
    caretColor: "#000000",
  },

  filterSelect: {
    flex: "0 1 210px",
    height: 44,
    padding: "0 12px",
    border:
      "1px solid #E2E8F0",
    borderRadius: 8,
    background: "#F7F5EF",
    color: "#101D3A",
    fontSize: 14,
    cursor: "pointer",
  },

  clearButton: {
    height: 44,
    padding: "0 16px",
    background: "#E2E8F0",
    color: "#101D3A",
    border: "none",
    borderRadius: 8,
    fontWeight: "bold",
    cursor: "pointer",
  },

  resultCount: {
    margin: "0 40px 15px",
    color: "#64748B",
    fontSize: 14,
  },

  grid: {
    padding: "0 40px 60px",
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fill, minmax(320px, 1fr))",
    gap: 20,
  },

  card: {
    background: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    boxShadow:
      "0 6px 18px rgba(0,0,0,0.08)",
  },

  detailOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 9000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    background: "rgba(16, 44, 39, 0.76)",
    overflowY: "auto",
  },

  detailModal: {
    width: "min(1440px, 100%)",
    maxHeight: "calc(100vh - 24px)",
    overflowY: "auto",
    background: "#FFFFFF",
    color: "#101D3A",
    borderRadius: 16,
    boxShadow: "0 24px 70px rgba(0, 0, 0, 0.3)",
  },

  detailHeader: {
    position: "sticky",
    top: 0,
    zIndex: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "16px 20px",
    background: "#FFFFFF",
    borderBottom: "1px solid #E2E8F0",
  },

  detailHeading: {
    margin: 0,
    fontSize: 22,
    lineHeight: 1.35,
    color: "#101D3A",
    overflowWrap: "anywhere",
  },

  detailClose: {
    flexShrink: 0,
    width: 40,
    height: 40,
    border: "none",
    borderRadius: 10,
    background: "#E2E8F0",
    color: "#101D3A",
    fontSize: 30,
    lineHeight: 1,
    cursor: "pointer",
  },

  detailBody: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: 18,
    padding: 20,
  },

  detailGallery: {
    minWidth: 0,
    overflow: "hidden",
    borderRadius: 12,
  },

  detailInformation: {
    minWidth: 0,
    overflowWrap: "anywhere",
  },

  detailPrice: {
    margin: "0 0 16px",
    fontSize: 26,
    lineHeight: 1.3,
    fontWeight: 800,
    color: "#145A43",
  },

  detailText: {
    margin: "0 0 12px",
    color: "#334155",
    fontSize: 16,
    lineHeight: 1.5,
  },

  detailDescription: {
    marginTop: 20,
    color: "#334155",
    fontSize: 16,
    lineHeight: 1.7,
    whiteSpace: "pre-line",
    overflowWrap: "anywhere",
  },

  detailSectionTitle: {
    margin: "0 0 8px",
    color: "#101D3A",
    fontSize: 18,
  },

  content: {
    padding: 16,
  },

  cardTitle: {
    fontSize: 20,
    marginBottom: 10,
    color: "#000000",
    fontWeight: 700,
  },

  text: {
    color: "#000000",
    fontSize: 14,
  },

  price: {
    marginTop: 10,
    fontSize: 20,
    fontWeight: "bold",
    color: "#145A43",
  },

  desc: {
    marginTop: 12,
    fontSize: 15,
    color: "#000000",
    lineHeight: "1.7",
    whiteSpace: "pre-line",
    overflowWrap: "anywhere",
    wordBreak: "break-word",
    textAlign: "left",
  },

  whatsapp: {
    display: "inline-block",
    marginTop: 14,
    background: "#101D3A",
    color: "#D6B779",
    padding: "10px 14px",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: "bold",
  },

  priceShareRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  copyLink: {
    display: "inline-block",
    marginTop: 14,
    marginLeft: 8,
    background: "#D6B779",
    color: "#101D3A",
    padding: "10px 14px",
    border: "1px solid #C3A45F",
    borderRadius: 8,
    fontWeight: "bold",
    cursor: "pointer",
  },

  empty: {
    textAlign: "center",
    padding: 60,
    color: "#64748B",
  },

  emptyIcon: {
    fontSize: 40,
  },

  emptyButton: {
    marginTop: 10,
    padding: "10px 16px",
    background: "#145A43",
    color: "#FFFFFF",
    border: "none",
    borderRadius: 8,
    fontWeight: "bold",
    cursor: "pointer",
  },
};
