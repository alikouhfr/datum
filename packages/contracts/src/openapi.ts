import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildOpenApiDocument } from "./openapi-document";

const target = fileURLToPath(new URL("../openapi.json", import.meta.url));
const document = buildOpenApiDocument();
writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
const schemas = Object.keys(document.components.schemas);
console.log(`wrote ${target} (${schemas.length} schemas: ${schemas.join(", ")})`);
