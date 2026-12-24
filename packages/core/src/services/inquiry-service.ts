import type { InquiryInput } from "@datum/contracts";
import type { InquiryRepository } from "../ports/inquiry-repository";

export type InquirySubmitInput = InquiryInput & {
  propertyId: string;
  source?: string;
};

export type InquiryService = {
  submit: (input: InquirySubmitInput) => Promise<{ id: string }>;
};

export const createInquiryService = (repository: InquiryRepository): InquiryService => ({
  submit: (input) =>
    repository.create({
      propertyId: input.propertyId,
      name: input.name,
      phone: input.phone,
      email: input.email ? input.email : null,
      message: input.message,
      source: input.source ?? "property page",
    }),
});
