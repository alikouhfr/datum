export type InquiryFieldErrors = {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
};

export type InquiryFormState =
  | { status: "idle" }
  | { status: "error"; message?: string; fieldErrors?: InquiryFieldErrors }
  | { status: "success"; phone: string };

export const INITIAL_INQUIRY_STATE: InquiryFormState = { status: "idle" };
