"use server";

import { inquiryInputSchema } from "@datum/contracts";
import { getCore } from "@/shared/lib/core";
import type { InquiryFieldErrors, InquiryFormState } from "./inquiryAction.types";

type FieldKey = keyof InquiryFieldErrors;

const fieldErrorsFrom = (issues: Array<{ path: PropertyKey[]; message: string }>): InquiryFieldErrors => {
  const errors: InquiryFieldErrors = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if ((key === "name" || key === "phone" || key === "email" || key === "message") && errors[key as FieldKey] === undefined) {
      errors[key as FieldKey] = issue.message;
    }
  }
  return errors;
};

// Server action for the property page form. The listing is resolved from the market
// code + ref on the server, so the client never picks the row an inquiry attaches to.
export const submitInquiry = async (_prev: InquiryFormState, formData: FormData): Promise<InquiryFormState> => {
  const code = String(formData.get("country") ?? "");
  const ref = String(formData.get("ref") ?? "");
  if (!code || !ref) {
    return { status: "error", message: "This form could not be submitted. Reload the page and try again." };
  }

  const parsed = inquiryInputSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    message: formData.get("message") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  const core = getCore();
  const market = await core.country.getMarket(code);
  const property = market ? await core.property.getByRef(market.id, ref) : null;
  if (!property) {
    return { status: "error", message: "This listing is no longer available." };
  }

  try {
    await core.inquiry.submit({ propertyId: property.id, ...parsed.data, source: "property page" });
  } catch {
    return { status: "error", message: "The inquiry could not be saved. Try again in a moment." };
  }
  return { status: "success", phone: parsed.data.phone };
};
