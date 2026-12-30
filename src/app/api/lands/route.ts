import { prisma } from "@/lib/prisma";
import { PLANS } from "@/lib/plans";
import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function POST(req: NextRequest) {
  try {
    // =========================
    // Parse Request Body
    // =========================
    const body = await req.json();

    const {
      title,
      location,
      city,
      state,
      propertyCategory,
      propertyType,
      bedrooms,
      bathrooms,
      tenure,
      lotType,
      builtUpSize,
      marketValue,
      areaValue,
      areaUnit,
      acreage,
      price,
      listingType = "SALE",
      monthlyRent,
      furnishing,
      rentalDeposit,
      availability,
      whatsapp,
      description,
      images = [],
    } = body;

    const normalizedListingType = String(listingType).toUpperCase();
    const parsedMonthlyRent = Number(monthlyRent);

    // =========================
    // Basic Validation
    // =========================
    if (
      !title ||
      !location ||
      !state ||
      !whatsapp ||
      !["SALE", "RENT"].includes(normalizedListingType) ||
      (normalizedListingType === "SALE" && !String(price || "").trim()) ||
      (normalizedListingType === "RENT" &&
        (!Number.isFinite(parsedMonthlyRent) || parsedMonthlyRent <= 0))
    ) {
      return NextResponse.json(
        {
          error: "Please fill in all required fields.",
        },
        {
          status: 400,
        }
      );
    }

    // =========================
    // Get Login Token
    // =========================
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        {
          error: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    // =========================
    // Verify JWT
    // =========================
    let decoded: any;

    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "dev_secret_key"
      );
    } catch {
      return NextResponse.json(
        {
          error: "Invalid or expired session.",
        },
        {
          status: 401,
        }
      );
    }

    const agentId = decoded.id;

    // =========================
    // Find Agent
    // =========================
    const agent = await prisma.agent.findUnique({
      where: {
        id: agentId,
      },
      include: {
        listings: true,
      },
    });


    if (!agent) {
      return NextResponse.json(
        {
          error: "Agent not found.",
        },
        {
          status: 404,
        }
      );
    }

    // =========================
    // Listing Limits
    // =========================

    const isMasterlister = agent.role === "masterlister";

    const planConfig =
      PLANS[agent.plan as keyof typeof PLANS] || PLANS.starter;

    const baseListingLimit = planConfig.listings;

    const listingLimit = isMasterlister
      ? Infinity
      : baseListingLimit + agent.extraListings;

    const photoLimit = isMasterlister
      ? Infinity
      : planConfig.photos;

    console.log("===== FINAL LIMIT CHECK =====");
    console.log("Agent:", agent.email);
    console.log("Role:", agent.role);
    console.log("Plan:", agent.plan);
    console.log("Current Listings:", agent.listings.length);
    console.log("Base Listings:", baseListingLimit);
    console.log("Extra Listings:", agent.extraListings);
    console.log("Total Listing Limit:", listingLimit);
    console.log("Photo Limit:", photoLimit);
    console.log("============================");

    // Masterlister = unlimited
    if (
      !isMasterlister &&
      agent.listings.length >= listingLimit
     ) {
      return NextResponse.json(
        {
         error: `Your ${agent.plan} plan allows only ${listingLimit} listings.`,
        },
        {
          status: 403,
        }
      );
    }

    // Masterlister = unlimited photos too
    if (
      !isMasterlister &&
      images.length > photoLimit
    ) {
      return NextResponse.json(
        {
          error: `Your ${agent.plan} plan allows maximum ${photoLimit} photos per listing.`,
        },
        {
          status: 403,
        }
     );
    }



    // =========================
    // Create Listing
    // =========================
    const land = await prisma.land.create({
      data: {
        agentId,

        title: title.trim(),
        location: location.trim(),
        city: city?.trim() || null,
        state: state.trim(),

        propertyCategory: propertyCategory?.trim() || null,
        propertyType: propertyType?.trim() || null,
        bedrooms: bedrooms !== "" && bedrooms != null ? Number(bedrooms) : null,
        bathrooms: bathrooms !== "" && bathrooms != null ? Number(bathrooms) : null,
        tenure: tenure?.trim() || null,
        lotType: lotType?.trim() || null,
        builtUpSize: builtUpSize !== "" && builtUpSize != null ? Number(builtUpSize) : null,
        marketValue: marketValue?.trim() || null,

        acreage: Number(acreage) || 0,

        areaValue:
          areaValue !== undefined && areaValue !== null
            ? Number(areaValue)
            : null,

        areaUnit: areaUnit || "acre",

        listingType: normalizedListingType,
        monthlyRent:
          normalizedListingType === "RENT" ? parsedMonthlyRent : null,
        furnishing: furnishing?.trim() || null,
        rentalDeposit: rentalDeposit?.trim() || null,
        availability: availability?.trim() || null,

        // The database requires price for all listings.
        // For rentals, keep the monthly rental here for compatibility.
        price:
          normalizedListingType === "RENT"
            ? String(parsedMonthlyRent)
            : String(price).trim(),

        whatsapp: whatsapp.trim(),

        description: description?.trim() || "",

        ...(Number(agentId) === 11 ? {
          seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim().slice(0, 160) || null : null,
          seoDescription: typeof body.seoDescription === "string" ? body.seoDescription.trim().slice(0, 160) || null : null,
          seoKeywords: typeof body.seoKeywords === "string" ? body.seoKeywords.trim().slice(0, 500) || null : null,
        } : {}),

        images: {
          create: images.map(
            (url: string, index: number) => ({
              url,
              isCover: index === 0,
            })
          ),
        },
      },

      include: {
        images: true,
      },
    });

    // =========================
    // Success
    // =========================
    return NextResponse.json(
      {
        success: true,
        message: "Listing created successfully.",
        land,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error("Create Listing Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal Server Error",
      },
      {
        status: 500,
      }
    );
  }
}
