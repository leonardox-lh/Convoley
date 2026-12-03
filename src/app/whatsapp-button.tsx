import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TIKTOK_PATH, WHATSAPP_PATH } from "./player-details";

// Convoley's WhatsApp: club owners write here to get or recover access.
const CONVOLEY_WHATSAPP_NUMBER = "51931498217";
const CONVOLEY_TIKTOK_URL = "https://www.tiktok.com/@convoley";

/** Green button that opens a chat with Convoley, the message already typed. */
export function ConvoleyWhatsAppButton({ message }: { message: string }) {
  return (
    <a
      href={`https://wa.me/${CONVOLEY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ size: "lg" }),
        "h-11 gap-2 bg-[#25D366] text-white hover:bg-[#1ebe5a]",
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
        <path d={WHATSAPP_PATH} />
      </svg>
      WhatsApp
    </a>
  );
}

/** White button with the black TikTok logo, to Convoley's account. */
export function ConvoleyTikTokButton() {
  return (
    <a
      href={CONVOLEY_TIKTOK_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "h-11 gap-2 bg-white text-black hover:bg-zinc-100 hover:text-black",
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
        <path d={TIKTOK_PATH} />
      </svg>
      TikTok
    </a>
  );
}
