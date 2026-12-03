"use client";

import { FileSpreadsheet, Users } from "lucide-react";
import { type FormEvent, useState } from "react";
import { DatePicker } from "@/components/date-time-pickers";
import { FormMessage } from "@/components/form";
import { Button } from "@/components/ui/button";
import { parseExportRange } from "./export-range";

/** Picks a range of up to 3 months and downloads its finance or registrants report as Excel. */
export function ExportForm(props: { clubSlug: string; defaultFrom: string; defaultTo: string }) {
  const [error, setError] = useState<string | null>(null);

  function checkRange(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const range = parseExportRange(data.get("desde"), data.get("hasta"));
    if (!range.ok) event.preventDefault();
    setError(range.ok ? null : range.message);
  }

  return (
    <form
      action={`/admin/${props.clubSlug}/finanzas/excel`}
      onSubmit={checkRange}
      className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm"
    >
      <h2 className="font-semibold">Exportar a Excel</h2>
      <p className="text-xs text-muted-foreground">Hasta 3 meses por archivo.</p>
      <div className="grid grid-cols-2 gap-2">
        <DatePicker label="Desde" name="desde" defaultValue={props.defaultFrom} />
        <DatePicker label="Hasta" name="hasta" defaultValue={props.defaultTo} />
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button type="submit" size="lg" className="h-11 gap-2">
        <FileSpreadsheet aria-hidden />
        Exportar finanzas
      </Button>
      <Button
        type="submit"
        formAction={`/admin/${props.clubSlug}/finanzas/inscritos`}
        variant="outline"
        size="lg"
        className="h-11 gap-2 border-primary text-primary hover:bg-primary/10 hover:text-primary"
      >
        <Users aria-hidden />
        Exportar inscritos
      </Button>
    </form>
  );
}
