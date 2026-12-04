import type { PrismaClient } from "@/generated/prisma/client";
import { clubLogoPath } from "@/modules/clubs";
import type { VenueBook } from "../application/ports";

const photoUrl = (photoKey: string | null) => (photoKey ? clubLogoPath(photoKey) : null);

export function prismaVenueBook(db: PrismaClient): VenueBook {
  return {
    async remember(clubId, { name, mapsUrl }) {
      const venueName = name.trim();
      const lastUsedAt = new Date();
      await db.venue.upsert({
        where: { clubId_name: { clubId, name: venueName } },
        create: { clubId, name: venueName, mapsUrl, lastUsedAt },
        // An event saved without a link doesn't erase the one the list already has.
        update: { lastUsedAt, ...(mapsUrl ? { mapsUrl } : {}) },
      });
    },
    async listInClub(clubId) {
      const rows = await db.venue.findMany({
        where: { clubId },
        orderBy: { lastUsedAt: "desc" },
        select: { id: true, name: true, mapsUrl: true, photoKey: true },
      });
      return rows.map(({ photoKey, ...venue }) => ({ ...venue, photoUrl: photoUrl(photoKey) }));
    },
    async remove(clubId, venueId) {
      await db.venue.deleteMany({ where: { id: venueId, clubId } });
    },
    async setPhotoKey(clubId, venueId, photoKey) {
      const { count } = await db.venue.updateMany({
        where: { id: venueId, clubId },
        data: { photoKey },
      });
      return count > 0;
    },
    async findPhotoUrl(clubId, name) {
      const venue = await db.venue.findUnique({
        where: { clubId_name: { clubId, name } },
        select: { photoKey: true },
      });
      return photoUrl(venue?.photoKey ?? null);
    },
  };
}
