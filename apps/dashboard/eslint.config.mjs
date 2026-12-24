import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { datumRules } from "@datum/config/eslint-rules";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  datumRules,
  {
    files: ["src/types/next-auth.d.ts"],
    rules: { "@typescript-eslint/consistent-type-definitions": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "public/maplibre/**",
  ]),
]);

export default eslintConfig;
