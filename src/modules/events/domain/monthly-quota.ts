/** HU-50: events the club created this calendar month and how many its plan allows (null = no limit). */
export interface MonthlyEventUsage {
  used: number;
  limit: number | null;
}

export const remainingThisMonth = ({ used, limit }: MonthlyEventUsage): number =>
  limit === null ? Infinity : Math.max(0, limit - used);
