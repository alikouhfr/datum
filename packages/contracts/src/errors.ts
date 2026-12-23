// Shared error codes for the Prisma services and, later, the Java HTTP adapter.
// Closed list: the transport envelope is { code, message, details }. Phase 2 extends it
// with the validation cases once the schemas exist.
export const ERROR_CODES = [
  "VALIDATION_FAILED",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "MODEL_GATE_FAILED",
  "INTERNAL",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
