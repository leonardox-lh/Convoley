import { listCommunities, saveClubImage, serviceFeeFor } from "@/modules/clubs";
import type { ClubCommunities, PlanImages, ServiceFees } from "../application/ports";

export const clubCommunitiesAdapter: ClubCommunities = {
  idsOf: async (clubSlug) => (await listCommunities(clubSlug)).map((community) => community.id),
};
export const serviceFeesAdapter: ServiceFees = { forCharge: serviceFeeFor };
export const planImagesAdapter: PlanImages = { save: saveClubImage };
