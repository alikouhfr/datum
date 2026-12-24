"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  listingBasicsInputSchema,
  listingLocationInputSchema,
  listingPricingInputSchema,
  listingSpecsInputSchema,
} from "@datum/contracts";
import { getCore } from "@/shared/lib/core";
import { requireWorkspace } from "../../_lib/workspaceData";
import {
  actionError,
  fieldText,
  parseAmountField,
  zodFieldErrors,
} from "./formData";
import type { ListingActionState } from "./listingAction.types";

export const createListingAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace, user } = await requireWorkspace();

  const basics = listingBasicsInputSchema.safeParse({
    streetAddress: fieldText(formData, "streetAddress"),
    neighborhood: fieldText(formData, "neighborhood"),
    unitLabel: "",
    postalCode: "",
    dealType: fieldText(formData, "dealType"),
  });
  if (!basics.success) return zodFieldErrors(basics.error);

  const specs = listingSpecsInputSchema.safeParse({
    areaM2: fieldText(formData, "areaM2"),
    bedrooms: fieldText(formData, "bedrooms"),
    bathrooms: fieldText(formData, "bathrooms"),
    floor: "",
    floorsTotal: "",
    builtYear: "",
    parking: "0",
    storage: "0",
    facing: "",
  });
  if (!specs.success) return zodFieldErrors(specs.error);

  const districtId = fieldText(formData, "districtId");
  if (!districtId) {
    return { ok: false, message: "Choose a district.", fieldErrors: { districtId: "Choose a district." } };
  }

  let ref: string;
  try {
    const created = await getCore().workspace.createDraft(workspace.agencyId, user.id, {
      ...basics.data,
      districtId,
      areaM2: specs.data.areaM2,
      bedrooms: specs.data.bedrooms,
      bathrooms: specs.data.bathrooms,
    });
    ref = created.ref;
  } catch (error) {
    return actionError(error instanceof Error ? error.message : "The listing could not be created.");
  }

  revalidatePath("/inventory");
  redirect(`/listings/${ref}?step=basics&saved=1`);
};

export const saveBasicsAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const parsed = listingBasicsInputSchema.safeParse({
    streetAddress: fieldText(formData, "streetAddress"),
    neighborhood: fieldText(formData, "neighborhood"),
    unitLabel: fieldText(formData, "unitLabel"),
    postalCode: fieldText(formData, "postalCode"),
    dealType: fieldText(formData, "dealType"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const saved = await getCore().workspace.saveBasics(workspace.agencyId, ref, parsed.data);
  if (!saved) return actionError("This listing is not in your agency any more.");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=basics&saved=1`);
};

export const saveLocationAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const parsed = listingLocationInputSchema.safeParse({
    districtId: fieldText(formData, "districtId"),
    latitude: fieldText(formData, "latitude"),
    longitude: fieldText(formData, "longitude"),
    pinAccuracy: fieldText(formData, "pinAccuracy"),
    metroName: fieldText(formData, "metroName"),
    metroWalkMin: fieldText(formData, "metroWalkMin"),
    metroDistanceM: fieldText(formData, "metroDistanceM"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const saved = await getCore().workspace.saveLocation(workspace.agencyId, ref, parsed.data);
  if (!saved) return actionError("This listing is not in your agency any more.");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=location&saved=1`);
};

export const saveSpecsAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const parsed = listingSpecsInputSchema.safeParse({
    areaM2: fieldText(formData, "areaM2"),
    bedrooms: fieldText(formData, "bedrooms"),
    bathrooms: fieldText(formData, "bathrooms"),
    floor: fieldText(formData, "floor"),
    floorsTotal: fieldText(formData, "floorsTotal"),
    builtYear: fieldText(formData, "builtYear"),
    parking: fieldText(formData, "parking"),
    storage: fieldText(formData, "storage"),
    facing: fieldText(formData, "facing"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const saved = await getCore().workspace.saveSpecs(workspace.agencyId, ref, parsed.data);
  if (!saved) return actionError("This listing is not in your agency any more.");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=specs&saved=1`);
};

export const savePricingAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const minorUnits = workspace.currencyMinorUnits;

  const price = parseAmountField(fieldText(formData, "priceAmount"), minorUnits);
  const deposit = parseAmountField(fieldText(formData, "depositAmount"), minorUnits);
  const rent = parseAmountField(fieldText(formData, "rentAmount"), minorUnits);
  const service = parseAmountField(fieldText(formData, "serviceChargeAmount"), minorUnits);
  const amountError = "Enter an amount like 17,800,000 (digits only, or leave it empty).";
  const fieldErrors: Record<string, string> = {};
  if (price.invalid) fieldErrors["priceAmount"] = amountError;
  if (deposit.invalid) fieldErrors["depositAmount"] = amountError;
  if (rent.invalid) fieldErrors["rentAmount"] = amountError;
  if (service.invalid) fieldErrors["serviceChargeAmount"] = amountError;
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: Object.values(fieldErrors)[0] ?? amountError, fieldErrors };
  }

  const exchangeRaw = fieldText(formData, "exchangeNote").trim();
  const parsed = listingPricingInputSchema.safeParse({
    dealType: fieldText(formData, "dealType"),
    priceAmount: price.value,
    depositAmount: deposit.value,
    rentAmount: rent.value,
    serviceChargeAmount: service.value,
    exchangeNote: exchangeRaw.length > 0 ? exchangeRaw : null,
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const saved = await getCore().workspace.savePricing(workspace.agencyId, ref, parsed.data);
  if (!saved) return actionError("This listing is not in your agency any more.");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=pricing&saved=1`);
};

export const uploadMediaAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const kindRaw = fieldText(formData, "kind");
  const kind = kindRaw === "FLOOR_PLAN" ? "FLOOR_PLAN" : "PHOTO";
  const alt = fieldText(formData, "alt");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose an image file (JPEG, PNG or WebP).", fieldErrors: { file: "Choose an image file." } };
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const result = await getCore().workspace.addMedia(workspace.agencyId, ref, {
    kind,
    fileName: file.name,
    mimeType: file.type,
    alt: alt.length > 0 ? alt : null,
    data,
  });
  if (!result.ok) return actionError(result.message);
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=media&saved=media`);
};

export const removeMediaAction = async (formData: FormData): Promise<void> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const mediaId = fieldText(formData, "mediaId");
  await getCore().workspace.removeMedia(workspace.agencyId, ref, mediaId);
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=media`);
};

export const publishListingAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const result = await getCore().workspace.publish(workspace.agencyId, ref);
  if (result.notFound) return actionError("This listing is not in your agency any more.");
  if (!result.ok) {
    const blocked = result.checks.filter((check) => !check.ok).map((check) => check.label);
    return actionError(blocked.length > 0 ? `Still blocked: ${blocked.join(", ")}.` : "The listing could not be published. Try again.");
  }
  revalidatePath("/inventory");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=publish&published=1`);
};
