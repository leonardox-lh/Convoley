export interface DemoClubLookup {
  /** The club's link and whether it is marked as demo; null if it doesn't exist. */
  find(clubId: string): Promise<{ slug: string; isDemo: boolean } | null>;
}

export interface DemoSeeder {
  /** Replaces the club's content with the demo's, keeping the club and its organizers. */
  reset(clubSlug: string): Promise<void>;
}
