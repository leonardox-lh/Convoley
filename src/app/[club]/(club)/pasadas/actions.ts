"use server";

import { z } from "zod";
import { loadPastEventCards } from "./past-event-cards";

const inputSchema = z.object({ clubSlug: z.string().min(1), offset: z.number().int().min(0) });

/** The next page of the club's played events, for the list that loads more as you scroll. */
export async function loadMorePastEventsAction(clubSlug: string, offset: number) {
  const input = inputSchema.parse({ clubSlug, offset });
  return (await loadPastEventCards(input.clubSlug, input.offset)) ?? { cards: [], hasMore: false };
}
