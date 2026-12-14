import { S3Client } from "@aws-sdk/client-s3";

export function getRailwayStorage() {
  const endpoint = process.env.AWS_ENDPOINT_URL;
  const bucket = process.env.AWS_S3_BUCKET_NAME;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Railway Storage environment variables are incomplete.");
  }

  const client = new S3Client({
    endpoint,
    region: process.env.AWS_DEFAULT_REGION || "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return { client, bucket };
}
