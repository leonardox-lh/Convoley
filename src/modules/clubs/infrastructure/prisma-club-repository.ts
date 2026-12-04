import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { ClubRepository } from "../application/ports";
import { defaultLevelRows } from "../domain/community";
import { ClubAlreadyOwnedError, ClubSlugTakenError } from "../domain/errors";

const UNIQUE_VIOLATION = "P2002";

export function prismaClubRepository(db: PrismaClient): ClubRepository {
  const ownsClub = async (userId: string) =>
    (await db.club.count({ where: { ownerUserId: userId } })) > 0;
  const isUniqueViolation = (error: unknown) =>
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_VIOLATION;

  return {
    async createWithAdmin({ slug, profile, logoKey, adminUserId }) {
      try {
        // A link left behind by another club's rename now belongs to the club with that name.
        await db.clubSlugRedirect.deleteMany({ where: { slug } });
        // One nested write: the club never exists without its admin.
        await db.club.create({
          data: {
            slug,
            ownerUserId: adminUserId,
            logoKey,
            ...profile,
            members: { create: { userId: adminUserId, role: "admin" } },
            communities: { create: defaultLevelRows(new Date()) },
          },
        });
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        // Two unique columns: the owner one wins when this user's other club got there first.
        if (await ownsClub(adminUserId)) throw new ClubAlreadyOwnedError(adminUserId);
        throw new ClubSlugTakenError(slug);
      }
    },

    ownsClub,

    async findProfile(slug) {
      return db.club.findUnique({
        where: { slug },
        select: {
          slug: true,
          name: true,
          description: true,
          logoKey: true,
          primaryColor: true,
          secondaryColor: true,
          instagramUrl: true,
          tiktokUrl: true,
          whatsappUrl: true,
          contactPhone: true,
          isListed: true,
        },
      });
    },

    async updateProfile(slug, changes) {
      const newSlug = changes.slug;
      if (!newSlug || newSlug === slug) {
        await db.club.update({ where: { slug }, data: changes });
        return;
      }
      try {
        await db.$transaction(async (tx) => {
          const club = await tx.club.update({ where: { slug }, data: changes });
          await tx.clubSlugRedirect.deleteMany({ where: { slug: newSlug } });
          await tx.clubSlugRedirect.create({ data: { slug, clubId: club.id } });
        });
      } catch (error) {
        if (isUniqueViolation(error)) throw new ClubSlugTakenError(newSlug);
        throw error;
      }
    },

    async findRenamedSlug(oldSlug) {
      const redirect = await db.clubSlugRedirect.findUnique({
        where: { slug: oldSlug },
        select: { club: { select: { slug: true } } },
      });
      return redirect?.club.slug ?? null;
    },
  };
}
