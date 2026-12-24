-- Phase 7: phone OTP challenges for client accounts
CREATE TABLE "phone_otps" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "phone" VARCHAR(20) NOT NULL,
  "codeHash" VARCHAR(120) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "consumedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "phone_otps_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "phone_otps_phone_expiresAt_idx" ON "phone_otps"("phone", "expiresAt");
