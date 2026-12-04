import { limaDateParts } from "@/lib/lima-time";
import { cn } from "@/lib/utils";

/** A calendar page: the month on a blue band, the day, then the weekday. Small fits a list card. */
export function CalendarDate({
  date,
  small = false,
  className,
}: {
  date: Date;
  small?: boolean;
  className?: string;
}) {
  const { month, day, weekday } = limaDateParts(date);
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col items-center justify-between overflow-hidden border text-center",
        // Small stretches to the card's height, so its bigger day and weekday fill it.
        small ? "w-12 self-stretch rounded-xl" : "w-16 rounded-2xl",
        className,
      )}
    >
      <span
        className={cn(
          "w-full bg-primary font-semibold tracking-wide text-primary-foreground uppercase",
          small ? "py-0.5 text-[10px]" : "py-0.5 text-[11px]",
        )}
      >
        {month}
      </span>
      <span
        className={cn("leading-none font-extrabold", small ? "pt-1 text-2xl" : "pt-1.5 text-2xl")}
      >
        {day}
      </span>
      <span
        className={cn(
          "font-medium text-muted-foreground capitalize",
          small ? "pb-1 text-xs" : "pb-1 text-[11px]",
        )}
      >
        {/* "miércoles" doesn't fit the small tile: three letters, like a wall calendar. */}
        {small ? weekday.slice(0, 3) : weekday}
      </span>
    </div>
  );
}
