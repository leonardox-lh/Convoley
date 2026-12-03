import { VolleyballLoader } from "@/components/volleyball";
import { PanelIntro } from "../panel-hero";
import { CalendarDays, ChevronDown, Clock, Search } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MonthPicker } from "@/components/date-time-pickers";
import { Button } from "@/components/ui/button";
import {
  currentLimaMonth,
  formatTimeRangeInLima,
  formatWeekdayDateInLima,
  limaMonthRange,
  parseLimaMonth,
} from "@/lib/lima-time";
import { centsToSolesText, formatSoles } from "@/lib/money";
import { cn } from "@/lib/utils";
import { isClubPro } from "@/modules/billing";
import { ProUpsell } from "../pro-upsell";
import { requireOrganizer } from "../require-organizer";
import { CourtCostForm } from "./court-cost-form";
import { ExportButtons } from "./export-buttons";
import { EXPENSE_TEXT_CLASS, FinanceEntries, INCOME_TEXT_CLASS } from "./finance-entries";
import { buildFinanceReport, type FinanceRow } from "./finance-report";

type Props = PageProps<"/admin/[club]/finanzas">;

export default function FinancePage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <FinanceContent {...props} />
      </Suspense>
    </main>
  );
}

/** HU-34: what each event of the month collected, what the court cost and the profit. */
async function FinanceContent({ params, searchParams }: Props) {
  const clubSlug = (await params).club;
  const organizer = await requireOrganizer(clubSlug, "manage_club");
  if (!organizer) notFound();
  if (!(await isClubPro(organizer.clubId))) {
    return <ProUpsell clubSlug={clubSlug} feature="Finanzas" />;
  }
  const month = parseLimaMonth((await searchParams).mes);
  const report = await buildFinanceReport(organizer.clubId, limaMonthRange(month));
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  return (
    <div className="flex flex-col gap-6">
      <PanelIntro />
      <form className="flex items-start gap-2">
        <div className="flex-1">
          <MonthPicker
            label="Mes"
            name="mes"
            defaultValue={month}
            currentMonth={currentLimaMonth()}
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          size="icon"
          aria-label="Ver mes"
          className="size-11 shrink-0 border-primary text-primary hover:bg-primary/10 hover:text-primary"
        >
          <Search aria-hidden />
        </Button>
      </form>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Recaudado" cents={report.collectedCents} tone="income" />
        <Stat label="Gastos" cents={report.expensesCents} tone="expense" />
        <Stat label="Ganancia" cents={report.profitCents} highlight />
      </dl>
      <ExportButtons
        clubSlug={clubSlug}
        defaultFrom={`${month}-01`}
        defaultTo={`${month}-${String(lastDay).padStart(2, "0")}`}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Por convocatoria</h2>
        {report.rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            <CalendarDays className="size-8 opacity-60" aria-hidden />
            No hay convocatorias en este mes.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {report.rows.map((row, index) => (
              <li key={row.eventId}>
                {/* The first event always shows whole; the rest open on demand. */}
                {index === 0 ? (
                  <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
                    <EventHeading row={row} />
                    <EventFinance clubSlug={clubSlug} row={row} />
                  </div>
                ) : (
                  <details className="group rounded-2xl border bg-card p-4 shadow-sm">
                    <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
                      <div className="min-w-0 flex-1">
                        <EventHeading row={row} />
                      </div>
                      <ChevronDown
                        className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                        aria-label="Ver detalle"
                      />
                    </summary>
                    <div className="mt-3 flex flex-col gap-3">
                      <EventFinance clubSlug={clubSlug} row={row} />
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function EventHeading({ row }: { row: FinanceRow }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate font-semibold">{row.title}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden />
          {formatWeekdayDateInLima(row.startsAt)}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-3.5 shrink-0" aria-hidden />
          {formatTimeRangeInLima(row)}
        </p>
      </div>
      {row.cancelled && (
        <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
          Cancelada
        </span>
      )}
    </div>
  );
}

/** Money in (green), money out (red) and the profit of one event, with its forms. */
function EventFinance({ clubSlug, row }: { clubSlug: string; row: FinanceRow }) {
  return (
    <>
      <dl className="grid grid-cols-3 gap-2 rounded-xl bg-secondary/60 p-3 text-sm">
        <RowAmount label="Inscripciones" cents={row.registrationsCents} tone="income" />
        <RowAmount label="Tienda" cents={row.storeCents} tone="income" />
        <RowAmount label="Otros ingresos" cents={row.otherIncomeCents} tone="income" />
        <RowAmount label="Cancha" cents={row.courtCostCents ?? 0} tone="expense" />
        <RowAmount label="Otros gastos" cents={row.otherExpensesCents} tone="expense" />
        <RowAmount label="Ganancia" cents={row.profitCents} tone="profit" />
      </dl>
      {row.courtCostCents === null && (
        <p className="text-xs text-muted-foreground">
          Aún sin costo de cancha: la ganancia no lo descuenta.
        </p>
      )}
      <div className="border-t pt-3">
        <CourtCostForm
          clubSlug={clubSlug}
          eventId={row.eventId}
          defaultValue={row.courtCostCents === null ? "" : centsToSolesText(row.courtCostCents)}
        />
      </div>
      <div className="border-t pt-3">
        <FinanceEntries clubSlug={clubSlug} eventId={row.eventId} entries={row.entries} />
      </div>
    </>
  );
}

type Tone = "income" | "expense" | "profit";

const toneClass = (tone: Tone, cents: number) =>
  tone === "income" || (tone === "profit" && cents >= 0) ? INCOME_TEXT_CLASS : EXPENSE_TEXT_CLASS;

function Stat({
  label,
  cents,
  tone,
  highlight = false,
}: {
  label: string;
  cents: number;
  tone?: Tone;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 rounded-2xl border p-3 shadow-sm",
        highlight ? "border-primary bg-primary text-primary-foreground" : "bg-card",
      )}
    >
      <dt
        className={cn(
          "text-xs",
          highlight ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {label}
      </dt>
      <dd className={cn("truncate text-base font-extrabold", tone && toneClass(tone, cents))}>
        {formatSoles(cents)}
      </dd>
    </div>
  );
}

function RowAmount({ label, cents, tone }: { label: string; cents: number; tone: Tone }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "truncate",
          tone === "profit" ? "font-bold" : "font-medium",
          toneClass(tone, cents),
        )}
      >
        {formatSoles(cents)}
      </dd>
    </div>
  );
}
