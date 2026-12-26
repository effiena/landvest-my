import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import jwt from "jsonwebtoken";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import LandSearch from "@/components/LandSearch";
import SellPropertyButton from "@/components/SellPropertyButton";
import HomeMembershipCTA from "@/components/HomeMembershipCTA";
import FloatingWhatsAppContacts from "@/components/FloatingWhatsAppContacts";

export const dynamic = "force-dynamic";

const PROPvest_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://landvest-my-production.up.railway.app"
).replace(/\/$/, "");

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ property?: string | string[] }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const rawId = Array.isArray(params.property)
    ? params.property[0]
    : params.property;
  const propertyId = Number(rawId);

  const defaultMetadata: Metadata = {
    metadataBase: new URL(PROPvest_BASE_URL),
    title: "PropVest Malaysia | Property and Land Marketplace",
    description:
      "Discover properties and land for sale or rent in Malaysia with PropVest Malaysia.",
  };

  if (!rawId || !Number.isInteger(propertyId) || propertyId <= 0) {
    return defaultMetadata;
  }

  const land = await prisma.land.findUnique({
    where: { id: propertyId },
    include: { images: true },
  });

  if (!land) return defaultMetadata;

  const location = [land.city || land.location, land.state]
    .filter(Boolean)
    .join(", ");

  const listingLabel =
    land.listingType === "RENT" ? "For Rent" : "For Sale";

  const priceText =
    land.listingType === "RENT"
      ? land.monthlyRent
        ? `RM${Number(land.monthlyRent).toLocaleString("en-MY")}/month`
        : ""
      : land.price
        ? `RM${land.price}`
        : "";

  const propertyType =
    land.propertyType || land.propertyCategory || "Property";

  const generatedTitle =
    `${land.title} ${listingLabel} in ${location} | PropVest Malaysia`;

  const title = (land.seoTitle?.trim() || generatedTitle).slice(0, 70);

  const facts = [
    land.bedrooms ? `${land.bedrooms} bedrooms` : "",
    land.bathrooms ? `${land.bathrooms} bathrooms` : "",
    land.builtUpSize ? `${land.builtUpSize} sqft` : "",
    land.acreage ? `${land.acreage} acres` : "",
  ].filter(Boolean);

  const generatedDescription = [
    `${propertyType} ${listingLabel.toLowerCase()}`,
    location,
    priceText,
    facts.join(", "),
    "Explore this listing on PropVest Malaysia.",
  ].filter(Boolean).join(" | ");

  const description = (
    land.seoDescription?.trim() || generatedDescription
  ).slice(0, 160);

  const canonicalUrl = `${PROPvest_BASE_URL}/?property=${land.id}`;
  const coverImage =
    land.images.find((image) => image.isCover) || land.images[0];

  const imageUrl = coverImage
    ? new URL(coverImage.url, PROPvest_BASE_URL).toString()
    : undefined;

  return {
    ...defaultMetadata,
    title,
    description,
    alternates: { canonical: canonicalUrl },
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


export default async function Home() {
  // Silent homepage visitor tracking
  try {
    const headerStore = await headers();
    const cookieStore = await cookies();

    const visitorId =
      headerStore.get("x-propvest-visitor-id") ||
      cookieStore.get("propvest_visitor_id")?.value;

    if (visitorId) {
      let excluded = false;

      const token = cookieStore.get("token")?.value;

      if (token) {
        try {
          const decoded: any = jwt.verify(
            token,
            process.env.JWT_SECRET || "dev_secret_key"
          );

          if (decoded?.id) {
            const agent = await prisma.agent.findUnique({
              where: { id: Number(decoded.id) },
              select: { name: true },
            });

            const name = (agent?.name || "").trim().toLowerCase();

            if (name === "yoori" || name === "della") {
              excluded = true;
            }
          }
        } catch {
          // Invalid token — treat as normal visitor
        }
      }

      if (!excluded) {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const existingVisitor = await prisma.visitor.findFirst({
          where: {
            visitorId,
            createdAt: {
              gte: since,
            },
          },
        });

        if (!existingVisitor) {
          await prisma.visitor.create({
            data: {
              visitorId,
              userAgent: headerStore.get("user-agent"),
            },
          });
        }
      }
    }
  } catch (error) {
    console.error("Homepage visitor tracking error:", error);
  }

  const lands = await prisma.land.findMany({
    include: { images: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main style={styles.page}>
      {/* HERO BANNER WITH OVERLAY NAVIGATION */}
      <section style={styles.hero}>
        <Navbar />

        <div style={styles.bannerImage}>
          <img
            src="/propvest-banner.png"
            alt="PropVest Malaysia - Yoori and Mdm Della"
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              objectFit: "contain",
            }}
          />
        </div>

        <div style={styles.actions}>
          <div style={styles.buySellActions}>
            <Link href="/want-to-buy" style={styles.btnWantToBuy}>
              I Want To Buy
            </Link>

            <SellPropertyButton />
          </div>
        </div>
      </section>

    <LandSearch lands={lands} />

          <HomeMembershipCTA />
          <FloatingWhatsAppContacts />
    </main>
  );
}

/* ================= STYLES ================= */

const styles: any = {
  page: {
    background: "#F7F5EF",
    minHeight: "100vh",
  },

  /* HERO */
hero: {
  position: "relative",
  textAlign: "center",
  padding: "0 0 30px",
  width: "100%",
  boxSizing: "border-box",
},

bannerImage: {
  width: "100%",
  lineHeight: 0,
},

  title: {
    fontSize: 42,
    fontWeight: 800,
    color: "#101D3A",
  },

  subtitle: {
    fontSize: 18,
    color: "#475569",
    marginTop: 10,
  },

  actions: {
    marginTop: 20,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },

  buySellActions: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },

  btnWantToBuy: {
    padding: "10px 16px",
    background: "#145A43",
    color: "#FFFFFF",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: "bold",
  },

  btnDark: {
    padding: "10px 16px",
    background: "#101D3A",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
  },

  btnYellow: {
    padding: "10px 16px",
    background: "#D6B779",
    color: "#101D3A",
    borderRadius: 8,
    textDecoration: "none",
    fontWeight: "bold",
  },

  btnBlue: {
    padding: "10px 16px",
    background: "#145A43",
    color: "#fff",
    borderRadius: 8,
    textDecoration: "none",
  },

  /* GRID */
  grid: {
    padding: "0 40px 60px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
    gap: 20,
  },

  /* CARD */
  card: {
    background: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
  },

  image: {
    width: "100%",
    height: 220,
    objectFit: "cover",
  },

  noImage: {
    height: 220,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#E5E7EB",
    color: "#64748B",
  },

  content: {
    padding: 16,
  },

  cardTitle: {
    fontSize: 20,
    marginBottom: 10,
  },

  text: {
    color: "#1E293B",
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
    color: "#1E293B",
    lineHeight: "1.8",
    whiteSpace: "pre-line",
    textAlign: "justify",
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

  empty: {
    textAlign: "center",
    padding: 50,
    color: "#64748B",
  },

heroTitle: {
  margin: 0,
  fontSize: "clamp(34px, 8vw, 58px)",
  fontWeight: 800,
  lineHeight: 1.1,
  letterSpacing: "-1.5px",
  textAlign: "center",
  color: "#101D3A",
},

formerBrand: {
  marginTop: 8,
  marginBottom: 0,
  fontSize: "clamp(12px, 2.5vw, 14px)",
  color: "#64748B",
  fontStyle: "italic",
},

heroSubtitle: {
  marginTop: 10,
  marginBottom: 0,
  fontSize: "clamp(15px, 3vw, 20px)",
  color: "#334155",
},
};
