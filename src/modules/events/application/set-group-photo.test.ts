import { describe, expect, it } from "vitest";
import { EventNotFoundError, EventNotStartedError } from "../domain/errors";
import { CLUB, eventDetails, fakeEventRepository } from "./fakes";
import type { EventDetails } from "./ports";
import { makeSetGroupPhoto } from "./set-group-photo";

const STARTS_AT = new Date("2026-12-05T00:00:00Z");
const IMAGE = { bytes: new Uint8Array([1]), contentType: "image/jpeg" };

function setup(stored: EventDetails, now: Date) {
  const savedKeys = new Map<string, string>();
  let uploads = 0;
  const setGroupPhoto = makeSetGroupPhoto({
    clubs: { findBySlug: async (slug) => (slug === CLUB.slug ? CLUB : null) },
    events: fakeEventRepository({
      findInClub: async (clubId, id) =>
        stored.clubId === clubId && stored.id === id ? stored : null,
      setGroupPhotoKey: async (id, key) => {
        savedKeys.set(id, key);
      },
    }),
    photos: { save: async () => `photo-${++uploads}.jpg` },
    now: () => now,
  });
  const upload = () => setGroupPhoto({ clubSlug: CLUB.slug, eventId: stored.id, image: IMAGE });
  return { upload, savedKeys };
}

describe("setGroupPhoto", () => {
  it("saves the photo once the event started, before its scheduled end", async () => {
    const { upload, savedKeys } = setup(
      eventDetails({ startsAt: STARTS_AT }),
      new Date("2026-12-05T01:00:00Z"),
    );
    await upload();
    expect(savedKeys.get("evt-1")).toBe("photo-1.jpg");
  });

  it("replaces the previous photo with the new one", async () => {
    const { upload, savedKeys } = setup(eventDetails({ startsAt: STARTS_AT }), STARTS_AT);
    await upload();
    await upload();
    expect(savedKeys.get("evt-1")).toBe("photo-2.jpg");
  });

  it("refuses before the event starts", async () => {
    const { upload, savedKeys } = setup(
      eventDetails({ startsAt: STARTS_AT }),
      new Date("2026-12-04T23:59:00Z"),
    );
    await expect(upload()).rejects.toBeInstanceOf(EventNotStartedError);
    expect(savedKeys.size).toBe(0);
  });

  it.each(["draft", "cancelled"] as const)("refuses a %s event", async (status) => {
    const { upload } = setup(eventDetails({ startsAt: STARTS_AT, status }), STARTS_AT);
    await expect(upload()).rejects.toBeInstanceOf(EventNotFoundError);
  });
});
