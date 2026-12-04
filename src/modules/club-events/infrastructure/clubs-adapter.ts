import { saveClubImage } from "@/modules/clubs";
import type { PosterImages } from "../application/ports";

export const posterImagesAdapter: PosterImages = { save: saveClubImage };
