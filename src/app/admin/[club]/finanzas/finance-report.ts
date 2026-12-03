import { listClubEventsForFinance } from "@/modules/events";
import { sumApprovedPaymentsByOwner, sumApprovedPlanPayments } from "@/modules/payments";
import { listRegistrationEventIds } from "@/modules/registrations";
import { listOrderPickupEventIds } from "@/modules/store";
import { type FinanceReport, summarizeFinance, toFinanceRow } from "./finance-summary";

export type { FinanceEntry, FinanceReport, FinanceRow } from "./finance-summary";

const sumBy = (
  owners: { id: string; eventId: string }[],
  totals: Map<string, number>,
  eventId: string,
) =>
  owners
    .filter((owner) => owner.eventId === eventId)
    .reduce((sum, owner) => sum + (totals.get(owner.id) ?? 0), 0);

/**
 * HU-34: money of the club's events starting in [from, to). Registrations and store orders count
 * in their event; plans count apart, when they were paid. Only approved payments.
 */
export async function buildFinanceReport(
  clubId: string,
  range: { from: Date; to: Date },
): Promise<FinanceReport> {
  const { from, to } = range;
  const events = await listClubEventsForFinance({ clubId, from, to });
  const eventIds = events.map((event) => event.id);
  const [registrations, orders, plansCents] = await Promise.all([
    listRegistrationEventIds(eventIds),
    listOrderPickupEventIds(eventIds),
    sumApprovedPlanPayments({ clubId, from, to }),
  ]);
  const orderOwners = orders.map((order) => ({ id: order.id, eventId: order.pickupEventId }));
  const totals = await sumApprovedPaymentsByOwner({
    registrationIds: registrations.map((registration) => registration.id),
    orderIds: orderOwners.map((order) => order.id),
  });

  const rows = events.map((event) =>
    toFinanceRow({
      event,
      registrationsCents: sumBy(registrations, totals, event.id),
      storeCents: sumBy(orderOwners, totals, event.id),
    }),
  );
  return summarizeFinance(rows, plansCents);
}
