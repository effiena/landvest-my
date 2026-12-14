import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getRailwayStorage } from "@/lib/railway-storage";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key: segments } = await params;

    if (
      !segments ||
      segments.length !== 2 ||
      segments[0] !== "lands" ||
      !/^[-a-f0-9]{36}\.(jpg|png|webp|gif)$/i.test(segments[1])
    ) {
      return NextResponse.json(
        { error: "Invalid photo address." },
        { status: 400 }
      );
    }

    const key = segments.join("/");
    const { client, bucket } = getRailwayStorage();

    const result = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    if (!result.Body) {
      return NextResponse.json(
        { error: "Photo not found." },
        { status: 404 }
      );
    }

    const body = result.Body.transformToWebStream();

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": result.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("RAILWAY PHOTO DELIVERY ERROR:", error);

    return NextResponse.json(
      { error: "Unable to load photo." },
      { status: 404 }
    );
  }
}
