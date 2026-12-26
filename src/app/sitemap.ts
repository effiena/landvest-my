import { prisma } from "@/lib/prisma";
import type { MetadataRoute } from "next";

const baseUrl = (
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://landvest-my-production.up.railway.app"
).replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lands = await prisma.land.findMany({
    select: {
      id: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
    },
    ...lands.map((land) => ({
      url: `${baseUrl}/?property=${land.id}`,
      lastModified: land.createdAt,
    })),
  ];
}
