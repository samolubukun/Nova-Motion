import fs from "node:fs";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export interface UploadFileInput {
  name: string;
  type: string;
  size: number;
  bytes: Buffer;
}

export interface UploadResult {
  key: string;
  url: string;
  driver: "wavespeed" | "s3" | "public-base-url";
}

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/wav": "wav",
};

function getS3Client(): S3Client | null {
  if (
    process.env.SPACES_ENDPOINT &&
    process.env.SPACES_KEY &&
    process.env.SPACES_SECRET &&
    process.env.SPACES_BUCKET_NAME
  ) {
    return new S3Client({
      endpoint: process.env.SPACES_ENDPOINT,
      region: "us-east-1",
      credentials: {
        accessKeyId: process.env.SPACES_KEY,
        secretAccessKey: process.env.SPACES_SECRET,
      },
    });
  }
  if (
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
  ) {
    return new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return null;
}

async function uploadViaWaveSpeed(file: UploadFileInput): Promise<UploadResult> {
  const apiKey = process.env.WAVESPEED_API_KEY;
  if (!apiKey) {
    throw new Error("WAVESPEED_API_KEY is not set");
  }

  const ticketRes = await fetch("https://api.wavespeed.ai/api/v3/media/uploads", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename: file.name,
      size: file.size,
      content_type: file.type,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!ticketRes.ok) {
    const errText = await ticketRes.text().catch(() => "");
    throw new Error(
      `WaveSpeed upload ticket failed (${ticketRes.status}): ${errText || "unknown error"}`
    );
  }

  const payload = (await ticketRes.json()) as {
    data?: {
      download_url?: string;
      upload?: {
        url?: string;
        headers?: Record<string, string>;
      };
    };
  };

  const uploadUrl = payload?.data?.upload?.url;
  const uploadHeaders = payload?.data?.upload?.headers ?? {};
  const downloadUrl = payload?.data?.download_url;

  if (!uploadUrl || !downloadUrl) {
    throw new Error("WaveSpeed upload ticket response missing upload URL or download_url.");
  }

  // IMPORTANT: Never send Authorization header on the presigned PUT request.
  const putHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(uploadHeaders)) {
    if (k.toLowerCase() === "authorization") continue;
    putHeaders[k] = v;
  }
  if (!Object.keys(putHeaders).some((k) => k.toLowerCase() === "content-type")) {
    putHeaders["Content-Type"] = file.type;
  }

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: putHeaders,
    body: new Uint8Array(file.bytes),
    signal: AbortSignal.timeout(60000),
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => "");
    throw new Error(
      `WaveSpeed media PUT failed (${putRes.status}): ${errText || "unknown error"}`
    );
  }

  return {
    key: `uploads/${uuidv4()}.${EXT_BY_TYPE[file.type] || "bin"}`,
    url: downloadUrl,
    driver: "wavespeed",
  };
}

async function uploadViaS3(
  file: UploadFileInput,
  s3Client: S3Client
): Promise<UploadResult> {
  const isSpaces = Boolean(process.env.SPACES_BUCKET_NAME);
  const bucketName = isSpaces
    ? process.env.SPACES_BUCKET_NAME!
    : process.env.R2_BUCKET_NAME!;
  const ext = EXT_BY_TYPE[file.type] || "bin";
  const prefix = file.type.startsWith("video/")
    ? "videos"
    : file.type.startsWith("audio/")
      ? "audio"
      : "images";
  const key = `${prefix}/${uuidv4()}.${ext}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: file.bytes,
      ContentType: file.type,
      ACL: isSpaces ? "public-read" : undefined,
    })
  );

  if (isSpaces) {
    const publicUrl = process.env.SPACES_PUBLIC_URL;
    if (publicUrl) {
      return { key, url: `${publicUrl.replace(/\/$/, "")}/${key}`, driver: "s3" };
    }
    const endpoint = process.env.SPACES_ENDPOINT!
      .replace("https://", "")
      .replace("http://", "");
    return { key, url: `https://${bucketName}.${endpoint}/${key}`, driver: "s3" };
  }

  const publicUrl = process.env.R2_PUBLIC_URL;
  if (publicUrl) {
    return { key, url: `${publicUrl.replace(/\/$/, "")}/${key}`, driver: "s3" };
  }
  return {
    key,
    url: `https://${process.env.R2_ACCOUNT_ID}.r2.dev/${bucketName}/${key}`,
    driver: "s3",
  };
}

function saveLocalCopy(file: UploadFileInput): { key: string; filename: string } {
  const ext = EXT_BY_TYPE[file.type] || "bin";
  const filename = `${uuidv4()}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  fs.writeFileSync(path.join(uploadDir, filename), file.bytes);
  return { key: `uploads/${filename}`, filename };
}

export async function uploadReference(
  file: UploadFileInput
): Promise<UploadResult> {
  // 1. WaveSpeed media upload API (works for both WaveSpeed & Renderful)
  if (process.env.WAVESPEED_API_KEY) {
    return uploadViaWaveSpeed(file);
  }

  // 2. S3 / DigitalOcean Spaces / Cloudflare R2
  const s3Client = getS3Client();
  if (s3Client) {
    return uploadViaS3(file, s3Client);
  }

  // 3. PUBLIC_BASE_URL tunnel serving local public/uploads files
  const publicBase = process.env.PUBLIC_BASE_URL?.trim();
  if (publicBase) {
    const local = saveLocalCopy(file);
    return {
      key: local.key,
      url: `${publicBase.replace(/\/$/, "")}/uploads/${local.filename}`,
      driver: "public-base-url",
    };
  }

  throw new Error(
    "Add a WaveSpeed key, S3/R2 storage, or PUBLIC_BASE_URL so providers can fetch your reference files."
  );
}
