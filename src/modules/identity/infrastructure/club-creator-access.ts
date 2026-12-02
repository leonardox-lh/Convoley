import type { PrismaClient } from "@/generated/prisma/client";

const normalize = (email: string) => email.trim().toLowerCase();
const SEARCH_LIMIT = 10;

/** Invite-only club creation: the platform admin approves emails and the trial each one gets. */
export function prismaClubCreatorAccess(db: PrismaClient) {
  async function trialDaysFor(userId: string): Promise<number | null> {
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user?.email) return null;
    const access = await db.clubCreatorAccess.findUnique({
      where: { email: normalize(user.email) },
      select: { trialDays: true },
    });
    return access?.trialDays ?? null;
  }

  return {
    list: () =>
      db.clubCreatorAccess.findMany({
        orderBy: { createdAt: "desc" },
        select: { email: true, trialDays: true, createdAt: true },
      }),
    allow: async (email: string, trialDays: number) => {
      await db.clubCreatorAccess.upsert({
        where: { email: normalize(email) },
        create: { email: normalize(email), trialDays },
        update: { trialDays },
      });
    },
    revoke: async (email: string) => {
      await db.clubCreatorAccess.deleteMany({ where: { email: normalize(email) } });
    },
    /** Null when the user has no approval. */
    trialDaysFor,
    /** Accounts whose email contains the text, for the admin to pick one. */
    async searchUsers(text: string) {
      const users = await db.user.findMany({
        where: { email: { contains: text.trim(), mode: "insensitive" } },
        orderBy: { email: "asc" },
        take: SEARCH_LIMIT,
        select: { email: true, name: true },
      });
      const emails = users.flatMap((user) => (user.email ? [normalize(user.email)] : []));
      const approved = new Set(
        (
          await db.clubCreatorAccess.findMany({
            where: { email: { in: emails } },
            select: { email: true },
          })
        ).map((access) => access.email),
      );
      return users.flatMap((user) =>
        user.email
          ? [{ email: user.email, name: user.name, hasAccess: approved.has(normalize(user.email)) }]
          : [],
      );
    },
  };
}
