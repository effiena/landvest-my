function slugify(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getPropertyTypeSlug(land: any): string {
  const text = [
    land?.propertyType,
    land?.title,
    land?.propertyCategory,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const specificTypes: [RegExp, string][] = [
    [/agricultural\s+land|agriculture\s+land|farm\s+land/, "agricultural-land"],
    [/industrial\s+land/, "industrial-land"],
    [/commercial\s+land/, "commercial-land"],
    [/residential\s+land/, "residential-land"],
    [/semi[-\s]?d(?:etached)?/, "semi-d"],
    [/terrace\s+house|link\s+house/, "terrace-house"],
    [/bungalow/, "bungalow"],
    [/townhouse/, "townhouse"],
    [/condominium|condo/, "condominium"],
    [/apartment|flat|service\s+residence/, "apartment"],
    [/shop\s+lot|shoplot/, "shop-lot"],
    [/factory|warehouse/, "industrial-property"],
    [/office/, "office"],
    [/house|residential/, "house"],
  ];

  for (const [pattern, result] of specificTypes) {
    if (pattern.test(text)) return result;
  }

  const category = String(land?.propertyCategory ?? "").toUpperCase();

  const categoryTypes: Record<string, string> = {
    HOUSE: "house",
    HIGH_RISE: "apartment",
    LAND: "land",
    COMMERCIAL: "commercial-property",
    INDUSTRIAL: "industrial-property",
  };

  if (categoryTypes[category]) return categoryTypes[category];

  const type = slugify(land?.propertyType);
  if (type) return type;

  return "property";
}

export function getPropertySlug(land: any): string {
  const type = getPropertyTypeSlug(land);

  const locationParts = [
    land?.location,
    land?.city,
  ]
    .filter(Boolean)
    .map((value) => slugify(value))
    .filter(Boolean);

  // Use state only when no more specific location is available.
  if (locationParts.length === 0 && land?.state) {
    locationParts.push(slugify(land.state));
  }

  // Remove duplicate location tokens while retaining their order.
  const locationTokens: string[] = [];
  const seen = new Set<string>();

  for (const part of locationParts) {
    for (const token of part.split("-")) {
      if (token && !seen.has(token)) {
        seen.add(token);
        locationTokens.push(token);
      }
    }
  }

  const location = locationTokens.join("-") || "malaysia";
  const listingPrefix =
    String(land?.listingType ?? "SALE").toUpperCase() === "RENT"
      ? "for-rent-"
      : "";

  return `${listingPrefix}${type}-${location}-${land.id}`;
}

export function getPropertyUrl(
  land: any,
  baseUrl = ""
): string {
  const path = `/property/${getPropertySlug(land)}`;
  return `${baseUrl.replace(/\/$/, "")}${path}`;
}
