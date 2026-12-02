import { describe, expect, it } from "vitest";
import { TRIAL_DAYS } from "../domain/subscription";
import type { SubscriptionRepository } from "./ports";
import { makeStartTrial } from "./subscriptions";

const NOW = new Date("2026-12-01T12:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

function startTrialRecordingEnd() {
  const ends: Date[] = [];
  const subscriptions = {
    ensure: async (_clubId: string, trialEndsAt: Date) => {
      ends.push(trialEndsAt);
      return {} as never;
    },
  } as unknown as SubscriptionRepository;
  return { startTrial: makeStartTrial({ subscriptions, now: () => NOW }), ends };
}

describe("startTrial: prueba gratis del club nuevo", () => {
  it(`por defecto dura ${TRIAL_DAYS} días`, async () => {
    const { startTrial, ends } = startTrialRecordingEnd();
    await startTrial("club-1");
    expect(ends[0].getTime() - NOW.getTime()).toBe(TRIAL_DAYS * DAY_MS);
  });

  it("usa los días que dio el admin de la plataforma al aprobarlo", async () => {
    const { startTrial, ends } = startTrialRecordingEnd();
    await startTrial("club-1", 30);
    expect(ends[0].getTime() - NOW.getTime()).toBe(30 * DAY_MS);
  });
});
