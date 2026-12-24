import { z } from "zod";

export const MODEL_FALLBACK_RULES = ["STILLS_PDF", "PDF_ONLY", "HIDE"] as const;
export const MODEL_VIEW_PRESETS = ["exterior", "street", "plan"] as const;

export type ModelFallbackRule = (typeof MODEL_FALLBACK_RULES)[number];
export type ModelViewPreset = (typeof MODEL_VIEW_PRESETS)[number];

export const modelSettingsInputSchema = z.object({
  defaultPreset: z.enum(MODEL_VIEW_PRESETS),
  fallbackRule: z.enum(MODEL_FALLBACK_RULES),
});
export type ModelSettingsInput = z.infer<typeof modelSettingsInputSchema>;

export const modelLevelLabelSchema = z
  .string()
  .trim()
  .min(1, "Each storey needs a label.")
  .max(80, "Keep the storey label under 80 characters.");

export const modelLabelsInputSchema = z.object({
  labels: z
    .array(z.object({ levelIndex: z.number().int().min(1), storeyLabel: modelLevelLabelSchema }))
    .min(1, "The model has no levels to label."),
});
export type ModelLabelsInput = z.infer<typeof modelLabelsInputSchema>;
