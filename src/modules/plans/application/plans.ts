import { PlanNotFoundError } from "../domain/errors";
import { validatePlan, type PlanInput } from "../domain/plan";
import type { ClubCommunities, PlanImage, PlanImages, PlanRepository } from "./ports";

type Club = { id: string; slug: string };

/** HU-26: the organizer creates a plan, valid in some of the club's communities, maybe with a photo. */
export function makeCreatePlan(deps: {
  plans: PlanRepository;
  communities: ClubCommunities;
  images: PlanImages;
}) {
  return async (input: { club: Club; plan: PlanInput; image?: PlanImage }) => {
    // Validated before uploading so a rejected plan leaves no orphan photo behind.
    const plan = validatePlan(input.plan, await deps.communities.idsOf(input.club.slug));
    const imageKey = input.image ? await deps.images.save(input.club.slug, input.image) : null;
    return deps.plans.create(input.club.id, plan, imageKey);
  };
}

async function requirePlan(plans: PlanRepository, clubId: string, planId: string) {
  const plan = await plans.find(planId);
  if (!plan || plan.clubId !== clubId) throw new PlanNotFoundError(planId);
  return plan;
}

/**
 * The organizer edits a plan's terms and communities. Active purchases keep the dates and expiry
 * they were activated with; the communities are read live, so they change for every buyer.
 */
export function makeUpdatePlan(deps: { plans: PlanRepository; communities: ClubCommunities }) {
  return async (input: { club: Club; planId: string; plan: PlanInput }) => {
    const stored = await requirePlan(deps.plans, input.club.id, input.planId);
    const plan = validatePlan(input.plan, await deps.communities.idsOf(input.club.slug));
    await deps.plans.update(stored.id, plan);
  };
}

/** Offers or withdraws a plan. */
export function makeSetPlanActive(deps: { plans: PlanRepository }) {
  return async (input: { clubId: string; planId: string; isActive: boolean }) => {
    const plan = await requirePlan(deps.plans, input.clubId, input.planId);
    await deps.plans.setActive(plan.id, input.isActive);
  };
}

/** The photo is the one part of a plan that changes: replaced, or removed with `image: null`. */
export function makeSetPlanImage(deps: { plans: PlanRepository; images: PlanImages }) {
  return async (input: { club: Club; planId: string; image: PlanImage | null }) => {
    const plan = await requirePlan(deps.plans, input.club.id, input.planId);
    const imageKey = input.image ? await deps.images.save(input.club.slug, input.image) : null;
    await deps.plans.setImageKey(plan.id, imageKey);
  };
}
