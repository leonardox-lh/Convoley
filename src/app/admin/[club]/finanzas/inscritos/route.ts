import ExcelJS from "exceljs";
import { listClubEventsForFinance } from "@/modules/events";
import {
  listEventRegistrants,
  type RankedRegistrant,
  rankRegistrants,
} from "@/modules/registrations";
import { requireProOrganizer } from "../../require-organizer";
import { parseExportRange } from "../export-range";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function buildRegistrantsWorkbook(input: {
  ranking: RankedRegistrant[];
  eventCount: number;
}): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Inscritos");
  sheet.columns = [
    { header: "Jugador", width: 32 },
    { header: "Celular", width: 16 },
    { header: "Veces inscrito", width: 15 },
  ];
  sheet.getRow(1).font = { bold: true };
  for (const person of input.ranking) {
    sheet.addRow([person.name, person.phone ?? "", person.timesRegistered]);
  }
  sheet.addRow([]);
  const total = input.ranking.reduce((sum, person) => sum + person.timesRegistered, 0);
  sheet.addRow(["Total de inscripciones", "", total]).font = { bold: true };
  sheet.addRow(["Jugadores distintos", "", input.ranking.length]).font = { bold: true };
  sheet.addRow(["Convocatorias", "", input.eventCount]).font = { bold: true };
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}

/** Who registered in the club's events of up to 3 months, and how many times, as Excel. */
export async function GET(
  request: Request,
  context: RouteContext<"/admin/[club]/finanzas/inscritos">,
) {
  const { club: clubSlug } = await context.params;
  const organizer = await requireProOrganizer(clubSlug, "manage_club");
  if (!organizer) return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const from = params.get("desde");
  const to = params.get("hasta");
  const range = parseExportRange(from, to);
  if (!range.ok) return new Response(range.message, { status: 400 });

  const events = (await listClubEventsForFinance({ clubId: organizer.clubId, ...range })).filter(
    (event) => event.status !== "cancelled",
  );
  const ranking = rankRegistrants(await listEventRegistrants(events.map((event) => event.id)));
  const file = await buildRegistrantsWorkbook({ ranking, eventCount: events.length });
  return new Response(file, {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="inscritos-${from}-a-${to}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
