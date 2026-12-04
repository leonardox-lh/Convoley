import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

/** Writes the demo's generated PNGs to the app's bucket, under the key's own prefix. */
export function s3DemoImages() {
  let client: S3Client | undefined;
  // Lazy, so loading the module never needs the bucket variables.
  const s3 = () => (client ??= createClient());
  return async (key: string, png: Buffer) => {
    await s3().send(
      new PutObjectCommand({
        Bucket: env.BUCKET_NAME,
        Key: key,
        Body: png,
        ContentType: "image/png",
      }),
    );
  };
}

function createClient() {
  const { BUCKET_ENDPOINT, BUCKET_REGION, BUCKET_ACCESS_KEY_ID, BUCKET_SECRET_ACCESS_KEY } = env;
  if (!env.BUCKET_NAME || !BUCKET_ENDPOINT || !BUCKET_ACCESS_KEY_ID || !BUCKET_SECRET_ACCESS_KEY) {
    throw new Error("Bucket is not configured: set the BUCKET_* variables (see .env.example).");
  }
  return new S3Client({
    endpoint: BUCKET_ENDPOINT,
    region: BUCKET_REGION,
    forcePathStyle: true,
    credentials: { accessKeyId: BUCKET_ACCESS_KEY_ID, secretAccessKey: BUCKET_SECRET_ACCESS_KEY },
  });
}
