export type InvalidClubEventReason =
  "title" | "kind" | "custom_kind" | "venue" | "maps_url" | "description";

export class InvalidClubEventError extends Error {
  constructor(readonly reason: InvalidClubEventReason) {
    super(`Invalid club event: ${reason}`);
    this.name = "InvalidClubEventError";
  }
}

export class ClubEventEndsBeforeStartError extends Error {
  constructor() {
    super("A club event must end after it starts");
    this.name = "ClubEventEndsBeforeStartError";
  }
}

export class ClubEventInPastError extends Error {
  constructor() {
    super("A club event can't start in the past");
    this.name = "ClubEventInPastError";
  }
}

export class ClubEventNotFoundError extends Error {
  constructor(readonly clubEventId: string) {
    super(`Club event ${clubEventId} not found`);
    this.name = "ClubEventNotFoundError";
  }
}
