import type { PrismaClient } from "@/generated/prisma/client";
import { currentLimaMonth, limaMonthRange } from "@/lib/lima-time";
import type { EventQuota } from "../application/ports";
import { monthlyEventLimit } from "./billing-adapter";

/** HU-50: events created in the current Lima calendar month (any status), against the plan's limit. */
export function prismaEventQuota(db: PrismaClient): EventQuota {
  return {
    async usage(clubId, at) {
      const { from, to } = limaMonthRange(currentLimaMonth(at));
      const [used, limit] = await Promise.all([
        db.event.count({ where: { clubId, createdAt: { gte: from, lt: to } } }),
        monthlyEventLimit(clubId),
      ]);
      return { used, limit };
    },
  };
}
