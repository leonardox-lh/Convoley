/** Only a club the platform admin marked as demo can be reset: resetting wipes its content. */
export class NotADemoClubError extends Error {
  constructor(clubId: string) {
    super(`Club ${clubId} is not marked as demo`);
    this.name = "NotADemoClubError";
  }
}
