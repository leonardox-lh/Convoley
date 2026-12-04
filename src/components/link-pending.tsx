"use client";

import { useLinkStatus } from "next/link";
import { VolleyballLoader } from "./volleyball";

/**
 * Inside a <Link>: the bouncing ball from the tap until the next page shows. loading.tsx alone
 * only shows once the route was prefetched, and a link low on the page often isn't yet.
 */
export function LinkPending({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? <VolleyballLoader className="py-2" /> : children;
}
