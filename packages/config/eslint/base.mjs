import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { datumRules } from "./rules.mjs";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "src/generated/**", ".next/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  datumRules,
);
