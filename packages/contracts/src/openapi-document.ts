import { z } from "zod";
import { countrySchema } from "./country";
import { ERROR_CODES, errorEnvelopeSchema } from "./errors";
import { inquiryInputSchema } from "./inquiry";
import { propertyDtoSchema, propertyFiltersSchema } from "./property";

const jsonSchema = (schema: z.ZodType): Record<string, unknown> => {
  const result = z.toJSONSchema(schema, { target: "openapi-3.0" }) as Record<string, unknown>;
  delete result.$schema;
  return result;
};

// The document the Java team reads. Grows with the contracts; paths join when the
// HTTP adapter lands in Phase 9.
export const buildOpenApiDocument = () => ({
  openapi: "3.0.4",
  info: {
    title: "Datum contracts",
    version: "0.1.0",
    description:
      "Schemas shared by the Next server actions and the future Java HTTP adapter. Amounts are integer minor units serialised as decimal strings.",
  },
  paths: {},
  components: {
    schemas: {
      Country: jsonSchema(countrySchema),
      Property: jsonSchema(propertyDtoSchema),
      PropertyFilters: jsonSchema(propertyFiltersSchema),
      InquiryInput: jsonSchema(inquiryInputSchema),
      ErrorEnvelope: jsonSchema(errorEnvelopeSchema),
      ErrorCode: { type: "string", enum: [...ERROR_CODES] },
    },
  },
});
