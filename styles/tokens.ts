/** Design tokens for WGI 360. Hex lives here; CSS variables in styles/tokens.css mirror these names. */

export const color = {
  bgPage: "#F6F7F9",
  bgCard: "#FFFFFF",
  border: "#E6EAEE",
  borderStrong: "#D0D5DD",
  textPrimary: "#101828",
  textSecondary: "#475467",
  textMuted: "#98A2B3",
  teal50: "#EAF6F4",
  teal100: "#DCEFEC",
  teal200: "#B3E1DA",
  teal300: "#86CDC3",
  teal400: "#55B3A7",
  teal500: "#2B8C82",
  teal600: "#1F6F67",
  teal700: "#17534D",
  positive: "#1E7B3A",
  positiveBg: "#E7F6EC",
  negative: "#B42318",
  negativeBg: "#FDECEC",
  warning: "#9A5B00",
  warningBg: "#FEF4E2",
} as const;

export const type = {
  pageTitle: { size: 24, line: 32, weight: 600 },
  section: { size: 16, line: 24, weight: 600 },
  cardTitle: { size: 14, line: 20, weight: 500 },
  kpiLarge: { size: 32, line: 40, weight: 600 },
  kpiSmall: { size: 24, line: 32, weight: 600 },
  body: { size: 14, line: 20, weight: 400 },
  meta: { size: 12, line: 16, weight: 400 },
} as const;

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  10: 40,
  card: 24,
  cardGap: 16,
  headingGap: 12,
  sectionGap: 40,
  page: 32,
} as const;

export const radius = {
  card: 12,
  control: 8,
  pill: 999,
} as const;

export const shadow = {
  card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
} as const;

export const tealRamp = [
  color.teal600,
  color.teal500,
  color.teal400,
  color.teal300,
  color.teal200,
] as const;
