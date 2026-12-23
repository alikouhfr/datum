import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { Pool } from "pg";

config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });

const result = await pool.query<{ version: string; database: string }>(
  "select version() as version, current_database() as database",
);

const row = result.rows[0];
if (!row) {
  throw new Error("ping returned no rows");
}

console.log(`connected: ${row.database} · ${row.version.split(" on ")[0]}`);
await pool.end();
