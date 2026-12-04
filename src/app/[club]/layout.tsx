import type { Metadata } from "next";
import { getClubProfile } from "@/modules/clubs";

/** A club set to "solo con link" opens for anyone with the link, but search engines skip it. */
export async function generateMetadata({ params }: LayoutProps<"/[club]">): Promise<Metadata> {
  const club = await getClubProfile((await params).club);
  if (club && !club.isListed) return { robots: { index: false, follow: false } };
  return {};
}

export default function ClubLayout({ children }: LayoutProps<"/[club]">) {
  return children;
}
