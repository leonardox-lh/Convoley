import type { ClubProfileProps } from "../domain/club-profile";
import type { PaymentApp } from "../domain/payment-settings";
import type { ClubRole } from "../domain/permissions";
import type { LogoContentType } from "../domain/logo";

export interface ClubProfile extends ClubProfileProps {
  slug: string;
  logoKey: string | null;
}

export interface ClubRepository {
  /**
   * Creates the club with the user as owner and admin and a "General" community.
   * Throws ClubSlugTakenError, or ClubAlreadyOwnedError if the user already owns one (also under races).
   */
  createWithAdmin(input: {
    slug: string;
    profile: ClubProfileProps;
    logoKey: string | null;
    adminUserId: string;
  }): Promise<void>;
  ownsClub(userId: string): Promise<boolean>;
  findProfile(slug: string): Promise<ClubProfile | null>;
  /**
   * A new `slug` moves the club to that link and keeps the old one redirecting to it.
   * Throws ClubSlugTakenError if another club has it (also under races).
   */
  updateProfile(
    slug: string,
    changes: Partial<ClubProfileProps & { logoKey: string; slug: string }>,
  ): Promise<void>;
  /** The club's current slug for a link it had before a rename, or null. */
  findRenamedSlug(oldSlug: string): Promise<string | null>;
}

/** Public files: logos are shown to anyone, unlike payment vouchers. */
export interface LogoStorage {
  save(logo: { key: string; bytes: Uint8Array; contentType: LogoContentType }): Promise<void>;
  /** The stored logo, or null if there is none with that key. */
  read(key: string): Promise<{ body: ReadableStream; contentType: LogoContentType } | null>;
}

export interface Community {
  id: string;
  name: string;
  /** Events and weekly templates that block deleting it. */
  eventCount: number;
  recurringEventCount: number;
}

export interface CommunityRepository {
  findClubId(clubSlug: string): Promise<string | null>;
  /** Oldest first, so "General" (created with the club) leads. */
  list(clubId: string): Promise<Community[]>;
  /** Throws CommunityNameTakenError if the club already has that name. */
  create(clubId: string, name: string): Promise<void>;
  /** Throws CommunityNameTakenError if the club already has that name. */
  rename(id: string, name: string): Promise<void>;
  /** Throws CommunityInUseError if events belong to it. */
  delete(id: string): Promise<void>;
}

export interface ClubPaymentSettings {
  paymentApp: PaymentApp | null;
  paymentPhone: string | null;
  paymentHolderName: string | null;
  paymentQrKey: string | null;
  /** HU-22: see domain/service-fee.ts. */
  serviceFeeFixedCents: number;
  serviceFeePercentBps: number;
  /** HU-30: see domain/cancellation-policy.ts. */
  cancellationDeadlineHours: number | null;
}

export interface PaymentSettingsRepository {
  /** Null when the club doesn't exist. */
  find(clubSlug: string): Promise<ClubPaymentSettings | null>;
  update(clubSlug: string, changes: Partial<ClubPaymentSettings>): Promise<void>;
}

export interface ClubMemberView {
  userId: string;
  name: string | null;
  email: string | null;
  role: ClubRole;
  /** Created the club: no other admin can remove them. */
  isOwner: boolean;
}

export interface PendingInvitation {
  id: string;
  clubId: string;
  clubSlug: string;
  clubName: string;
  role: ClubRole;
  expiresAt: Date;
  usedAt: Date | null;
}

/** HU-33: invitations and the members they create. */
export interface ClubMemberRepository {
  findClubId(clubSlug: string): Promise<string | null>;
  createInvitation(input: {
    clubId: string;
    role: ClubRole;
    tokenHash: string;
    expiresAt: Date;
    createdByUserId: string;
  }): Promise<void>;
  findInvitation(tokenHash: string): Promise<PendingInvitation | null>;
  /**
   * Marks the invitation used and adds the member, atomically; false if it was used meanwhile.
   * An existing member keeps their role.
   */
  acceptInvitation(input: { invitationId: string; userId: string; now: Date }): Promise<boolean>;
  listMembers(clubId: string): Promise<ClubMemberView[]>;
  removeMember(clubId: string, userId: string): Promise<void>;
}
