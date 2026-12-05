import { describe, expect, it } from "vitest";
import { AccountRequiredError, EventNotOpenError, NothingToReviewError } from "../domain/errors";
import type { EventSeatInfo, RegistrationStatus } from "../domain/registration";
import {
  fakeEventSeats,
  fakeOwnVoucherChanges,
  fakeRegistrationRepository,
  fakeTransactions,
  fakeVoucherPayments,
  seatInfo,
} from "./fakes";
import { makeReplaceOwnVoucher, makeWithdrawOwnVoucher } from "./own-voucher";

const OWNER = "user-ana";

function setup(
  status: RegistrationStatus,
  options: { event?: EventSeatInfo | null; inReview?: Record<string, string> } = {},
) {
  const { seats } = fakeEventSeats(options.event === undefined ? seatInfo() : options.event);
  const { repository, rows } = fakeRegistrationRepository([
    {
      id: "reg-1",
      eventId: "evt-1",
      status,
      firstName: "Ana",
      lastName: "Paz",
      phone: "+51987654321",
      userId: OWNER,
    },
  ]);
  const { vouchers, stored } = fakeVoucherPayments();
  const own = fakeOwnVoucherChanges(options.inReview ?? { "reg-1": "old.jpg" });
  const deps = {
    events: seats,
    registrations: repository,
    changes: own.changes,
    transactions: fakeTransactions,
  };
  return {
    replaceOwnVoucher: makeReplaceOwnVoucher({ ...deps, vouchers }),
    withdrawOwnVoucher: makeWithdrawOwnVoucher(deps),
    rows,
    stored,
    ...own,
  };
}

const replaceInput = {
  registrationId: "reg-1",
  signedInUserId: OWNER,
  image: { bytes: new Uint8Array(10), contentType: "image/jpeg" },
  yapeSecurityCode: null,
  payerNote: null,
};

describe("el jugador cambia su captura en revisión", () => {
  it("guarda la nueva, reemplaza la del pago y borra la imagen anterior", async () => {
    const { replaceOwnVoucher, rows, replaced, deletedImages } = setup("in_review");
    await replaceOwnVoucher(replaceInput);
    expect(replaced).toEqual([{ registrationId: "reg-1", proofFileKey: "voucher-1.jpg" }]);
    expect(deletedImages).toEqual(["old.jpg"]);
    expect(rows[0]!.status).toBe("in_review");
  });

  it("otra cuenta o sin sesión no puede cambiarla, y no sube nada", async () => {
    const { replaceOwnVoucher, stored } = setup("in_review");
    await expect(replaceOwnVoucher({ ...replaceInput, signedInUserId: null })).rejects.toThrow(
      AccountRequiredError,
    );
    await expect(
      replaceOwnVoucher({ ...replaceInput, signedInUserId: "user-otro" }),
    ).rejects.toThrow(AccountRequiredError);
    expect(stored).toHaveLength(0);
  });

  it("ya aprobada no se cambia", async () => {
    const { replaceOwnVoucher, stored } = setup("paid");
    await expect(replaceOwnVoucher(replaceInput)).rejects.toThrow(NothingToReviewError);
    expect(stored).toHaveLength(0);
  });
});

describe("el jugador cambia su captura mientras el organizador la revisa", () => {
  it("si ya no hay captura en revisión, borra la imagen recién subida", async () => {
    const { replaceOwnVoucher, deletedImages } = setup("in_review", { inReview: {} });
    await expect(replaceOwnVoucher(replaceInput)).rejects.toThrow(NothingToReviewError);
    expect(deletedImages).toEqual(["voucher-1.jpg"]);
  });
});

describe("el jugador elimina su captura en revisión", () => {
  it("quita el pago, borra la imagen y vuelve a pendiente de pago", async () => {
    const { withdrawOwnVoucher, rows, removed, deletedImages } = setup("in_review");
    await withdrawOwnVoucher({ registrationId: "reg-1", signedInUserId: OWNER });
    expect(removed).toEqual(["reg-1"]);
    expect(deletedImages).toEqual(["old.jpg"]);
    expect(rows[0]!.status).toBe("pending_payment");
  });

  it("otra cuenta no puede eliminarla", async () => {
    const { withdrawOwnVoucher, rows } = setup("in_review");
    await expect(
      withdrawOwnVoucher({ registrationId: "reg-1", signedInUserId: "user-otro" }),
    ).rejects.toThrow(AccountRequiredError);
    expect(rows[0]!.status).toBe("in_review");
  });

  it("si el organizador ya la revisó, no hay nada que eliminar", async () => {
    const { withdrawOwnVoucher } = setup("paid");
    await expect(
      withdrawOwnVoucher({ registrationId: "reg-1", signedInUserId: OWNER }),
    ).rejects.toThrow(NothingToReviewError);
  });

  it("con la convocatoria cancelada no se toca", async () => {
    const { withdrawOwnVoucher } = setup("in_review", {
      event: seatInfo({ status: "cancelled" }),
    });
    await expect(
      withdrawOwnVoucher({ registrationId: "reg-1", signedInUserId: OWNER }),
    ).rejects.toThrow(EventNotOpenError);
  });
});
