import type { InquiryInput, InquiryStatus } from "@datum/contracts";
import type { InquiryInboxCounts, InquiryInboxRow, InquiryRepository } from "../ports/inquiry-repository";

export type InquirySubmitInput = InquiryInput & {
  propertyId: string;
  source?: string;
};

export type InquiryInbox = {
  rows: InquiryInboxRow[];
  counts: InquiryInboxCounts;
};

export type InquiryService = {
  submit: (input: InquirySubmitInput) => Promise<{ id: string }>;
  inbox: (agencyId: string, status?: InquiryStatus) => Promise<InquiryInbox>;
  inboxItem: (agencyId: string, id: string) => Promise<InquiryInboxRow | null>;
  setStatus: (agencyId: string, id: string, status: InquiryStatus) => Promise<boolean>;
  reply: (agencyId: string, id: string, replyNote: string) => Promise<boolean>;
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
  inbox: async (agencyId, status) => {
    const [rows, counts] = await Promise.all([
      repository.listByAgency(agencyId, status),
      repository.countsByAgency(agencyId),
    ]);
    return { rows, counts };
  },
  inboxItem: (agencyId, id) => repository.findForAgency(agencyId, id),
  setStatus: (agencyId, id, status) => repository.updateStatus(agencyId, id, status),
  reply: (agencyId, id, replyNote) => repository.reply(agencyId, id, replyNote),
});
