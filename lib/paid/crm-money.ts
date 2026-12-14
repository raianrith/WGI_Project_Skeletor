/** Precision Quincy paid CRM, after the click.
 *
 *  A deal counts only when its create date is on or after that contact's first
 *  ad interaction on the campaign. Campaign rows count each deal once per
 *  campaign. Platform figures count each deal once per platform. The total
 *  counts each deal once, even when contacts touched both platforms.
 *
 *  PQ November 2026, before this rule vs after:
 *  - Open pipeline $790,003.49 → $790,003.49
 *  - Closed-won $0 → $0
 *  - Deals in the join 31 → 31
 *  - Excluded as created before the click: 0 deals ($0 open)
 *  - Excluded as a cross-platform duplicate: 0 deals (Google 15 + Microsoft 16 = 31)
 *  October drops 8 pre-click deals, all with $0 still open, so October open
 *  pipeline is unchanged at $1,111,509.33 for Google.
 */

export type PaidCrm = {
  contactsWithDeal: number;
  open: number;
  won: number;
};

export const novemberCampaignAttribution: Record<string, PaidCrm> = {
  "24407683358": { contactsWithDeal: 13, open: 546910.35, won: 0 },
  "24407683343": { contactsWithDeal: 2, open: 0, won: 0 },
  "533690056": { contactsWithDeal: 5, open: 202367.2, won: 0 },
  "533690057": { contactsWithDeal: 6, open: 39512.78, won: 0 },
  "533690054": { contactsWithDeal: 5, open: 1213.16, won: 0 },
  "533690055": { contactsWithDeal: 3, open: 0, won: 0 },
  "533694948": { contactsWithDeal: 1, open: 0, won: 0 },
};

export const novemberPlatformAttribution: Record<"google" | "microsoft", PaidCrm> = {
  google: { contactsWithDeal: 15, open: 546910.35, won: 0 },
  microsoft: { contactsWithDeal: 16, open: 243093.14, won: 0 },
};

export const novemberTotalAttribution: PaidCrm = {
  contactsWithDeal: 31,
  open: 790003.49,
  won: 0,
};

/** Deals whose contacts touched both platforms. They stay in each platform and count once in the total. */
export const novemberSharedDeals = 0;

export function rollupAttribution(ids: readonly ("google" | "microsoft")[]): PaidCrm {
  const unique = [...new Set(ids)];
  if (unique.includes("google") && unique.includes("microsoft")) return novemberTotalAttribution;
  if (unique.length === 1) return novemberPlatformAttribution[unique[0]];
  return { contactsWithDeal: 0, open: 0, won: 0 };
}

/** October Google, same post-click rule, for like-for-like CRM deltas. */
export const octoberGoogleCrm = {
  contacts: 554,
  deals: 24,
  open: 1111509.33,
  won: 0,
};
