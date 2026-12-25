import { createHmac, timingSafeEqual } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { awsCredentialsProvider } from "@vercel/functions/oidc";
import { contentTypeForKey, createLocalFileStorage } from "./local-file-storage";
import type { FileStorage, SignedReadUrl, StoredFile, StoredFileContent } from "../ports/file-storage";

export type S3FileStorageOptions = {
  bucket: string;
  region: string;
  secret: string;
  roleArn?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
  basePath?: string;
  now?: () => number;
  client?: S3Client;
};

export type S3StorageConfig = {
  bucket: string;
  region: string;
  roleArn?: string;
};

const assertSafeKey = (key: string): void => {
  if (key.startsWith("/") || key.includes("\\") || key.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
};

const isMissing = (error: unknown): boolean => {
  const candidate = error as { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } };
  return (
    candidate.name === "NoSuchKey" ||
    candidate.name === "NotFound" ||
    candidate.Code === "NoSuchKey" ||
    candidate.$metadata?.httpStatusCode === 404
  );
};

// Private S3-compatible bucket (AWS S3 or MinIO) for models, posters, stills and listing
// media. Reads still go through the app's signed HMAC route so no bucket URL reaches the
// browser; on Vercel the SDK gets short-lived credentials through OIDC federation.
export const createS3FileStorage = ({
  bucket,
  region,
  secret,
  roleArn,
  endpoint,
  forcePathStyle = false,
  basePath = "/api/files",
  now = Date.now,
  client,
}: S3FileStorageOptions): FileStorage => {
  const s3 =
    client ??
    new S3Client({
      region,
      endpoint,
      forcePathStyle,
      credentials: roleArn ? awsCredentialsProvider({ roleArn }) : undefined,
    });

  const signatureFor = (key: string, exp: number): string =>
    createHmac("sha256", secret).update(`${key}:${exp}`).digest("base64url");

  return {
    put: async (key, data, contentType): Promise<StoredFile> => {
      assertSafeKey(key);
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: data,
          ContentType: contentType,
          CacheControl: "private, max-age=300",
        }),
      );
      return { key, sizeBytes: data.byteLength, contentType };
    },

    get: async (key): Promise<StoredFileContent | null> => {
      assertSafeKey(key);
      try {
        const result = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        if (!result.Body) return null;
        const data = await result.Body.transformToByteArray();
        const contentType = result.ContentType === "application/octet-stream" || !result.ContentType
          ? contentTypeForKey(key)
          : result.ContentType;
        return { data: new Uint8Array(data), contentType };
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    },

    size: async (key): Promise<number | null> => {
      assertSafeKey(key);
      try {
        const result = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return result.ContentLength ?? null;
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    },

    remove: async (key): Promise<void> => {
      assertSafeKey(key);
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (error) {
        if (!isMissing(error)) throw error;
      }
    },

    signRead: (key, ttlSeconds = 3600): SignedReadUrl => {
      assertSafeKey(key);
      const expiresAt = Math.floor(now() / 1000) + ttlSeconds;
      const sig = signatureFor(key, expiresAt);
      return { key, expiresAt, url: `${basePath}/${key}?exp=${expiresAt}&sig=${sig}` };
    },

    verifyRead: (key, exp, sig): boolean => {
      if (!exp || !sig || !/^\d+$/.test(exp)) return false;
      const expires = Number(exp);
      if (expires < Math.floor(now() / 1000)) return false;
      const expected = Buffer.from(signatureFor(key, expires));
      const supplied = Buffer.from(sig);
      return expected.length === supplied.length && timingSafeEqual(expected, supplied);
    },
  };
};

// Returns null when the S3 env is absent so local dev and tests keep using the disk adapter.
export const s3ConfigFromEnv = (): S3StorageConfig | null => {
  const bucket = process.env["S3_BUCKET_NAME"];
  const region = process.env["AWS_REGION"];
  if (!bucket || !region) return null;
  const roleArn = process.env["AWS_ROLE_ARN"];
  return roleArn ? { bucket, region, roleArn } : { bucket, region };
};

export type EnvFileStorageOptions = {
  root: string;
  secret: string;
  basePath?: string;
};

// Production uses the S3 bucket injected by the Vercel AWS integration; local dev, tests
// and the pipeline CLI use disk because the S3 env vars are absent there.
export const createEnvFileStorage = ({ root, secret, basePath = "/api/files" }: EnvFileStorageOptions): FileStorage => {
  const s3 = s3ConfigFromEnv();
  return s3
    ? createS3FileStorage({ ...s3, secret, basePath })
    : createLocalFileStorage({ root, secret, basePath });
};
