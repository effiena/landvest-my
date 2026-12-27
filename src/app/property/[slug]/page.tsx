import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import { getSafeWhatsAppLink } from "@/lib/whatsapp";
import { getPropertySlug, getPropertyUrl } from "@/lib/property-url";

export const dynamic = "force-dynamic";

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://landvest-my-production.up.railway.app"
).replace(/\/$/, "");

type PageProps = {
  params: Promise<{ slug: string }>;
};

function getIdFromSlug(slug: string): number | null {
  const match = slug.match(/-(\d+)$/);
  if (!match) return null;

  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function getLocation(land: any): string {
  return [
    land.location,
    land.city,
    land.state,
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .join(", ") || "Malaysia";
}

function getPrice(land: any): string {
  if (String(land.listingType).toUpperCase() === "RENT") {
    if (land.monthlyRent == null) return "Price upon request";
    return `RM ${Number(land.monthlyRent).toLocaleString("en-MY")}/month`;
  }

  return land.price ? `RM ${land.price}` : "Price upon request";
}

function getDescription(land: any): string {
  const generated = [
    land.propertyType || land.propertyCategory || "Property",
    land.listingType === "RENT" ? "for rent" : "for sale",
    `in ${getLocation(land)}`,
    land.price ? `at RM ${land.price}` : "",
    land.bedrooms != null ? `${land.bedrooms} bedrooms` : "",
    land.bathrooms != null ? `${land.bathrooms} bathrooms` : "",
    "View property details on PropVest Malaysia.",
  ]
    .filter(Boolean)
    .join(" ");

  return (land.seoDescription?.trim() || generated).slice(0, 160);
}

async function getLand(slug: string) {
  const id = getIdFromSlug(slug);
  if (!id) return null;

  return prisma.land.findUnique({
    where: { id },
    include: {
      images: {
        orderBy: { isCover: "desc" },
      },
    },
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const land = await getLand(slug);

  if (!land) {
    return {
      title: "Property Not Found | PropVest Malaysia",
      robots: { index: false, follow: true },
    };
  }

  const canonicalUrl = getPropertyUrl(land, BASE_URL);
  const title = (
    land.seoTitle?.trim() ||
    `${land.title} ${land.listingType === "RENT" ? "For Rent" : "For Sale"} in ${getLocation(land)} | PropVest Malaysia`
  ).slice(0, 70);

  const description = getDescription(land);
  const coverImage =
    land.images.find((image) => image.isCover) || land.images[0];

  const imageUrl = coverImage
    ? new URL(coverImage.url, BASE_URL).toString()
    : undefined;

  return {
    metadataBase: new URL(BASE_URL),
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      title,
      description,
      siteName: "PropVest Malaysia",
      ...(imageUrl ? { images: [{ url: imageUrl }] } : {}),
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default async function PropertyPage({ params }: PageProps) {
  const { slug } = await params;
  const land = await getLand(slug);

  if (!land) notFound();

  const canonicalSlug = getPropertySlug(land);

  if (slug !== canonicalSlug) {
    permanentRedirect(getPropertyUrl(land, BASE_URL));
  }

  const isRental = String(land.listingType).toUpperCase() === "RENT";
  const whatsappLink = getSafeWhatsAppLink(land.whatsapp);
  const location = getLocation(land);

  const images = land.images ?? [];
  const sortedImages = [
    ...images.filter((image) => image.isCover),
    ...images.filter((image) => !image.isCover),
  ];

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--background, #f8fafc)",
        color: "var(--foreground, #172033)",
      }}
    >
      <Navbar />

      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          padding: "24px 18px 60px",
        }}
      >
        <Link
          href="/"
          style={{
            display: "inline-block",
            marginBottom: 22,
            color: "var(--text-primary, #176b55)",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          ← Back to property listings
        </Link>

        <header style={{ marginBottom: 22 }}>
          <p
            style={{
              margin: "0 0 8px",
              color: "var(--text-secondary, #64748b)",
              fontSize: 14,
            }}
          >
            {isRental ? "PROPERTY FOR RENT" : "PROPERTY FOR SALE"}
          </p>

          <h1
            style={{
              fontSize: "clamp(25px, 4vw, 36px)",
              lineHeight: 1.2,
              margin: "0 0 10px",
              overflowWrap: "anywhere",
            }}
          >
            {land.title}
          </h1>

          <p style={{ margin: 0, color: "var(--text-secondary, #64748b)" }}>
            📍 {location}
          </p>
        </header>

        {sortedImages.length > 0 && (
          <section
            aria-label="Property photos"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 10,
              marginBottom: 28,
            }}
          >
            {sortedImages.map((image) => (
              <img
                key={image.id}
                src={image.url}
                alt={`${land.title} property photo`}
                style={{
                  width: "100%",
                  height: 250,
                  objectFit: "cover",
                  borderRadius: 12,
                  background: "var(--surface-muted, #e2e8f0)",
                }}
              />
            ))}
          </section>
        )}

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 20,
            alignItems: "start",
          }}
        >
          <div
            style={{
              background: "var(--surface, #ffffff)",
              border: "1px solid var(--border, #d8e1ec)",
              borderRadius: 14,
              padding: 22,
            }}
          >
            <p
              style={{
                fontSize: 25,
                fontWeight: 800,
                color: "var(--text-primary, #176b55)",
                margin: "0 0 18px",
              }}
            >
              {getPrice(land)}
            </p>

            <h2 style={{ fontSize: 19, margin: "0 0 14px" }}>
              Property Details
            </h2>

            <div style={{ display: "grid", gap: 12 }}>
              {[
                ["Property Category", land.propertyCategory],
                ["Property Type", land.propertyType],
                ["Listing", isRental ? "For Rent" : "For Sale"],
                ["Built-up Size", land.builtUpSize != null ? `${Number(land.builtUpSize).toLocaleString("en-MY")} sqft` : null],
                ["Land Area", land.areaValue != null ? `${land.areaValue} ${land.areaUnit || "acre"}` : land.acreage ? `${land.acreage} acres` : null],
                ["Bedrooms", land.bedrooms],
                ["Bathrooms", land.bathrooms],
                ["Tenure", land.tenure],
                ["Lot Type", land.lotType],
                ["Furnishing", land.furnishing],
                ["Rental Deposit", land.rentalDeposit],
                ["Availability", land.availability],
                ["Market Value", land.marketValue ? `RM ${land.marketValue}` : null],
              ].filter((item) => item[1] !== null && item[1] !== undefined && item[1] !== "").map(([label, value]) => (
                <div
                  key={String(label)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    borderBottom: "1px solid var(--border, #e2e8f0)",
                    paddingBottom: 9,
                  }}
                >
                  <span style={{ color: "var(--text-secondary, #64748b)" }}>
                    {label}
                  </span>
                  <strong style={{ textAlign: "right" }}>{String(value)}</strong>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: "var(--surface, #ffffff)",
              border: "1px solid var(--border, #d8e1ec)",
              borderRadius: 14,
              padding: 22,
            }}
          >
            <h2 style={{ fontSize: 19, margin: "0 0 14px" }}>
              Property Description
            </h2>

            <p
              style={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.75,
                color: "var(--text-primary, #172033)",
              }}
            >
              {land.description || "No description provided."}
            </p>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "block",
                  textAlign: "center",
                  marginTop: 24,
                  padding: "14px 18px",
                  borderRadius: 9,
                  background: "#16834b",
                  color: "#ffffff",
                  textDecoration: "none",
                  fontWeight: 700,
                }}
              >
                WhatsApp Agent
              </a>
            )}
          </div>
        </section>

        <p
          style={{
            marginTop: 28,
            color: "var(--text-secondary, #64748b)",
            fontSize: 13,
          }}
        >
          Property listing on PropVest Malaysia.
        </p>
      </div>
    </main>
  );
}
