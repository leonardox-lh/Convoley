import { Prisma } from "@/generated/prisma/client";
import type { TeamStructure } from "../domain/team-structure";

/** Prisma writes SQL NULL to a Json column only with DbNull, not with a plain null. */
export const toTeamStructureColumn = (structure: TeamStructure | null | undefined) =>
  structure ?? Prisma.DbNull;

/** Only `validateTeamStructure`d values are written, so the stored shape is trusted. */
export const fromTeamStructureColumn = (value: Prisma.JsonValue) =>
  (value ?? null) as TeamStructure | null;
