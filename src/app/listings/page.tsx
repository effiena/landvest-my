import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSafeWhatsAppLink } from "@/lib/whatsapp";
import { getPropertyUrl } from "@/lib/property-url";

export const dynamic = "force-dynamic";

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

function getMonthlyInstallment(value: unknown): string | null {
  const amount = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const months = 35 * 12;
  const calculateMonthly = (principal: number, annualRate: number) => {
    const monthlyRate = annualRate / 12;
    return principal * monthlyRate /
      (1 - Math.pow(1 + monthlyRate, -months));
  };
  const monthly90 = calculateMonthly(amount * 0.9, 0.04);
  const monthly100 = calculateMonthly(amount, 0.045);

  return `90% Loan (4.0%): RM ${Math.round(monthly90).toLocaleString("en-MY")}/month | Full Loan (4.5%): RM ${Math.round(monthly100).toLocaleString("en-MY")}/month`;
}

export default async function ListingsPage() {
  const lands = await prisma.land.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main style={{ padding: 24 }}>
      <h1>PropVest Listings</h1>

      <div style={{ display: "grid", gap: 16 }}>
        {lands.map((land) => (
          <div
            key={land.id}
            style={{
              border: "1px solid #ddd",
              padding: 16,
              borderRadius: 10,
            }}
          >
            <h2>
              <Link
                href={getPropertyUrl(land)}
                style={{ color: "inherit", textDecoration: "none" }}
              >
                {land.title}
              </Link>
            </h2>
            <p>{[land.location, land.city, land.state].filter(Boolean).join(" • ")}</p>
            <p>
              {land.propertyType || land.propertyCategory || "Property"}
              {land.tenure ? ` • ${land.tenure}` : ""}
              {land.lotType ? ` • ${land.lotType}` : ""}
            </p>

            <p><b>Asking Price: {formatPropertyPrice(land.price)}</b></p>

            {getMonthlyInstallment(land.price) && (
              <p>
                <b>Estimated Installments:</b>
                <br />
                {getMonthlyInstallment(land.price)}
                <small> (35 years • Estimated only)</small>
              </p>
            )}

            <p>
              {land.builtUpSize ? `Built-up: ${land.builtUpSize.toLocaleString("en-MY")} sqft` : ""}
              {land.bedrooms != null ? ` • ${land.bedrooms} Bedrooms` : ""}
              {land.bathrooms != null ? ` • ${land.bathrooms} Bathrooms` : ""}
            </p>

            {land.marketValue && (
              <p>Market Value: {formatPropertyPrice(land.marketValue)}</p>
            )}

            {land.acreage > 0 && <p>Land Area: {land.acreage}</p>}

            <p style={{ marginTop: 8 }}>{land.description}</p>

            <a
              href={getSafeWhatsAppLink(land.whatsapp) || undefined}
              target="_blank"
              style={{
                display: "inline-block",
                marginTop: 10,
                padding: "8px 12px",
                background: "green",
                color: "white",
                borderRadius: 6,
              }}
            >
              Contact Agent
            </a>
          </div>
        ))}
      </div>
    </main>
  );
}
