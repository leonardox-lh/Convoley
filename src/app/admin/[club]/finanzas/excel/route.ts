import { limaMonthRange, parseLimaMonth } from "@/lib/lima-time";
import { getClubProfile } from "@/modules/clubs";
import { requireProOrganizer } from "../../require-organizer";
import { buildFinanceReport } from "../finance-report";
import { buildFinanceWorkbook } from "./finance-workbook";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** HU-34: the finance report of one month as an Excel file. */
export async function GET(request: Request, context: RouteContext<"/admin/[club]/finanzas/excel">) {
  const { club: clubSlug } = await context.params;
  const organizer = await requireProOrganizer(clubSlug, "manage_club");
  if (!organizer) return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const month = parseLimaMonth(params.get("mes"));
  const range = limaMonthRange(month);

  const [report, club] = await Promise.all([
    buildFinanceReport(organizer.clubId, range),
    getClubProfile(clubSlug),
  ]);
  const file = await buildFinanceWorkbook({ report, clubName: club?.name ?? clubSlug, month });
  return new Response(file, {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="finanzas-${month}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
