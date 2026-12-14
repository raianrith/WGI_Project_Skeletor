# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js. Chosen so the template sits closer to a deployed app than a static page.

## Users

Primary: a client-side marketing lead at one Weidert client, opening their own secure space to see how marketing is performing and what to do next. They must never see another client's data.

Secondary: a Weidert strategist, reviewing every client in one internal view, including QA and whether each source is fresh enough to show the client.

## Product Purpose

Project Skeletor is Weidert Group's client dashboard. It turns the agency's weekly marketing data into a shared place where each client sees only their own performance, and Weidert sees every client with data-freshness checks. Success is a client who can read the week without a slide deck, and a strategist who can tell a stale source from a real result before the meeting.

## Positioning

The warehouse is Weidert's. Airbyte loads each client's raw platform data on a weekly cadence. A curated layer is what the dashboards read. The same dashboard templates apply to every client; the secure space changes, the layout does not.

## Operating Context

Weidert is a marketing agency. Clients are manufacturers and other B2B companies. The first live client is Precision Quincy (precisionquincy.com), an industrial oven and retrofit manufacturer in South Beloit, Illinois. Raw tables already exist in the Supabase project Airbyte Ingestion, organization Project Skeletor, for GA4, Google Search Console, HubSpot, Google Ads, LinkedIn Ads, LinkedIn organic, LinkedIn pages, Microsoft Ads (manual), Bing Webmaster Tools, Semrush, Screaming Frog, and Google Tag Manager. The curated layer is not built yet. This template uses labeled sample numbers, not those tables.

## Capabilities and Constraints

The template is a working shell of the product, not a connection to Supabase. Every figure is synthetic and must stay labeled as sample data.

Dashboard set for the template, expanded from the original titles because Weidert runs full-funnel marketing, not only paid media:

- Home: five sections for the open account, Paid media, Search and SEO, Website, Social, and Pipeline. Each section uses the catalog fields from the sources that belong there. Strategists also see a client comparison at the top of each section. A client who opens Home sees only their own account.
- Briefing: cost for the open client in the selected window, split by source field.
- Paid media: Google Ads, LinkedIn Ads, Microsoft Advertising. Cost, clicks, impressions, CTR, average CPC, conversions, and campaigns.
- Website and search: Google Analytics 4 sessions, active users, bounce rate, average session duration, and Google Search Console clicks, impressions, and average position.
- Pipeline: HubSpot open deals, open deal value, and new contacts first touch, plus quiet deals.
- Social: LinkedIn Pages (organic) follower count, follower gain, impression count, and engagement.
- Programs: a named marketing program and what each source contributed.
- Sources: freshness and QA for every connected platform. Always visible to strategists. Clients see a short freshness line, not the internal QA board.

One comparison control covers this week against last week, this month against last month, and the last six months (November against June, plus a June–November cost chart). Campaign and program tables that are four weeks ending Nov 30 say so, so they are not mixed with the selected window.

Client view and strategist view are both in the template. Strategist view may show additional sample clients only when they are labeled as stand-ins, not as real Weidert accounts. Metric titles follow the source catalog. The catalog is the field dictionary, not client performance.

Undecided: authentication, row-level security policies, the curated schema, and which real clients follow Precision Quincy.

## Brand Commitments

The product name is Project Skeletor. The agency is Weidert Group. The user asked for the template to look elegant, modern, and aesthetic. No logo, palette, or typeface was made binding.

## Evidence on Hand

- Live warehouse: Supabase project Airbyte Ingestion (`pqurlrdspqoipafjozko`), organization Project Skeletor. Raw Precision Quincy tables only. Do not treat row counts from that warehouse as dashboard figures until a curated layer exists.
- Public site: https://precisionquincy.com/
- No client testimonials, pricing, or performance claims are approved for the product. Demonstration numbers in the template are synthetic.

## Product Principles

- One template, one client space. Adding a client does not invent a new layout.
- Freshness is part of the number. A metric without its source date is incomplete.
- Strategists see the seams. Clients see the result, plus enough freshness to trust it.
- Sample data stays marked sample until it is replaced by the curated layer.
