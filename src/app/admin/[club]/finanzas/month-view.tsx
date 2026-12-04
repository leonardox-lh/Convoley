"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { MonthPicker } from "@/components/date-time-pickers";
import { Button } from "@/components/ui/button";
import { VolleyballLoader } from "@/components/volleyball";

/**
 * The month search stays put while another month loads: only what's below it (`children`, the
 * month's report) turns into the ball. A plain GET form would reload the whole panel.
 */
export function FinanceMonthView(props: {
  month: string;
  currentMonth: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, startLoading] = useTransition();

  return (
    <>
      <form
        className="flex items-start gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const month = new FormData(event.currentTarget).get("mes");
          if (typeof month !== "string" || !month) return;
          startLoading(() => router.push(`${pathname}?${new URLSearchParams({ mes: month })}`));
        }}
      >
        <div className="flex-1">
          <MonthPicker
            label="Mes"
            name="mes"
            defaultValue={props.month}
            currentMonth={props.currentMonth}
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          size="icon"
          aria-label="Ver mes"
          disabled={loading}
          className="size-11 shrink-0 border-primary text-primary hover:bg-primary/10 hover:text-primary"
        >
          <Search aria-hidden />
        </Button>
      </form>
      {loading ? <VolleyballLoader /> : props.children}
    </>
  );
}
