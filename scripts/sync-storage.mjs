import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { contentTypeForKey, createS3FileStorage, s3ConfigFromEnv } from "../packages/core/src/index.ts";

const root = process.argv[2] ?? join(import.meta.dir, "..", ".storage");
const s3 = s3ConfigFromEnv();
if (!s3) throw new Error("S3_BUCKET_NAME and AWS_REGION are required");
const storage = createS3FileStorage({ ...s3, secret: process.env.AUTH_SECRET ?? "sync-only" });

const walk = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "uploads" || entry.name === "tmp") continue;
      files.push(...(await walk(full)));
    } else if (!entry.name.endsWith(".tmp")) {
      files.push(full);
    }
  }
  return files;
};

const files = await walk(root);
let uploaded = 0;
let skipped = 0;
for (const file of files) {
  const key = relative(root, file).split("\\").join("/");
  const info = await stat(file);
  if ((await storage.size(key)) === info.size) {
    skipped += 1;
    continue;
  }
  const data = new Uint8Array(await readFile(file));
  await storage.put(key, data, contentTypeForKey(key));
  uploaded += 1;
  console.log(`put ${key} (${data.byteLength} B)`);
}
console.log(JSON.stringify({ root, s3: s3.bucket, uploaded, skipped }));
