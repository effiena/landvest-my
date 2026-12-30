import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { PLANS } from "@/lib/plans";

async function getAuthorizedAgent(req: NextRequest) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "dev_secret_key"
    ) as jwt.JwtPayload;

    if (!decoded.id) return null;

    return await prisma.agent.findUnique({
      where: { id: Number(decoded.id) },
      select: { id: true, role: true, plan: true },
    });
  } catch {
    return null;
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const agent = await getAuthorizedAgent(req);

    if (!agent) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in again." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const landId = Number(id);

    if (!Number.isInteger(landId) || landId <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid listing ID." },
        { status: 400 }
      );
    }

    const body = await req.json();

    const existingLand = await prisma.land.findUnique({
      where: { id: landId },
      include: { images: true },
    });

    if (!existingLand) {
      return NextResponse.json(
        { success: false, error: "Listing not found." },
        { status: 404 }
      );
    }

    if (
      agent.role !== "masterlister" &&
      existingLand.agentId !== agent.id
    ) {
      return NextResponse.json(
        { success: false, error: "You are not allowed to edit this listing." },
        { status: 403 }
      );
    }

    if (body.images !== undefined && !Array.isArray(body.images)) {
      return NextResponse.json(
        { success: false, error: "Invalid photo list." },
        { status: 400 }
      );
    }

    const newImages: string[] = body.images || [];

    let keepImageIds: number[];

    if (body.keepImageIds === undefined) {
      // Preserve all existing photos for older API callers.
      keepImageIds = existingLand.images.map((image) => image.id);
    } else {
      if (
        !Array.isArray(body.keepImageIds) ||
        body.keepImageIds.some(
          (id: unknown) => !Number.isSafeInteger(id) || Number(id) <= 0
        )
      ) {
        return NextResponse.json(
          { success: false, error: "Invalid existing photo list." },
          { status: 400 }
        );
      }

      keepImageIds = body.keepImageIds;

      if (new Set(keepImageIds).size !== keepImageIds.length) {
        return NextResponse.json(
          { success: false, error: "Duplicate photo IDs are not allowed." },
          { status: 400 }
        );
      }

      const existingIds = new Set(
        existingLand.images.map((image) => image.id)
      );

      if (keepImageIds.some((id) => !existingIds.has(id))) {
        return NextResponse.json(
          { success: false, error: "A selected photo does not belong to this listing." },
          { status: 400 }
        );
      }
    }

    const keptImages = existingLand.images.filter(
      (image) => keepImageIds.includes(image.id)
    );

    const promoteCover =
      keptImages.length > 0 &&
      !keptImages.some((image) => image.isCover);

    const validImageUrl =
      /^\/api\/media\/lands\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/i;

    if (newImages.some((url) =>
      typeof url !== "string" || !validImageUrl.test(url)
    )) {
      return NextResponse.json(
        { success: false, error: "Invalid uploaded photo address." },
        { status: 400 }
      );
    }

    if (agent.role !== "masterlister" && newImages.length > 0) {
      const planConfig =
        PLANS[agent.plan as keyof typeof PLANS] || PLANS.starter;

      if (keptImages.length + newImages.length > planConfig.photos) {
        return NextResponse.json(
          {
            success: false,
            error: `Your ${planConfig.name} plan allows ${planConfig.photos} photos per listing.`,
          },
          { status: 403 }
        );
      }
    }

    const normalizedListingType = String(
      body.listingType ?? existingLand.listingType ?? "SALE"
    ).toUpperCase();

    const parsedMonthlyRent =
      body.monthlyRent !== undefined
        ? Number(body.monthlyRent)
        : Number(existingLand.monthlyRent);

    if (
      !["SALE", "RENT"].includes(normalizedListingType) ||
      (normalizedListingType === "RENT" &&
        (!Number.isFinite(parsedMonthlyRent) || parsedMonthlyRent <= 0)) ||
      (normalizedListingType === "SALE" &&
        !String(body.price ?? existingLand.price ?? "").trim())
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid listing type or price." },
        { status: 400 }
      );
    }

    const land = await prisma.land.update({
      where: { id: landId },
      data: {
        title: body.title,
        location: body.location,
        city: body.city || null,
        state: body.state,
        propertyCategory: body.propertyCategory || null,
        propertyType: body.propertyType || null,
        bedrooms: body.bedrooms !== "" && body.bedrooms != null ? Number(body.bedrooms) : null,
        bathrooms: body.bathrooms !== "" && body.bathrooms != null ? Number(body.bathrooms) : null,
        tenure: body.tenure || null,
        lotType: body.lotType || null,
        builtUpSize: body.builtUpSize !== "" && body.builtUpSize != null ? Number(body.builtUpSize) : null,
        marketValue: body.marketValue || null,
        acreage: Number(body.acreage) || 0,
        areaValue:
          body.areaValue !== undefined && body.areaValue !== null
            ? Number(body.areaValue)
            : null,
        areaUnit: body.areaUnit || "acre",
        listingType: normalizedListingType,
        monthlyRent:
          normalizedListingType === "RENT" ? parsedMonthlyRent : null,
        furnishing: body.furnishing?.trim() || null,
        rentalDeposit: body.rentalDeposit?.trim() || null,
        availability: body.availability?.trim() || null,
        price:
          normalizedListingType === "RENT"
            ? String(parsedMonthlyRent)
            : String(body.price ?? existingLand.price).trim(),
        description: body.description,
        whatsapp: body.whatsapp,

        ...(agent.id === 11 ? {
          seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim().slice(0, 160) || null : null,
          seoDescription: typeof body.seoDescription === "string" ? body.seoDescription.trim().slice(0, 160) || null : null,
          seoKeywords: typeof body.seoKeywords === "string" ? body.seoKeywords.trim().slice(0, 500) || null : null,
        } : {}),

        images: {
          deleteMany: {
            id: { notIn: keepImageIds },
          },
          ...(promoteCover && {
            update: {
              where: { id: keptImages[0].id },
              data: { isCover: true },
            },
          }),
          ...(newImages.length > 0 && {
            create: newImages.map((url, index) => ({
              url,
              isCover: keptImages.length === 0 && index === 0,
            })),
          }),
        },
      },
      include: { images: true },
    });

    return NextResponse.json({
      success: true,
      land,
    });
  } catch (err) {
    console.error("UPDATE LAND ERROR:", err);

    return NextResponse.json(
      { success: false, error: "Failed to update land." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const agent = await getAuthorizedAgent(req);

    if (!agent) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in again." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const landId = Number(id);

    if (!Number.isInteger(landId) || landId <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid listing ID." },
        { status: 400 }
      );
    }

    const existingLand = await prisma.land.findUnique({
      where: { id: landId },
      select: { id: true, agentId: true },
    });

    if (!existingLand) {
      return NextResponse.json(
        { success: false, error: "Listing not found." },
        { status: 404 }
      );
    }

    if (
      agent.role !== "masterlister" &&
      existingLand.agentId !== agent.id
    ) {
      return NextResponse.json(
        { success: false, error: "You are not allowed to delete this listing." },
        { status: 403 }
      );
    }

    await prisma.land.delete({
      where: { id: landId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE LAND ERROR:", err);

    return NextResponse.json(
      { success: false, error: "Failed to delete listing." },
      { status: 500 }
    );
  }
}
