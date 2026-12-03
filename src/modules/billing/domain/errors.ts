/** The subscription changed since the form was loaded (double click, two tabs). */
export class StaleSubscriptionError extends Error {
  constructor(readonly clubId: string) {
    super(`Subscription of club ${clubId} changed since it was read`);
    this.name = "StaleSubscriptionError";
  }
}

/** HU-50: Pro days to give must be between 1 and the allowed maximum. */
export class InvalidProDaysError extends Error {
  constructor(readonly days: number) {
    super(`Cannot give ${days} Pro days`);
    this.name = "InvalidProDaysError";
  }
}
