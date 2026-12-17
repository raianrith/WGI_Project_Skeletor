import type { PaidPlatformId } from "@/lib/paid";

/** Monday-start weeks. A week that crosses a month stays one bar. */
export type IsoSpendWeek = {
  from: string;
  to: string;
  label: string;
  note: string;
  costs: Partial<Record<PaidPlatformId, number>>;
  conversions: Partial<Record<PaidPlatformId, number>>;
};

export const pqIsoWeeks: IsoSpendWeek[] = [
  week("2026-09-14", "2026-09-20", "Sep 14", "", 1256.31, 6, 632.93, 20),
  week("2026-09-21", "2026-09-27", "Sep 21", "", 1420.88, 11, 664.07, 6),
  week("2026-09-28", "2026-10-04", "Sep 28", "Week of Sep 28: includes Oct 1–4", 857.16, 4, 632.45, 12),
  week("2026-10-05", "2026-10-11", "Oct 5", "", 1482.06, 11, 681.8, 22),
  week("2026-10-12", "2026-10-18", "Oct 12", "", 2174.12, 18, 826.55, 12),
  week("2026-10-19", "2026-10-25", "Oct 19", "", 1133.19, 8, 612.79, 18),
  week("2026-10-26", "2026-11-01", "Oct 26", "Week of Oct 26: includes Nov 1", 88.49, 0, 362.45, 6),
  week("2026-11-02", "2026-11-08", "Nov 2", "", 517.53, 0, 588.17, 16),
  week("2026-11-09", "2026-11-15", "Nov 9", "", 1097.9, 11, 888.49, 10),
  week("2026-11-16", "2026-11-22", "Nov 16", "", 1986.38, 12, 1012.82, 18),
  week("2026-11-23", "2026-11-29", "Nov 23", "", 1065.29, 2, 355.86, 4),
  week("2026-11-30", "2026-12-06", "Nov 30", "Week of Nov 30: includes Dec 1–6", 1274.69, 6, 189.78, 4),
  week("2026-12-07", "2026-12-13", "Dec 7", "", 1202.38, 4, 535.43, 6),
  week("2026-12-14", "2026-12-20", "Dec 14", "Week of Dec 14: December 14 only", 97.1, 0, 0, 0),
];

function week(
  from: string,
  to: string,
  label: string,
  note: string,
  googleCost: number,
  googleConv: number,
  microsoftCost: number,
  microsoftConv: number,
): IsoSpendWeek {
  return {
    from,
    to,
    label,
    note,
    costs: { google: googleCost, microsoft: microsoftCost },
    conversions: { google: googleConv, microsoft: microsoftConv },
  };
}
