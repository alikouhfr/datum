"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  listingBasicsInputSchema,
  listingLocationInputSchema,
  listingPricingInputSchema,
  listingSpecsInputSchema,
  modelLabelsInputSchema,
  modelSettingsInputSchema,
} from "@datum/contracts";
import { createRateLimiter } from "@datum/core";
import type { RateLimiter } from "@datum/core";
import { getCore } from "@/shared/lib/core";
import { getStorage, storagePathFor } from "@/shared/lib/storage";
import { requireWorkspace } from "../../_lib/workspaceData";
import { runModelProcess } from "./modelProcess";
import {
  actionError,
  fieldText,
  parseAmountField,
  zodFieldErrors,
} from "./formData";
import type { ListingActionState } from "./listingAction.types";

type UploadLimitStore = typeof globalThis & {
  __datumUploadLimiters?: { media: RateLimiter; model: RateLimiter };
};
const uploadLimiters = ((globalThis as UploadLimitStore).__datumUploadLimiters ??= {
  media: createRateLimiter({ windowMs: 10 * 60_000, max: 20 }),
  model: createRateLimiter({ windowMs: 10 * 60_000, max: 5 }),
});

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
  if (!uploadLimiters.media.take(workspace.agencyId)) {
    return actionError("Too many media uploads in a short time. Wait ten minutes and try again.");
  }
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

export const uploadModelAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  if (!uploadLimiters.model.take(workspace.agencyId)) {
    return actionError("Too many model uploads in a short time. Wait ten minutes and try again.");
  }
  const ref = fieldText(formData, "ref").toUpperCase();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a .glb file.", fieldErrors: { file: "Choose a .glb file." } };
  }
  if (!/\.glb$/i.test(file.name)) {
    return { ok: false, message: "The 3D model must be a binary .glb file.", fieldErrors: { file: "Only .glb files are accepted." } };
  }
  if (file.size > 16_000_000) {
    return { ok: false, message: "Model files must be 16 MB or smaller.", fieldErrors: { file: "The file is too large." } };
  }

  const core = getCore();
  const before = await core.workspace.editor(workspace.agencyId, ref);
  if (!before) return actionError("This listing is not in your agency any more.");
  const replace = before.modelDetail != null;
  const data = new Uint8Array(await file.arrayBuffer());
  const storage = getStorage();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uploadKey = `uploads/${ref}/${randomUUID()}-${safeName}`;

  await storage.put(uploadKey, data, "model/gltf-binary");
  let detail = "";
  try {
    const outcome = await runModelProcess(storagePathFor(uploadKey), ref, replace);
    detail = outcome.detail;
  } finally {
    await storage.remove(uploadKey);
  }

  const after = await core.workspace.editor(workspace.agencyId, ref);
  const processedNow =
    after?.modelDetail?.processedAt != null &&
    after.modelDetail.processedAt.getTime() !== before.modelDetail?.processedAt?.getTime();
  const changed =
    after != null &&
    (after.modelStatus === "READY" ||
      (after.modelStatus === "FAILED" &&
        (processedNow || before.modelStatus !== "FAILED" || after.modelDetail?.fileName !== before.modelFileName)));
  if (!changed || !after) {
    return actionError(
      after?.modelStatus === "FAILED"
        ? (after.modelDetail?.failureReason ?? "The model failed validation.")
        : `The pipeline did not finish (${detail || "no output"}). Check that bun and Chrome are available on the server.`,
    );
  }
  revalidatePath(`/listings/${ref}`);
  revalidatePath("/");
  redirect(`/listings/${ref}?step=model&saved=model`);
};

export const saveModelLabelsAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const core = getCore();
  const record = await core.workspace.editor(workspace.agencyId, ref);
  if (!record?.modelDetail) return actionError("This listing has no model on file.");
  const labels = record.modelDetail.levels.map((level) => ({
    levelIndex: level.levelIndex,
    storeyLabel: fieldText(formData, `label-${level.levelIndex}`),
  }));
  const parsed = modelLabelsInputSchema.safeParse({ labels });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const saved = await core.workspace.saveModelLabels(workspace.agencyId, ref, parsed.data.labels);
  if (!saved) return actionError("The model levels could not be saved.");
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=model&saved=model`);
};

export const saveModelSettingsAction = async (
  _previous: ListingActionState,
  formData: FormData,
): Promise<ListingActionState> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  const parsed = modelSettingsInputSchema.safeParse({
    defaultPreset: fieldText(formData, "defaultPreset"),
    fallbackRule: fieldText(formData, "fallbackRule"),
  });
  if (!parsed.success) return zodFieldErrors(parsed.error);
  const result = await getCore().workspace.saveModelSettings(workspace.agencyId, ref, parsed.data);
  if (!result.ok) {
    return actionError(result.notFound ? "This listing is not in your agency any more." : "This listing has no model on file.");
  }
  revalidatePath(`/listings/${ref}`);
  redirect(`/listings/${ref}?step=model&saved=model`);
};

export const removeModelAction = async (formData: FormData): Promise<void> => {
  const { workspace } = await requireWorkspace();
  const ref = fieldText(formData, "ref").toUpperCase();
  await getCore().workspace.removeModel(workspace.agencyId, ref);
  revalidatePath(`/listings/${ref}`);
  revalidatePath("/");
  redirect(`/listings/${ref}?step=model&removed=1`);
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
