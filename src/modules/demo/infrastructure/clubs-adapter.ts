import { findClubDemoFlag } from "@/modules/clubs";
import type { DemoClubLookup } from "../application/ports";

export const demoClubLookup: DemoClubLookup = { find: findClubDemoFlag };
