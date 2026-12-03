import { findClubBySlug, saveClubImage } from "@/modules/clubs";
import type { ClubReader, GroupPhotos } from "../application/ports";

export const clubsAdapter: ClubReader = { findBySlug: findClubBySlug };

export const groupPhotosAdapter: GroupPhotos = { save: saveClubImage };
