// Repo-wide rules from the proposal (section 5): arrows everywhere, `type` over
// `interface`. Applied to every TypeScript file in every workspace and app.
export const datumRules = {
  files: ["**/*.{ts,tsx,mts}"],
  rules: {
    "func-style": ["error", "expression", { allowArrowFunctions: true }],
    "@typescript-eslint/consistent-type-definitions": ["error", "type"],
    "@typescript-eslint/no-explicit-any": "error",
  },
};
