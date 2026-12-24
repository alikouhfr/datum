import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { contentTypeForKey, createLocalFileStorage } from "./local-file-storage";
import type { FileStorage } from "../ports/file-storage";

describe("local file storage adapter", () => {
  let root: string;
  let clock = 1_800_000_000_000;
  let storage: FileStorage;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "datum-storage-"));
    storage = createLocalFileStorage({ root, secret: "test-secret", now: () => clock });
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("puts, reads and sizes a GLB by key, creating directories", async () => {
    const bytes = new Uint8Array([103, 108, 84, 70, 1, 2, 3, 4]);
    const stored = await storage.put("models/D-1042/r3/model.glb", bytes, "model/gltf-binary");
    expect(stored).toEqual({ key: "models/D-1042/r3/model.glb", sizeBytes: 8, contentType: "model/gltf-binary" });
    expect(await storage.size("models/D-1042/r3/model.glb")).toBe(8);
    const content = await storage.get("models/D-1042/r3/model.glb");
    expect(content?.contentType).toBe("model/gltf-binary");
    expect(Array.from(content?.data ?? [])).toEqual(Array.from(bytes));
    expect(await storage.get("models/D-1042/r3/missing.glb")).toBeNull();
    expect(await storage.size("models/D-1042/r3/missing.glb")).toBeNull();
  });

  it("rejects keys that could escape the storage root", async () => {
    await expect(storage.put("../escape.glb", new Uint8Array([1]), "model/gltf-binary")).rejects.toThrow(/Unsafe storage key/);
    await expect(storage.get("/absolute/path.glb")).rejects.toThrow(/Unsafe storage key/);
    await expect(storage.get("models//double.glb")).rejects.toThrow(/Unsafe storage key/);
  });

  it("signs reads that verify for the same key and expiry and fail otherwise", () => {
    const signed = storage.signRead("models/D-1042/r3/poster.jpg", 600);
    const url = new URL(`http://x${signed.url}`);
    expect(signed.url.startsWith("/api/files/models/D-1042/r3/poster.jpg?")).toBe(true);
    expect(signed.expiresAt).toBe(Math.floor(clock / 1000) + 600);
    const exp = url.searchParams.get("exp");
    const sig = url.searchParams.get("sig");
    expect(storage.verifyRead("models/D-1042/r3/poster.jpg", exp, sig)).toBe(true);
    expect(storage.verifyRead("models/D-1042/r3/model.glb", exp, sig)).toBe(false);
    expect(storage.verifyRead("models/D-1042/r3/poster.jpg", exp, `${sig}x`)).toBe(false);
    expect(storage.verifyRead("models/D-1042/r3/poster.jpg", exp, null)).toBe(false);

    clock += 601_000;
    expect(storage.verifyRead("models/D-1042/r3/poster.jpg", exp, sig)).toBe(false);
  });

  it("maps known extensions to content types", () => {
    expect(contentTypeForKey("a/b/poster.jpg")).toBe("image/jpeg");
    expect(contentTypeForKey("a/b/model.glb")).toBe("model/gltf-binary");
    expect(contentTypeForKey("a/b/whatever.bin")).toBe("application/octet-stream");
  });
});
