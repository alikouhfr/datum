import type { InquiryStatus } from "@datum/contracts";

export type InquiryCreateInput = {
  propertyId: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  source: string;
};

export type InquiryInboxRow = {
  id: string;
  propertyRef: string;
  streetAddress: string;
  districtName: string;
  status: InquiryStatus;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  source: string | null;
  replyNote: string | null;
  repliedAt: Date | null;
  createdAt: Date;
};

export type InquiryInboxCounts = Record<InquiryStatus | "ALL", number>;

export type InquiryRepository = {
  create: (input: InquiryCreateInput) => Promise<{ id: string }>;
  listByAgency: (agencyId: string, status?: InquiryStatus) => Promise<InquiryInboxRow[]>;
  countsByAgency: (agencyId: string) => Promise<InquiryInboxCounts>;
  findForAgency: (agencyId: string, id: string) => Promise<InquiryInboxRow | null>;
  updateStatus: (agencyId: string, id: string, status: InquiryStatus) => Promise<boolean>;
  reply: (agencyId: string, id: string, replyNote: string) => Promise<boolean>;
};
