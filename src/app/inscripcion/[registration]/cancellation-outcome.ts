import { formatSoles } from "@/lib/money";
import {
  CancellationNotAllowedError,
  type CancellationResult,
  getCancellationPreview,
} from "@/modules/registrations";

/** HU-29/HU-30: what the player keeps if they cancel now; null when they can't cancel. */
export async function cancellationOutcome(
  registrationId: string,
  priceCents: number,
): Promise<string | null> {
  let preview: CancellationResult;
  try {
    preview = await getCancellationPreview(registrationId);
  } catch (error) {
    if (error instanceof CancellationNotAllowedError) return null;
    throw error;
  }
  const outcome: Record<CancellationResult, string> = {
    nothing_paid: "Tu cupo quedará libre para otro jugador.",
    balance: `Te quedará ${formatSoles(priceCents)} de saldo a favor para otra fecha del club.`,
    returned: "Recuperas tu fecha del plan o tu saldo.",
    forfeited: "Ya pasó el límite para cancelar: perderás lo que pagaste.",
    guest_forfeited:
      "Te inscribiste sin cuenta de Google, así que lo que pagaste no se puede guardar como saldo.",
  };
  return outcome[preview];
}
