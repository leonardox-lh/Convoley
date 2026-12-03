"use client";

import { FileSpreadsheet } from "lucide-react";
import { type FormEvent, useState } from "react";
import { DateRangeCalendar } from "@/components/date-time-pickers";
import { FormMessage } from "@/components/form";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { lastExportDay, MAX_EXPORT_MONTHS, parseExportRange } from "./export-range";

const EXPORTS = [
  { label: "Finanzas", path: "excel" },
  { label: "Inscritos", path: "inscritos" },
] as const;

type Export = (typeof EXPORTS)[number];

/** Two Excel buttons; each opens a modal to pick a range of up to 3 months and download it. */
export function ExportButtons(props: { clubSlug: string; defaultFrom: string; defaultTo: string }) {
  const [chosen, setChosen] = useState<Export | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {EXPORTS.map((item) => (
          <Button
            key={item.path}
            type="button"
            variant="outline"
            className="h-11 gap-2 border-emerald-700 bg-transparent text-emerald-700 hover:bg-emerald-700/10 hover:text-emerald-700"
            onClick={() => setChosen(item)}
          >
            <FileSpreadsheet aria-hidden />
            {item.label}
          </Button>
        ))}
      </div>
      {chosen && (
        <ExportModal
          clubSlug={props.clubSlug}
          item={chosen}
          defaultFrom={props.defaultFrom}
          defaultTo={props.defaultTo}
          onClose={() => setChosen(null)}
        />
      )}
    </>
  );
}

function ExportModal(props: {
  clubSlug: string;
  item: Export;
  defaultFrom: string;
  defaultTo: string;
  onClose: () => void;
}) {
  const [range, setRange] = useState({ from: props.defaultFrom, to: props.defaultTo });
  const [error, setError] = useState<string | null>(null);

  function download(event: FormEvent<HTMLFormElement>) {
    const result = parseExportRange(range.from, range.to);
    if (!result.ok) {
      event.preventDefault();
      setError(result.message);
      return;
    }
    // The browser downloads the file and stays on the page, so the modal can close.
    setTimeout(props.onClose);
  }

  return (
    <Modal title={`Exportar ${props.item.label.toLowerCase()} a Excel`} onClose={props.onClose}>
      <form
        action={`/admin/${props.clubSlug}/finanzas/${props.item.path}`}
        onSubmit={download}
        className="flex flex-col gap-3"
      >
        <input type="hidden" name="desde" value={range.from} />
        <input type="hidden" name="hasta" value={range.to} />
        <DateRangeCalendar
          from={range.from}
          to={range.to}
          maxEnd={lastExportDay}
          onChange={(next) => {
            setRange(next);
            setError(null);
          }}
        />
        <p className="text-xs text-muted-foreground">
          Hasta {MAX_EXPORT_MONTHS} meses por archivo.
        </p>
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <Button type="submit" size="lg" className="h-11 gap-2" disabled={range.to === ""}>
          <FileSpreadsheet aria-hidden />
          Exportar
        </Button>
      </form>
    </Modal>
  );
}
