import {
  approveVoucher,
  deleteVoucherImage,
  attachProviderPaymentId,
  findMercadoPagoPayment,
  mercadoPagoGateway,
  recordMercadoPagoPayment,
  setMercadoPagoPaymentStatus,
  findVoucherInReview,
  recordManualPayment,
  recordVoucherPayment,
  rejectVoucher,
  removeVoucherInReview,
  replaceVoucherInReview,
  revertApprovedPayments,
  saveVoucherImage,
} from "@/modules/payments";
import type {
  ManualPayments,
  OwnVoucherChanges,
  PaymentReversals,
  MercadoPagoGateway,
  MercadoPagoPaymentRecords,
  VoucherPayments,
  VoucherReviews,
} from "../application/ports";
import { toPrismaTx } from "./prisma-registration-repository";

export const paymentsAdapter: ManualPayments = {
  record: (payment, tx) => recordManualPayment(payment, toPrismaTx(tx)),
};

export const paymentReversalsAdapter: PaymentReversals = {
  revertApproved: (input, tx) => revertApprovedPayments(input, toPrismaTx(tx)),
};

export const voucherPaymentsAdapter: VoucherPayments = {
  storeImage: saveVoucherImage,
  record: (payment, tx) => recordVoucherPayment(payment, toPrismaTx(tx)),
};

export const ownVoucherChangesAdapter: OwnVoucherChanges = {
  replaceInReview: (registrationId, voucher, tx) =>
    replaceVoucherInReview({ registrationId }, voucher, toPrismaTx(tx)),
  removeInReview: (registrationId, tx) => removeVoucherInReview({ registrationId }, toPrismaTx(tx)),
  // The change is saved already: a leftover private file is harmless, a failed page is not.
  deleteImage: (key) => deleteVoucherImage(key).catch(() => undefined),
};

export const voucherReviewsAdapter: VoucherReviews = {
  findInReview: (registrationId, tx) => findVoucherInReview({ registrationId }, toPrismaTx(tx)),
  approve: (input, tx) => approveVoucher(input, toPrismaTx(tx)),
  reject: (input, tx) => rejectVoucher(input, toPrismaTx(tx)),
};

/** Mercado Pago charges with the club's connected account (HU-19, HU-20). */
export const mercadoPagoGatewayAdapter: MercadoPagoGateway = mercadoPagoGateway;

export const mercadoPagoRecordsAdapter: MercadoPagoPaymentRecords = {
  recordPending: (payment, tx) => recordMercadoPagoPayment(payment, toPrismaTx(tx)),
  attachProviderId: attachProviderPaymentId,
  find: (where, tx) => findMercadoPagoPayment(where, tx && toPrismaTx(tx)),
  setStatus: (input, tx) => setMercadoPagoPaymentStatus(input, tx && toPrismaTx(tx)),
};
