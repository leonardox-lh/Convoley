import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { PaymentOwner, PaymentOwnerKey } from "../domain/payment";
import { parseSecurityCode } from "../domain/voucher";
import { REVERSAL_REASON } from "./prisma-payment-reversal";

type Client = Prisma.TransactionClient;

/** The voucher of a registration or order that waits for the organizer, if any. */
export function findVoucherInReview(owner: PaymentOwner, tx: Client) {
  return tx.payment.findFirst({
    where: { ...owner, method: "voucher", status: "in_review" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
}

export async function approveVoucher(
  input: { paymentId: string; reviewedByUserId: string; at: Date },
  tx: Client,
) {
  await tx.payment.update({
    where: { id: input.paymentId },
    data: { status: "approved", reviewedByUserId: input.reviewedByUserId, reviewedAt: input.at },
  });
}

export async function rejectVoucher(
  input: { paymentId: string; reason: string; reviewedByUserId: string; at: Date },
  tx: Client,
) {
  await tx.payment.update({
    where: { id: input.paymentId },
    data: {
      status: "rejected",
      rejectionReason: input.reason,
      reviewedByUserId: input.reviewedByUserId,
      reviewedAt: input.at,
    },
  });
}

/** Vouchers waiting for review, keyed by their registration or order (HU-15, HU-25). */
export async function listVouchersInReview(
  ownerIds: string[],
  key: PaymentOwnerKey = "registrationId",
): Promise<
  Map<
    string,
    { proofFileKey: string | null; yapeSecurityCode: string | null; payerNote: string | null }
  >
> {
  if (ownerIds.length === 0) return new Map();
  const rows = await db.payment.findMany({
    where: { [key]: { in: ownerIds }, method: "voucher", status: "in_review" },
    select: { [key]: true, proofFileKey: true, yapeSecurityCode: true, payerNote: true },
  });
  return new Map(
    rows.map((row) => [
      (row as unknown as Record<PaymentOwnerKey, string>)[key],
      {
        proofFileKey: row.proofFileKey,
        yapeSecurityCode: row.yapeSecurityCode,
        payerNote: row.payerNote,
      },
    ]),
  );
}

/** Why the player's last voucher was rejected, so they can fix it and upload again. */
export async function findLastVoucherRejection(owner: PaymentOwner): Promise<string | null> {
  const last = await db.payment.findFirst({
    where: { ...owner, method: "voucher" },
    orderBy: { createdAt: "desc" },
    select: { status: true, rejectionReason: true },
  });
  return last?.status === "rejected" ? last.rejectionReason : null;
}

/** Approved vouchers' image keys, so the organizer can see the screenshot again after approving. */
export async function listApprovedVoucherKeys(
  ownerIds: string[],
  key: PaymentOwnerKey = "registrationId",
): Promise<Map<string, string>> {
  if (ownerIds.length === 0) return new Map();
  const rows = await db.payment.findMany({
    where: {
      [key]: { in: ownerIds },
      method: "voucher",
      status: "approved",
      proofFileKey: { not: null },
    },
    select: { [key]: true, proofFileKey: true },
  });
  return new Map(
    rows.map((row) => [
      (row as unknown as Record<PaymentOwnerKey, string>)[key],
      row.proofFileKey as string,
    ]),
  );
}

/**
 * Image keys of vouchers the organizer approved and then took back to "pending": the player did
 * send that screenshot, so the organizer keeps seeing it. The latest one wins.
 */
export async function listRevertedVoucherKeys(
  registrationIds: string[],
): Promise<Map<string, string>> {
  if (registrationIds.length === 0) return new Map();
  const rows = await db.payment.findMany({
    where: {
      registrationId: { in: registrationIds },
      method: "voucher",
      status: "rejected",
      rejectionReason: REVERSAL_REASON,
      proofFileKey: { not: null },
    },
    orderBy: { createdAt: "asc" },
    select: { registrationId: true, proofFileKey: true },
  });
  return new Map(rows.map((row) => [row.registrationId as string, row.proofFileKey as string]));
}

/** The screenshot still waiting for review, with its image key. */
function voucherStillInReview(owner: PaymentOwner, tx: Client) {
  return tx.payment.findFirst({
    where: { ...owner, method: "voucher", status: "in_review" },
    orderBy: { createdAt: "desc" },
    select: { id: true, proofFileKey: true },
  });
}

/**
 * The player swaps the screenshot they sent while the organizer hasn't reviewed it yet.
 * Returns the replaced image key, or null when nothing was waiting.
 */
export async function replaceVoucherInReview(
  owner: PaymentOwner,
  voucher: { proofFileKey: string; yapeSecurityCode: string | null; payerNote: string | null },
  tx: Client,
): Promise<{ previousKey: string | null } | null> {
  const current = await voucherStillInReview(owner, tx);
  if (!current) return null;
  await tx.payment.update({
    where: { id: current.id },
    data: { ...voucher, yapeSecurityCode: parseSecurityCode(voucher.yapeSecurityCode) },
  });
  return { previousKey: current.proofFileKey };
}

/**
 * The player takes back a screenshot nobody reviewed yet (a wrong photo): no money was
 * verified, so the row goes away. Returns its image key, or null when nothing was waiting.
 */
export async function removeVoucherInReview(
  owner: PaymentOwner,
  tx: Client,
): Promise<{ previousKey: string | null } | null> {
  const current = await voucherStillInReview(owner, tx);
  if (!current) return null;
  await tx.payment.delete({ where: { id: current.id } });
  return { previousKey: current.proofFileKey };
}
