import type { Db } from "@datum/db";
import type { InquiryRepository } from "../ports/inquiry-repository";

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
});
