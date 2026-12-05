import { db } from "@/lib/db";
import { makeAddPlayerManually } from "./application/add-player-manually";
import { makeListEventRegistrations } from "./application/list-event-registrations";
import { makeMarkPaidManually } from "./application/mark-paid-manually";
import {
  makeCancelOwnRegistration,
  makeGetCancellationPreview,
} from "./application/cancel-own-registration";
import { makePayWithBalance, makePayWithCredit } from "./application/pay-with-credit";
import { makeSetCheckIn } from "./application/check-in";
import {
  makeBuildEventTeams,
  makeListEventTeams,
  makeListTeamNumbers,
  makeMoveToTeam,
} from "./application/teams";
import {
  makeGetGameDay,
  makeRecordMatchScore,
  makeRenameTeam,
  makeAddMatch,
  makeChangeMatchTeams,
  makeCreateFinal,
  makeDeleteMatch,
  makeMoveMatch,
  makeSetChampionPhoto,
  makeStartGameDay,
} from "./application/game-day";
import { prismaTeamMatches, prismaTeamNames } from "./infrastructure/prisma-game-day";
import {
  makeSettleMercadoPagoNotification,
  makeSettleMercadoPagoPayment,
  makeStartMercadoPagoPayment,
} from "./application/mercado-pago-payments";
import {
  makeLinkGuestRegistrations,
  makeListPlayerRegistrations,
} from "./application/player-registrations";
import { makeApproveVoucher, makeRejectVoucher } from "./application/review-voucher";
import { makeSubmitVoucher } from "./application/submit-voucher";
import { makeReplaceOwnVoucher, makeWithdrawOwnVoucher } from "./application/own-voucher";
import { makeEditOwnDetails, makeGetEditableOwnDetails } from "./application/edit-own-details";
import { makeEditPlayerDetails } from "./application/edit-player-details";
import { makeRegisterGuest } from "./application/register-guest";
import { makeRemoveRegistration } from "./application/remove-registration";
import { makeRevertToPending } from "./application/revert-to-pending";
import {
  cancellationPoliciesAdapter,
  championPhotosAdapter,
  serviceFeesAdapter,
} from "./infrastructure/clubs-adapter";
import { eventsAdapter } from "./infrastructure/events-adapter";
import { creditsAdapter } from "./infrastructure/plans-adapter";
import {
  mercadoPagoGatewayAdapter,
  mercadoPagoRecordsAdapter,
  ownVoucherChangesAdapter,
  paymentReversalsAdapter,
  paymentsAdapter,
  voucherPaymentsAdapter,
  voucherReviewsAdapter,
} from "./infrastructure/payments-adapter";
import {
  prismaPlayerRegistrations,
  prismaRegistrationListReader,
  prismaCheckIns,
  prismaTeamAssignments,
} from "./infrastructure/prisma-registration-reader";
import {
  prismaRegistrationRepository,
  prismaTransactions,
} from "./infrastructure/prisma-registration-repository";

const transactions = prismaTransactions(db);
const now = () => new Date();

export const registerGuest = makeRegisterGuest({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  mercadoPago: mercadoPagoGatewayAdapter,
  transactions,
  now,
});

export const addPlayerManually = makeAddPlayerManually({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  payments: paymentsAdapter,
  transactions,
  now,
});

export const markPaidManually = makeMarkPaidManually({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  payments: paymentsAdapter,
  transactions,
});

export const removeRegistration = makeRemoveRegistration({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  credits: creditsAdapter,
  transactions,
});

export const revertToPending = makeRevertToPending({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  payments: paymentReversalsAdapter,
  credits: creditsAdapter,
  transactions,
});

const playerFundsDeps = {
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  credits: creditsAdapter,
  transactions,
  now,
};
export const payWithCredit = makePayWithCredit(playerFundsDeps);
// HU-29: the player cancels from their link, under the club's policy (HU-30).
const cancelDeps = { ...playerFundsDeps, policies: cancellationPoliciesAdapter };
export const cancelOwnRegistration = makeCancelOwnRegistration(cancelDeps);
export const getCancellationPreview = makeGetCancellationPreview(cancelDeps);
export const payWithBalance = makePayWithBalance(playerFundsDeps);
// The player fixes their position, level or gender until the teams are built.
const ownDetailsDeps = { ...playerFundsDeps, list: prismaRegistrationListReader };
export const getEditableOwnDetails = makeGetEditableOwnDetails(ownDetailsDeps);
export const editOwnDetails = makeEditOwnDetails(ownDetailsDeps);
// The organizer or a helper fixes a player's position and level, even after the teams.
export const editPlayerDetails = makeEditPlayerDetails(playerFundsDeps);
export type { EditablePlayerDetails } from "./application/edit-own-details";

export const submitVoucher = makeSubmitVoucher({
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  vouchers: voucherPaymentsAdapter,
  transactions,
});

// The player's own screenshot while it waits: change it or take it back.
const ownVoucherDeps = {
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  changes: ownVoucherChangesAdapter,
  transactions,
};
export const replaceOwnVoucher = makeReplaceOwnVoucher({
  ...ownVoucherDeps,
  vouchers: voucherPaymentsAdapter,
});
export const withdrawOwnVoucher = makeWithdrawOwnVoucher(ownVoucherDeps);

const reviewDeps = {
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  reviews: voucherReviewsAdapter,
  transactions,
  now,
};
export const approveVoucher = makeApproveVoucher(reviewDeps);
export const rejectVoucher = makeRejectVoucher(reviewDeps);

const mercadoPagoDeps = {
  events: eventsAdapter,
  registrations: prismaRegistrationRepository,
  gateway: mercadoPagoGatewayAdapter,
  records: mercadoPagoRecordsAdapter,
  transactions,
  now,
};
const settleMercadoPagoPayment = makeSettleMercadoPagoPayment(mercadoPagoDeps);
export const startMercadoPagoPayment = makeStartMercadoPagoPayment(
  { ...mercadoPagoDeps, serviceFees: serviceFeesAdapter },
  settleMercadoPagoPayment,
);
export const settleMercadoPagoNotification = makeSettleMercadoPagoNotification(
  mercadoPagoDeps,
  settleMercadoPagoPayment,
);
export const canPayWithMercadoPago = (clubId: string) =>
  mercadoPagoGatewayAdapter.isEnabled(clubId);

export const listEventRegistrations = makeListEventRegistrations({
  registrations: prismaRegistrationListReader,
});

export const linkGuestRegistrations = makeLinkGuestRegistrations({
  registrations: prismaPlayerRegistrations,
});
export const listPlayerRegistrations = makeListPlayerRegistrations({
  registrations: prismaPlayerRegistrations,
});

export { PhoneNumber } from "./domain/phone-number";
export { buildRoster, rosterText, type Roster } from "./domain/roster";
export { cancellationDeadline, type CancellationResult } from "./domain/cancellation";
export type { RegisterGuestInput } from "./application/register-guest";
export {
  acceptsWaitlist,
  REJECTION_REASON_MAX_LENGTH,
  isOpenForRegistration,
  PLAYER_LEVELS,
  PLAYER_POSITIONS,
  type PlayerLevel,
  type PlayerPosition,
  SEAT_HOLDING_STATUSES,
  seatSummary,
  type RegistrationStatus,
} from "./domain/registration";
export {
  DuplicatePlayerNameError,
  DuplicateRegistrationError,
  EventFullError,
  EventNotOpenError,
  InvalidPhoneNumberError,
  InvalidRejectionReasonError,
  MercadoPagoUnavailableError,
  CancellationNotAllowedError,
  NoBalanceError,
  AccountRequiredError,
  NoCreditError,
  NothingToReviewError,
  PaymentNotExpectedError,
  PlayerDetailsLockedError,
  PositionFullError,
  PositionRequiredError,
  RegistrationNotFoundError,
  RegistrationNotPaidError,
} from "./domain/errors";
export {
  findLastPlayerChoices,
  findRegistrationOverview,
  promoteWaitlisted,
  countConfirmedByPosition,
  countConfirmedRegistrations,
  countConfirmedRegistrationsByEvent,
  listRegistrationEventIds,
  listEventRegistrationIds,
  listEventRegistrants,
} from "./infrastructure/prisma-registration-reader";
export { rankRegistrants, type RankedRegistrant } from "./domain/registrant-ranking";

export {
  positionAvailability,
  type PositionAvailability,
  type PositionSlots,
} from "./domain/positions";

// HU-31: teams.
const teamDeps = {
  registrations: prismaRegistrationListReader,
  teams: prismaTeamAssignments,
  names: prismaTeamNames,
  matches: prismaTeamMatches,
};
export const buildEventTeams = makeBuildEventTeams(teamDeps);
export const moveToTeam = makeMoveToTeam(teamDeps);
export const listEventTeams = makeListEventTeams(teamDeps);
export type { EventTeam } from "./application/teams";
export { MAX_TEAMS, MIN_TEAMS } from "./domain/teams";
export { InvalidTeamCountError, NotEnoughWomenError } from "./domain/errors";
export { PLAYER_GENDERS, type PlayerGender } from "./domain/registration";

// Game day: team names, round robin, final and champion.
const gameDayDeps = {
  names: prismaTeamNames,
  matches: prismaTeamMatches,
  teamNumbers: makeListTeamNumbers(teamDeps),
};
export const renameTeam = makeRenameTeam(gameDayDeps);
export const startGameDay = makeStartGameDay(gameDayDeps);
export const recordMatchScore = makeRecordMatchScore(gameDayDeps);
export const getGameDay = makeGetGameDay(gameDayDeps);
export const addMatch = makeAddMatch(gameDayDeps);
export const createFinal = makeCreateFinal(gameDayDeps);
export const changeMatchTeams = makeChangeMatchTeams(gameDayDeps);
export const deleteMatch = makeDeleteMatch(gameDayDeps);
export const moveMatch = makeMoveMatch(gameDayDeps);
export const setChampionPhoto = makeSetChampionPhoto({
  matches: prismaTeamMatches,
  photos: championPhotosAdapter,
});
export type { GameDay, GameDayTeam } from "./application/game-day";
export type { StoredMatch } from "./application/ports";
export {
  MAX_MATCH_SCORE,
  MIN_TEAMS_TO_PLAY,
  pointDifference,
  TEAM_NAME_MAX_LENGTH,
  type Standing,
} from "./domain/game-day";
export {
  FinalAlreadyExistsError,
  InvalidMatchScoreError,
  InvalidPairingError,
  InvalidTeamNameError,
  MatchAlreadyPlayedError,
  MatchNotFoundError,
  NoChampionYetError,
} from "./domain/errors";

// HU-38: check-in.
export const setCheckIn = makeSetCheckIn({ checkIns: prismaCheckIns, now: () => new Date() });
