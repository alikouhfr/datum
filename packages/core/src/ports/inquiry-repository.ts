export type InquiryCreateInput = {
  propertyId: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  source: string;
};

export type InquiryRepository = {
  create: (input: InquiryCreateInput) => Promise<{ id: string }>;
};
