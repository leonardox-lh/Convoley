"use client";

import { FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { MonthPicker } from "@/components/date-time-pickers";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";

const EXPORTS = [
  { label: "Finanzas", path: "excel" },
  { label: "Inscritos", path: "inscritos" },
] as const;

type Export = (typeof EXPORTS)[number];

/** Two Excel buttons; each opens a modal to pick a month and download it. */
export function ExportButtons(props: { clubSlug: string; currentMonth: string }) {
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
        <Modal
          title={`Exportar ${chosen.label.toLowerCase()} a Excel`}
          onClose={() => setChosen(null)}
        >
          <form
            action={`/admin/${props.clubSlug}/finanzas/${chosen.path}`}
            // The browser downloads the file and stays on the page, so the modal can close.
            onSubmit={() => setTimeout(() => setChosen(null))}
            className="flex flex-col gap-3"
          >
            <MonthPicker
              label="Mes"
              name="mes"
              defaultValue={props.currentMonth}
              currentMonth={props.currentMonth}
            />
            <Button type="submit" size="lg" className="h-11 gap-2">
              <FileSpreadsheet aria-hidden />
              Exportar
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
