export type FunnelStage = {
  label: string;
  contacts: number;
};

export type DealStatus = {
  open: number;
  won: number;
  lost: number;
  blank: number;
};

export type FunnelCampaign = {
  id: string;
  name: string;
  impressions: number;
  clicks: number;
  contacts: number;
  stages: FunnelStage[];
  deals: number;
  dealStatus: DealStatus;
};

export type FunnelPlatform = {
  id: "google" | "microsoft";
  label: string;
  campaigns: FunnelCampaign[];
};

// November 2026. Impressions and clicks are the ad platforms. Contacts are distinct
// HubSpot people with an ad interaction in America/Chicago, counted on each campaign
// they touched. Lifecycle stage and deals come from raw_pq_hubspot.contacts, a
// 450-person file last modified October 4 through December 7, 2026. A deal is a
// contact with num_associated_deals > 0. The warehouse has no contact-to-deal
// association, so this is not "deals created by the click."
export const novemberFunnels: FunnelPlatform[] = [
  {
    id: "google",
    label: "Google Ads",
    campaigns: [
      { id: "24407683358", name: "WG-Oven Sales", impressions: 2639, clicks: 181, contacts: 158, stages: [{ label: "Opportunity", contacts: 11 }, { label: "Sales Qualified Lead", contacts: 2 }, { label: "Not In The Contacts File", contacts: 145 }], deals: 11, dealStatus: { open: 4, won: 0, lost: 1, blank: 6 } },
      { id: "24402485964", name: "WG-Ovens By Type", impressions: 2392, clicks: 156, contacts: 126, stages: [{ label: "Not In The Contacts File", contacts: 126 }], deals: 0, dealStatus: { open: 0, won: 0, lost: 0, blank: 0 } },
      { id: "24434948789", name: "WG-Oven Sales-DSA", impressions: 1195, clicks: 73, contacts: 64, stages: [{ label: "Sales Qualified Lead", contacts: 3 }, { label: "Not In The Contacts File", contacts: 61 }], deals: 0, dealStatus: { open: 0, won: 0, lost: 0, blank: 0 } },
      { id: "24407683343", name: "WG-Ovens By Industry", impressions: 798, clicks: 50, contacts: 37, stages: [{ label: "Opportunity", contacts: 2 }, { label: "Sales Qualified Lead", contacts: 2 }, { label: "Not In The Contacts File", contacts: 33 }], deals: 2, dealStatus: { open: 0, won: 0, lost: 0, blank: 2 } },
      { id: "24402485943", name: "WG-Branding", impressions: 160, clicks: 45, contacts: 35, stages: [{ label: "Sales Qualified Lead", contacts: 1 }, { label: "Not In The Contacts File", contacts: 34 }], deals: 0, dealStatus: { open: 0, won: 0, lost: 0, blank: 0 } },
      { id: "990956149", name: "search | brand", impressions: 0, clicks: 0, contacts: 7, stages: [{ label: "Not In The Contacts File", contacts: 7 }], deals: 0, dealStatus: { open: 0, won: 0, lost: 0, blank: 0 } },
    ],
  },
  {
    id: "microsoft",
    label: "Microsoft Advertising",
    campaigns: [
      { id: "533690057", name: "WG-Oven Sales", impressions: 13078, clicks: 475, contacts: 375, stages: [{ label: "Opportunity", contacts: 5 }, { label: "Sales Qualified Lead", contacts: 1 }, { label: "Not In The Contacts File", contacts: 369 }], deals: 5, dealStatus: { open: 3, won: 0, lost: 1, blank: 1 } },
      { id: "533690055", name: "WG-Ovens By Type", impressions: 5000, clicks: 135, contacts: 111, stages: [{ label: "Opportunity", contacts: 3 }, { label: "Sales Qualified Lead", contacts: 2 }, { label: "Not In The Contacts File", contacts: 106 }], deals: 3, dealStatus: { open: 1, won: 0, lost: 1, blank: 1 } },
      { id: "533690054", name: "WG-Branding", impressions: 4757, clicks: 164, contacts: 145, stages: [{ label: "Opportunity", contacts: 5 }, { label: "Sales Qualified Lead", contacts: 3 }, { label: "Not In The Contacts File", contacts: 137 }], deals: 5, dealStatus: { open: 2, won: 0, lost: 1, blank: 2 } },
      { id: "533690056", name: "WG-Ovens By Industry", impressions: 4526, clicks: 166, contacts: 141, stages: [{ label: "Opportunity", contacts: 4 }, { label: "Sales Qualified Lead", contacts: 2 }, { label: "Not In The Contacts File", contacts: 135 }], deals: 4, dealStatus: { open: 1, won: 0, lost: 0, blank: 3 } },
      { id: "533694948", name: "WG-Oven Sales-DSA", impressions: 2161, clicks: 63, contacts: 57, stages: [{ label: "Opportunity", contacts: 1 }, { label: "Not In The Contacts File", contacts: 56 }], deals: 1, dealStatus: { open: 1, won: 0, lost: 0, blank: 0 } },
      { id: "533158337", name: "search | sales", impressions: 0, clicks: 0, contacts: 2, stages: [{ label: "Not In The Contacts File", contacts: 2 }], deals: 0, dealStatus: { open: 0, won: 0, lost: 0, blank: 0 } },
    ],
  },
];
