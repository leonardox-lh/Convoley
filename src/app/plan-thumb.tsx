import { Ticket } from "lucide-react";

/** The plan's photo in the left quarter of its card, filling the card's height; an icon without one. */
export function PlanThumb({ url }: { url: string | null }) {
  if (!url) {
    return (
      <span className="flex min-h-20 w-1/4 shrink-0 items-center justify-center self-stretch rounded-xl bg-secondary text-secondary-foreground">
        <Ticket className="size-6" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served by our own route
    <img
      src={url}
      alt=""
      className="min-h-20 w-1/4 shrink-0 self-stretch rounded-xl bg-muted object-cover"
    />
  );
}
