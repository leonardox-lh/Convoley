import { History } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VolleyballLoader } from "@/components/volleyball";
import { InfiniteEventList } from "../../../convocatorias/infinite-event-list";
import { EmptyTab } from "../empty-tab";
import { loadMorePastEventsAction } from "./actions";
import { loadPastEventCards } from "./past-event-cards";

type Params = PageProps<"/[club]/pasadas">["params"];

export const metadata: Metadata = { title: "Convocatorias pasadas · Convoley" };

/** convoley.pe/<club>/pasadas: the dates already played, newest first, loading more on scroll. */
export default function PastEventsPage({ params }: PageProps<"/[club]/pasadas">) {
  return (
    <main className="p-4">
      <Suspense fallback={<VolleyballLoader />}>
        <PastEvents params={params} />
      </Suspense>
    </main>
  );
}

async function PastEvents({ params }: { params: Params }) {
  const slug = (await params).club;
  const firstPage = await loadPastEventCards(slug, 0);
  if (!firstPage) notFound();

  return (
    <section aria-labelledby="past-heading" className="flex flex-col gap-3">
      <h2 id="past-heading" className="text-lg font-semibold">
        Convocatorias pasadas
      </h2>
      {firstPage.cards.length === 0 ? (
        <EmptyTab icon={History}>Este club todavía no tiene convocatorias jugadas.</EmptyTab>
      ) : (
        <InfiniteEventList
          initial={firstPage.cards}
          hasMore={firstPage.hasMore}
          // One column, like the club's upcoming events.
          listClassName="grid gap-3"
          loadMore={loadMorePastEventsAction.bind(null, slug)}
        />
      )}
    </section>
  );
}
