import { limaMonthRange, parseLimaMonth } from "@/lib/lima-time";
import { listClubEventsForFinance } from "@/modules/events";
import { listEventRegistrants, rankRegistrants } from "@/modules/registrations";
import { getClubProfile } from "@/modules/clubs";
import { requireProOrganizer } from "../../require-organizer";
import { buildRegistrantsWorkbook } from "./registrants-workbook";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Who registered in the club's events of one month, and how many times, as Excel. */
export async function GET(
  request: Request,
  context: RouteContext<"/admin/[club]/finanzas/inscritos">,
) {
  const { club: clubSlug } = await context.params;
  const organizer = await requireProOrganizer(clubSlug, "manage_club");
  if (!organizer) return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const month = parseLimaMonth(params.get("mes"));
  const range = limaMonthRange(month);

  const events = (await listClubEventsForFinance({ clubId: organizer.clubId, ...range })).filter(
    (event) => event.status !== "cancelled",
  );
  const [registrants, club] = await Promise.all([
    listEventRegistrants(events.map((event) => event.id)),
    getClubProfile(clubSlug),
  ]);
  const file = await buildRegistrantsWorkbook({
    ranking: rankRegistrants(registrants),
    eventCount: events.length,
    clubName: club?.name ?? clubSlug,
    month,
  });
  return new Response(file, {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="inscritos-${month}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
