import { VolleyballLoader } from "@/components/volleyball";
import { AutoRefresh } from "@/components/auto-refresh";
import { CopyButton } from "@/components/copy-button";
import { GenderIcon } from "@/components/gender-icon";
import { appUrl } from "@/lib/app-url";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Toast } from "@/components/toast";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { can, clubLogoPath, getClubProfile } from "@/modules/clubs";
import { getOrganizerEvent, teamSize } from "@/modules/events";
import {
  listApprovedVoucherKeys,
  listRevertedVoucherKeys,
  listVouchersInReview,
  signVoucherPath,
} from "@/modules/payments";
import { listPlanPaidRegistrations } from "@/modules/plans";
import {
  REJECTION_REASON_MAX_LENGTH,
  listEventRegistrations,
  seatSummary,
  type RegistrationStatus,
} from "@/modules/registrations";
import { LEVEL_LABELS, POSITION_LABELS } from "../../../../player-labels";
import { PlayerDetailsTrigger } from "../../../../player-details";
import { REGISTRATION_STATUS_BADGE_CLASSES } from "../../../../registration-status";
import { requireOrganizer } from "../../require-organizer";
import { EventHero, STACKED_ACTION_CLASS } from "../../../../event-hero";
import { AddPlayerForm } from "./add-player-form";
import { loadPositionAvailability } from "../../../../position-availability";
import { PositionSummary } from "../../../../position-summary";
import { CheckInButton } from "./check-in-button";
import { EditPlayerForm } from "./edit-player-form";
import { GroupPhotoSection } from "./group-photo-section";
import { PlanChip } from "./plan-chip";
import { RegistrationActions } from "./registration-actions";
import { RegistrationFilters } from "./registration-filters";
import { FLYER_STYLES, IMAGE_STYLES } from "./flyer/flyer-styles";
import { ShareImageGrid, ShareImageSection } from "./share-image-section";
import { VoucherLink } from "../../voucher-link";
import { VoucherReview } from "./voucher-review";

type Props = PageProps<"/admin/[club]/convocatorias/[event]">;

const STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending_payment: "Pendiente",
  in_review: "En revisión",
  paid: "Pagado",
  waitlisted: "En espera",
  cancelled: "Cancelado",
};

const statusFilterSchema = z
  .enum(["pending_payment", "in_review", "paid", "waitlisted", "cancelled"])
  .optional()
  .catch(undefined);

export default function EventRegistrationsPage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-8">
      <Suspense fallback={<VolleyballLoader />}>
        <EventRegistrationsContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function EventRegistrationsContent({ params, searchParams }: Omit<Props, "children">) {
  const { club: clubSlug, event: eventId } = await params;
  const organizer = await requireOrganizer(clubSlug, "run_game_day");
  if (!organizer) notFound();
  const event = await getOrganizerEvent({ clubSlug, eventId });
  if (!event) notFound();

  const query = await searchParams;
  const status = statusFilterSchema.parse(query.estado);
  const [active, cancelled] = await Promise.all([
    listEventRegistrations({ eventId: event.id }),
    listEventRegistrations({ eventId: event.id, status: "cancelled" }),
  ]);
  const listed =
    status === "cancelled"
      ? cancelled
      : status
        ? active.filter((r) => r.status === status)
        : active;
  // Tab counts, so the organizer sees at a glance how many are in each state.
  const countOf = (value: RegistrationStatus) =>
    value === "cancelled" ? cancelled.length : active.filter((r) => r.status === value).length;
  // Seated players first, then the waitlist in arrival order, numbered separately (HU-12).
  const registrations = [
    ...listed.filter((registration) => registration.status !== "waitlisted"),
    ...listed.filter((registration) => registration.status === "waitlisted"),
  ];
  const waitlistStart = registrations.findIndex((r) => r.status === "waitlisted");
  const paidIds = registrations.filter((r) => r.status === "paid").map((r) => r.id);
  const pendingIds = registrations.filter((r) => r.status === "pending_payment").map((r) => r.id);
  const [vouchers, approvedVoucherKeys, revertedVoucherKeys, paidWithPlan] = await Promise.all([
    listVouchersInReview(registrations.filter((r) => r.status === "in_review").map((r) => r.id)),
    listApprovedVoucherKeys(paidIds),
    listRevertedVoucherKeys(pendingIds),
    listPlanPaidRegistrations(paidIds),
  ]);
  // A "paid" taken back to pending keeps showing the screenshot the player sent.
  const approvedVouchers = new Map([...revertedVoucherKeys, ...approvedVoucherKeys]);
  const voucherViews = new Map(
    [...vouchers].map(([registrationId, voucher]) => [
      registrationId,
      {
        imageUrl: voucher.proofFileKey ? signVoucherPath(voucher.proofFileKey) : null,
        securityCode: voucher.yapeSecurityCode,
        note: voucher.payerNote,
      },
    ]),
  );
  const seats = seatSummary(event.capacity, event.confirmedCount);
  const basePath = `/admin/${clubSlug}/convocatorias/${event.id}`;
  const listEditable = event.status !== "cancelled";
  // HU-38: attendance counts only players holding a seat.
  const seated = listed.filter((r) => r.status !== "waitlisted" && r.status !== "cancelled");
  const present = seated.filter((r) => r.checkedInAt !== null).length;

  const canManage = can(organizer.role, "manage_club");
  const [clubProfile, origin, positions] = await Promise.all([
    getClubProfile(clubSlug),
    appUrl(),
    loadPositionAvailability(event),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh />
      {query.creada === "publicada" && <Toast>¡Convocatoria publicada!</Toast>}
      {query.creada === "borrador" && <Toast>Borrador guardado.</Toast>}
      <EventHero
        event={{
          ...event,
          clubName: event.club.name,
          logoSrc: clubProfile?.logoKey ? clubLogoPath(clubProfile.logoKey) : null,
          primaryColor: clubProfile?.primaryColor ?? null,
          secondaryColor: clubProfile?.secondaryColor ?? null,
          taken: seats.taken,
        }}
        variant="card"
        action={
          <CopyButton
            text={`${origin}/${clubSlug}/convocatoria/${event.id}`}
            label="Link convocatoria"
            showLabel
            className={STACKED_ACTION_CLASS}
          />
        }
        showSeatsBar
        editHref={canManage ? `${basePath}/editar` : undefined}
        seats={
          <>
            <p role="status" aria-label="Cupos" className="mt-1 text-sm font-semibold">
              {seats.taken} ocupados · {seats.free} libres
            </p>
            {!status && present > 0 && (
              <span className="text-xs text-muted-foreground">
                {present} de {seated.length} asistieron
              </span>
            )}
          </>
        }
      />

      {positions && event.teamStructure && (
        <PositionSummary
          positions={positions}
          teams={event.capacity / teamSize(event.teamStructure)}
        />
      )}

      {/* HU-49: once it started, the photo of everyone who came. */}
      {!status && event.status !== "cancelled" && event.startsAt <= new Date() && (
        <GroupPhotoSection
          clubSlug={clubSlug}
          eventId={event.id}
          photoUrl={event.groupPhotoKey && clubLogoPath(event.groupPhotoKey)}
        />
      )}

      {!status && (
        <ShareImageGrid>
          {(event.status === "published" || event.status === "full") && (
            <ShareImageSection
              id="flyer-title"
              title="Flyer convocatoria"
              imagePath={`${basePath}/flyer`}
              fileName={`flyer-${event.id}.png`}
              styles={FLYER_STYLES}
            />
          )}
          {registrations.length > 0 && (
            <ShareImageSection
              id="list-title"
              title="Lista participantes"
              imagePath={`${basePath}/imagen?formato=historia`}
              fileName={`lista-${event.id}.png`}
              styles={IMAGE_STYLES}
            />
          )}
        </ShareImageGrid>
      )}

      {event.status === "published" && (
        <AddPlayerForm
          clubSlug={clubSlug}
          eventId={event.id}
          isMixed={event.category === "mixed"}
          positions={positions}
        />
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Inscritos ({active.length})</h2>
        <RegistrationFilters
          tabs={[
            { href: basePath, active: !status, label: `Todos (${active.length})` },
            ...(Object.keys(STATUS_LABELS) as RegistrationStatus[]).map((value) => ({
              href: `${basePath}?estado=${value}`,
              active: status === value,
              label: `${STATUS_LABELS[value]} (${countOf(value)})`,
            })),
          ]}
        >
          {registrations.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              {status ? "No hay inscritos con este estado." : "Todavía no hay inscritos."}
            </p>
          ) : (
            <ol aria-label="Inscritos" className="flex flex-col gap-2">
              {registrations.map((registration, index) => (
                <li
                  key={registration.id}
                  className="flex flex-col gap-2 rounded-2xl border bg-card px-3 py-2 shadow-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                      {registration.status === "waitlisted"
                        ? `E${index - waitlistStart + 1}`
                        : index + 1}
                    </span>
                    <PlayerDetailsTrigger
                      player={{
                        name: `${registration.firstName} ${registration.lastName}`.trim(),
                        gender: registration.gender,
                        position: registration.position,
                        level: registration.level,
                        phone: registration.phone,
                      }}
                      editor={
                        listEditable && registration.status !== "cancelled" ? (
                          <EditPlayerForm
                            clubSlug={clubSlug}
                            eventId={event.id}
                            registrationId={registration.id}
                            position={registration.position}
                            level={registration.level}
                            positions={positions}
                            takesSeat={registration.status !== "waitlisted"}
                          />
                        ) : undefined
                      }
                      className="min-w-0 flex-1"
                    >
                      <p className="flex items-center gap-1.5 font-medium">
                        <span className="truncate">
                          {registration.firstName} {registration.lastName}
                        </span>
                        <GenderIcon gender={registration.gender} />
                      </p>
                      {(registration.position || registration.level) && (
                        <p className="text-xs text-muted-foreground">
                          {[
                            registration.position && POSITION_LABELS[registration.position],
                            registration.level && LEVEL_LABELS[registration.level],
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </PlayerDetailsTrigger>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <div className="flex items-center gap-1">
                        {/* A plan payment has no voucher: its chip says which plan paid. */}
                        {paidWithPlan.has(registration.id) ? (
                          <PlanChip
                            playerName={`${registration.firstName} ${registration.lastName ?? ""}`.trim()}
                            {...paidWithPlan.get(registration.id)!}
                          />
                        ) : (
                          approvedVouchers.has(registration.id) && (
                            <VoucherLink
                              imageUrl={signVoucherPath(approvedVouchers.get(registration.id)!)}
                              playerName={registration.firstName}
                            />
                          )
                        )}
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs font-medium",
                            REGISTRATION_STATUS_BADGE_CLASSES[registration.status],
                          )}
                        >
                          {STATUS_LABELS[registration.status]}
                        </span>
                      </div>
                      {registration.checkedInAt && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          Asistió
                        </span>
                      )}
                    </div>
                  </div>
                  {listEditable && voucherViews.has(registration.id) && (
                    <VoucherReview
                      clubSlug={clubSlug}
                      eventId={event.id}
                      registrationId={registration.id}
                      playerName={registration.firstName}
                      reasonMaxLength={REJECTION_REASON_MAX_LENGTH}
                      {...voucherViews.get(registration.id)!}
                    />
                  )}
                  {listEditable && registration.status !== "cancelled" && (
                    <div className="flex flex-wrap gap-2 border-t pt-2">
                      {registration.status !== "waitlisted" && (
                        <CheckInButton
                          clubSlug={clubSlug}
                          eventId={event.id}
                          registrationId={registration.id}
                          checkedIn={registration.checkedInAt !== null}
                        />
                      )}
                      <RegistrationActions
                        clubSlug={clubSlug}
                        eventId={event.id}
                        registrationId={registration.id}
                        playerName={registration.firstName}
                        canMarkPaid={
                          registration.status === "pending_payment" ||
                          registration.status === "in_review"
                        }
                        canRevertToPending={registration.status === "paid"}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </RegistrationFilters>
      </section>
    </div>
  );
}
