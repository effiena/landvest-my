import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { getRailwayStorage } from "@/lib/railway-storage";

export const runtime = "nodejs";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Please log in before uploading photos." },
        { status: 401 }
      );
    }

    let decoded: any;

    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "dev_secret_key"
      );
    } catch {
      return NextResponse.json(
        { error: "Your session has expired. Please log in again." },
        { status: 401 }
      );
    }

    const agent = await prisma.agent.findUnique({
      where: { id: decoded.id },
      select: { id: true },
    });

    if (!agent) {
      return NextResponse.json(
        { error: "Agent account not found." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No photo was selected." },
        { status: 400 }
      );
    }

    const extension = allowedTypes[file.type];

    if (!extension) {
      return NextResponse.json(
        { error: "Please upload a JPG, PNG, WEBP or GIF image." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Each photo must be smaller than 10 MB." },
        { status: 400 }
      );
    }

    const { client, bucket } = getRailwayStorage();
    const key = `lands/${randomUUID()}.${extension}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      })
    );

    return NextResponse.json({
      url: `/api/media/${key}`,
    });
  } catch (error) {
    console.error("RAILWAY PHOTO UPLOAD ERROR:", error);

    return NextResponse.json(
      { error: "Photo upload failed. Please try again." },
      { status: 500 }
    );
  }
}
