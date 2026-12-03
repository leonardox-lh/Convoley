import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { CopyButton } from "@/components/copy-button";
import { PageHeadingLoading } from "@/components/page-heading";
import { ScrollToTop } from "@/components/scroll-to-top";
import { appUrl } from "@/lib/app-url";
import { loadEventPreview } from "./event-preview";
import { STACKED_ACTION_CLASS } from "../../../event-hero";
import { PublicEventHero, PublicEventSteps } from "./public-event-hero";

type Props = LayoutProps<"/[club]/convocatoria/[event]">;

/** The event's header and its three steps stay put; only the step's page below loads. */
export default function PublicEventLayout({ children, params }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pb-10">
      {/* Mounted once per event: moving between its steps keeps the scroll as Next does. */}
      <ScrollToTop />
      {/* Sign-ups, payments and scores show up without reloading. */}
      <AutoRefresh />
      {/* No ball here: the page below shows its own, and two would load at once. */}
      <Suspense fallback={<PageHeadingLoading loader={false} />}>
        <EventHeader params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function EventHeader({ params }: Pick<Props, "params">) {
  const { club, event: eventId } = await params;
  const [event, origin] = await Promise.all([loadEventPreview(club, eventId), appUrl()]);
  if (!event) notFound();
  return (
    <>
      <PublicEventHero
        club={club}
        event={event}
        action={
          <CopyButton
            text={`${origin}/${club}/convocatoria/${event.id}`}
            label="Link convocatoria"
            showLabel
            className={STACKED_ACTION_CLASS}
          />
        }
      />
      <PublicEventSteps club={club} clubId={event.clubId} eventId={event.id} />
    </>
  );
}
