/** A seat-holding registration, as the registrants report needs it. */
export interface RegistrantRow {
  userId: string | null;
  firstName: string;
  lastName: string;
  phone: string | null;
}

export interface RankedRegistrant {
  name: string;
  phone: string | null;
  timesRegistered: number;
}

/** Same person across events: their account, else their phone, else their name. */
function personKey(row: RegistrantRow): string {
  if (row.userId) return `user:${row.userId}`;
  if (row.phone) return `phone:${row.phone}`;
  return `name:${`${row.firstName} ${row.lastName}`.trim().toLowerCase()}`;
}

/** Who registered how many times, most frequent first (ties by name). */
export function rankRegistrants(rows: RegistrantRow[]): RankedRegistrant[] {
  const byPerson = new Map<string, RankedRegistrant>();
  for (const row of rows) {
    const key = personKey(row);
    const known = byPerson.get(key);
    if (known) {
      known.timesRegistered += 1;
      known.phone ??= row.phone;
      continue;
    }
    byPerson.set(key, {
      name: `${row.firstName} ${row.lastName}`.trim(),
      phone: row.phone,
      timesRegistered: 1,
    });
  }
  return [...byPerson.values()].sort(
    (a, b) => b.timesRegistered - a.timesRegistered || a.name.localeCompare(b.name, "es"),
  );
}
