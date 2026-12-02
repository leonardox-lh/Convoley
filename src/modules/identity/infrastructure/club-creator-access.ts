import type { PrismaClient } from "@/generated/prisma/client";

const normalize = (email: string) => email.trim().toLowerCase();

/** Invite-only club creation: the platform admin approves emails, before or after they sign in. */
export function prismaClubCreatorAccess(db: PrismaClient) {
  return {
    list: () =>
      db.clubCreatorAccess.findMany({
        orderBy: { createdAt: "desc" },
        select: { email: true, createdAt: true },
      }),
    allow: async (email: string) => {
      await db.clubCreatorAccess.upsert({
        where: { email: normalize(email) },
        create: { email: normalize(email) },
        update: {},
      });
    },
    revoke: async (email: string) => {
      await db.clubCreatorAccess.deleteMany({ where: { email: normalize(email) } });
    },
    async isAllowed(userId: string): Promise<boolean> {
      const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
      if (!user?.email) return false;
      const access = await db.clubCreatorAccess.findUnique({
        where: { email: normalize(user.email) },
      });
      return access !== null;
    },
  };
}
