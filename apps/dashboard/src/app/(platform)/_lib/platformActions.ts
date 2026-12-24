"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { agencyStatusInputSchema, marketAdminInputSchema } from "@datum/contracts";
import { signOut } from "@/auth";
import { getCore } from "@/shared/lib/core";
import { requirePlatformUser } from "./platformData";
import type { PlatformActionState } from "./platformAction.types";

export const platformSignOutAction = async (): Promise<void> => {
  await signOut({ redirectTo: "/login" });
};

export const setAgencyStatusAction = async (formData: FormData): Promise<void> => {
  await requirePlatformUser();
  const agencyId = formData.get("agencyId");
  const parsed = agencyStatusInputSchema.safeParse({ status: formData.get("status") });
  if (typeof agencyId !== "string" || !parsed.success) {
    redirect("/agencies");
  }
  await getCore().platform.setAgencyStatus(agencyId, parsed.data.status);
  revalidatePath("/agencies");
  redirect("/agencies");
};

export const saveMarketAction = async (
  _previous: PlatformActionState,
  formData: FormData,
): Promise<PlatformActionState> => {
  await requirePlatformUser();
  const marketId = formData.get("marketId");
  if (typeof marketId !== "string" || marketId.length === 0) {
    return { ok: false, message: "The market is missing from the form." };
  }
  const parsed = marketAdminInputSchema.safeParse({
    currency: formData.get("currency"),
    currencyLabel: formData.get("currencyLabel"),
    currencyMinorUnits: formData.get("currencyMinorUnits"),
    defaultLocale: formData.get("defaultLocale"),
    direction: formData.get("direction"),
    enabledDealTypes: formData.getAll("enabledDealTypes"),
    mapProvider: formData.get("mapProvider") ?? "",
    isActive: formData.get("isActive") === "on",
    position: formData.get("position"),
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Check the market fields.";
    return { ok: false, message: first };
  }
  const saved = await getCore().platform.updateMarket(marketId, parsed.data);
  if (!saved) return { ok: false, message: "The market no longer exists." };
  revalidatePath("/markets");
  return { ok: true, message: "Market saved." };
};
