import { ReceiptText } from "lucide-react";
import { signVoucherPath } from "@/modules/payments";

/** Icon that opens an already approved voucher's screenshot in a new tab (signed, private URL). */
export function VoucherLink(props: { proofFileKey: string; playerName: string }) {
  return (
    <a
      href={signVoucherPath(props.proofFileKey)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Ver voucher de ${props.playerName}`}
      title="Ver voucher"
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10"
    >
      <ReceiptText className="size-5" aria-hidden />
    </a>
  );
}
