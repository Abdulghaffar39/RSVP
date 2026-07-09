import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

const s3 = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
const BUCKET = process.env.UPLOADS_BUCKET_NAME || "eventrsvp-uploads";
const PUBLIC_BASE_URL = process.env.UPLOADS_PUBLIC_BASE_URL; // e.g. CloudFront domain fronting the bucket

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function createPresignedUpload(contentType: string) {
  if (!ALLOWED_TYPES.has(contentType)) {
    throw new Error("Unsupported image type");
  }
  const extension = contentType.split("/")[1];
  const key = `covers/${randomUUID()}.${extension}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 60 });
  const publicUrl = PUBLIC_BASE_URL
    ? `${PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`
    : `https://${BUCKET}.s3.${process.env.AWS_REGION || "us-east-1"}.amazonaws.com/${key}`;

  return { uploadUrl, publicUrl, key };
}
