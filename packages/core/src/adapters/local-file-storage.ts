import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import type { FileStorage, SignedReadUrl, StoredFileContent } from "../ports/file-storage";
import type { StoredFile } from "../ports/file-storage";

export type LocalFileStorageOptions = {
  root: string;
  secret: string;
  basePath?: string;
  now?: () => number;
};

const CONTENT_TYPES: Record<string, string> = {
  ".glb": "model/gltf-binary",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export const contentTypeForKey = (key: string): string =>
  CONTENT_TYPES[extname(key).toLowerCase()] ?? "application/octet-stream";

const assertSafeKey = (key: string): void => {
  if (key.startsWith("/") || key.includes("\\") || key.split("/").some((part) => part === "" || part === "." || part === "..")) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
};

// Local disk adapter under .storage/ for development and single-host deploys. Keys are
// relative paths; writes land through a temp file + rename so readers never see half a file.
export const createLocalFileStorage = ({
  root,
  secret,
  basePath = "/api/files",
  now = Date.now,
}: LocalFileStorageOptions): FileStorage => {
  const rootDir = resolve(root);

  const filePathFor = (key: string): string => {
    assertSafeKey(key);
    const target = resolve(rootDir, key);
    if (!target.startsWith(rootDir + sep)) throw new Error(`Storage key escapes the root: ${key}`);
    return target;
  };

  const signatureFor = (key: string, exp: number): string =>
    createHmac("sha256", secret).update(`${key}:${exp}`).digest("base64url");

  return {
    put: async (key, data, contentType): Promise<StoredFile> => {
      const target = filePathFor(key);
      await mkdir(dirname(target), { recursive: true });
      const temp = `${target}.${process.pid}.tmp`;
      await writeFile(temp, data);
      await rename(temp, target);
      return { key, sizeBytes: data.byteLength, contentType };
    },

    get: async (key): Promise<StoredFileContent | null> => {
      try {
        const data = await readFile(filePathFor(key));
        return { data: new Uint8Array(data), contentType: contentTypeForKey(key) };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },

    size: async (key): Promise<number | null> => {
      try {
        return (await stat(filePathFor(key))).size;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },

    remove: async (key): Promise<void> => {
      try {
        await unlink(filePathFor(key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    },

    signRead: (key, ttlSeconds = 3600): SignedReadUrl => {
      const expiresAt = Math.floor(now() / 1000) + ttlSeconds;
      const sig = signatureFor(key, expiresAt);
      return {
        key,
        expiresAt,
        url: `${basePath}/${key}?exp=${expiresAt}&sig=${sig}`,
      };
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
