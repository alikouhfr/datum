import type { InquiryStatus } from "@datum/contracts";
import type { Db } from "@datum/db";
import type { InquiryInboxCounts, InquiryInboxRow, InquiryRepository } from "../ports/inquiry-repository";

const inboxRow = {
  id: true,
  status: true,
  name: true,
  phone: true,
  email: true,
  message: true,
  source: true,
  replyNote: true,
  repliedAt: true,
  createdAt: true,
  property: { select: { ref: true, streetAddress: true, district: { select: { name: true } } } },
} as const;

const toRow = (row: {
  id: string;
  status: InquiryStatus;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  source: string | null;
  replyNote: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  property: { ref: string; streetAddress: string; district: { name: string } | null };
}): InquiryInboxRow => ({
  id: row.id,
  propertyRef: row.property.ref,
  streetAddress: row.property.streetAddress,
  districtName: row.property.district?.name ?? "",
  status: row.status,
  name: row.name,
  phone: row.phone,
  email: row.email,
  message: row.message,
  source: row.source,
  replyNote: row.replyNote,
  repliedAt: row.repliedAt,
  createdAt: row.createdAt,
});

// Every query is scoped by the listing agency (property.agencyId); a foreign inquiry id
// behaves exactly like an unknown id.
export const createPrismaInquiryRepository = (db: Db): InquiryRepository => ({
  create: async (input) => {
    const row = await db.inquiry.create({
      data: {
        propertyId: input.propertyId,
        name: input.name,
        phone: input.phone,
        email: input.email,
        message: input.message,
        status: "NEW",
        source: input.source,
      },
      select: { id: true },
    });
    return { id: row.id };
  },

  listByAgency: async (agencyId, status) => {
    const rows = await db.inquiry.findMany({
      where: { ...(status ? { status } : {}), property: { agencyId, deletedAt: null } },
      select: inboxRow,
      orderBy: [{ createdAt: "desc" }],
    });
    return rows.map(toRow);
  },

  countsByAgency: async (agencyId) => {
    const grouped = await db.inquiry.groupBy({
      by: ["status"],
      where: { property: { agencyId, deletedAt: null } },
      _count: { _all: true },
    });
    const counts: InquiryInboxCounts = { ALL: 0, NEW: 0, OPENED: 0, REPLIED: 0, CLOSED: 0, SPAM: 0 };
    for (const entry of grouped) {
      counts[entry.status] = entry._count._all;
      counts.ALL += entry._count._all;
    }
    return counts;
  },

  findForAgency: async (agencyId, id) => {
    const row = await db.inquiry.findFirst({
      where: { id, property: { agencyId, deletedAt: null } },
      select: inboxRow,
    });
    return row ? toRow(row) : null;
  },

  updateStatus: async (agencyId, id, status) => {
    const result = await db.inquiry.updateMany({
      where: { id, property: { agencyId, deletedAt: null } },
      data: { status },
    });
    return result.count > 0;
  },

  reply: async (agencyId, id, replyNote) => {
    const result = await db.inquiry.updateMany({
      where: { id, property: { agencyId, deletedAt: null } },
      data: { replyNote, repliedAt: new Date(), status: "REPLIED" },
    });
    return result.count > 0;
  },
});
