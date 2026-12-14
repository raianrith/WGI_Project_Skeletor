---
name: Project Skeletor
description: A cool glassy dashboard. Frost type on a bath ground, with one ice edge for the unsettled fact.
colors:
  ice: "#7ec8c3"
  frost: "#d7e6e4"
  quiet: "#8aa3a6"
  bath: "#0e1618"
  steel: "#1c2a2c"
  pool: "#1a3336"
  line: "#d7e6e42e"
  wash: "#d7e6e40c"
  veil: "#d7e6e40f"
typography:
  display:
    fontFamily: "Figtree, \"Segoe UI\", sans-serif"
    fontSize: "clamp(3.4rem, 6vw, 5.25rem)"
    fontWeight: 700
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Figtree, \"Segoe UI\", sans-serif"
    fontSize: "clamp(2.6rem, 5vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Figtree, \"Segoe UI\", sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Figtree, \"Segoe UI\", sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  label:
    fontFamily: "Figtree, \"Segoe UI\", sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.04em"
rounded:
  full: "50%"
spacing:
  control: "8px"
  inset: "16px"
  stack: "28px"
  gutter: "40px"
  target: "44px"
components:
  decision:
    textColor: "{colors.frost}"
    padding: "2px 0 2px 22px"
  action:
    textColor: "{colors.ice}"
    height: "{spacing.target}"
    padding: "0"
  action-hover:
    textColor: "{colors.frost}"
    height: "{spacing.target}"
    padding: "0"
  filter:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.frost}"
    padding: "0 14px"
    height: "{spacing.target}"
  filter-hover:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ice}"
    padding: "0 14px"
    height: "{spacing.target}"
  filter-pressed:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.bath}"
    padding: "0 14px"
    height: "{spacing.target}"
  nav-link:
    textColor: "{colors.frost}"
    padding: "0 10px"
    height: "{spacing.target}"
  nav-link-selected:
    textColor: "{colors.ice}"
    padding: "0 10px"
    height: "{spacing.target}"
  field:
    backgroundColor: "{colors.bath}"
    textColor: "{colors.frost}"
    padding: "0 8px"
    height: "{spacing.target}"
  status-field:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.frost}"
    padding: "0 14px"
    height: "{spacing.target}"
  radio:
    backgroundColor: "transparent"
    rounded: "{rounded.full}"
    height: "18px"
    width: "18px"
  radio-checked:
    backgroundColor: "{colors.ice}"
    rounded: "{rounded.full}"
    height: "18px"
    width: "18px"
  sheet:
    backgroundColor: "{colors.wash}"
    padding: "0"
  notice:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.frost}"
    padding: "12px 14px"
  skip:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.bath}"
    padding: "8px 12px"
---

# Design System: Project Skeletor

## Overview

**Creative North Star: "Quench"**

Quench is a cool glass dashboard. The ground is bath, a near-black green, with a pool of deeper teal in the top-right corner. Reading type is frost. The week sits on frosted sheets: a faint frost wash, a backdrop blur, and a full hairline. The rail is steel, blurred the same way, and stuck to the viewport.

Ice is the only cut. It draws the decision edge, sets the decision figure, marks the selected section, and singles out the held row. The decision itself is a short heading, one figure, one sentence, and one action. When the section changes, that edge draws downward into place.

Figtree is the only face, self-hosted, from the rail to the large figure. Numerals are tabular. The glass stays square. The audience control is the only circle. The interface is type, rules, and glass.

**Key Characteristics:**

- Bath ground with a pool of light in the top-right corner
- Frost for reading, quiet for support and for unheld rows
- One ice edge on the decision, the selected section, and the held row
- Data on frosted sheets with blur and a full hairline
- Figtree, self-hosted, with tabular numerals
- Square glass, with a circular audience radio

## Colors

The palette is a cold bath: near-black green ground, frost type, and one ice accent.

### Primary

- **Ice** (#7ec8c3): The cold edge. It is the 3px decision rule, the decision figure, the selected rail section, the held table row, the pressed filter, the action at rest, the wordmark, the checked audience radio, the skip link, text selection, the native accent, and the scrollbar thumb. Focus is a 2px ice outline, 3px outside the element.

### Neutral

- **Frost** (#d7e6e4): Primary reading color on the bath. Decision headings, sheet text, rail links at rest, captions, and chart labels.
- **Quiet** (#8aa3a6): Support reading. The decision sentence, section ledes, account meta, table headers, the sample mark, and every table row that is not the hold. A disabled field uses quiet for its type.
- **Bath** (#0e1618): The page ground, the account field, the pressed filter's type, the checked radio's center, and the color of type when ice is the ground (selection, skip link). `color-scheme` is dark.
- **Steel** (#1c2a2c): The rail. It is mixed to 86% over transparent, then blurred, so the bath shows through the glass.
- **Pool** (#1a3336): The single light in the ground. A radial of 900px by 480px sits at the top-right corner and fades to transparent at 60%. It is not a surface fill.
- **Hairline** (#d7e6e42e): Frost at low opacity. The 1px rule on the rail, sheets, notices, filters, fields, and table rows.
- **Sheet wash** (#d7e6e40c): Frost fainter still. The fill of regions, the chart, and filters and status fields at rest.
- **Notice veil** (#d7e6e40f): A slightly stronger frost wash, used only by the stand-in notice.

### Named Rules

**The One Cold Edge Rule.** Ice is the decision edge, the decision figure, the selected section, the held row, the pressed filter, the resting action, the wordmark, the checked radio, the skip link, selection, and focus. It does not fill a sheet.

**The Quiet Row Rule.** A table row without a hold is quiet. The row that contains the hold is ice at weight 700. The hold stays singular so the unsettled fact can be seen.

## Typography

**Display Font:** Figtree (with Segoe UI, then sans-serif)
**Body Font:** Figtree (with Segoe UI, then sans-serif)
**Label/Mono Font:** Figtree. There is no separate mono face. Numerals use tabular figures.

**Character:** One grotesque, cool and quiet, tight on the figures and loose on the labels. Figtree is self-hosted as `app/fonts/figtree-latin.woff2` and `app/fonts/figtree-latin-ext.woff2`, weights 400–700, `font-display: swap`.

### Hierarchy

- **Display** (700, clamp(3.4rem, 6vw, 5.25rem), line-height 0.9, tracking -0.04em): The decision figure, in ice. It is the unsettled fact, set under the decision heading.
- **Headline** (700, clamp(2.6rem, 5vw, 4.25rem), line-height 0.95, tracking -0.04em): The sheet metric, in frost, under a section heading.
- **Title** (600, 1.75rem, line-height 1.1, tracking -0.03em): The decision heading above the figure. Sheet section headings step down to 1.35rem, weight 650, line-height 1.2, tracking -0.02em.
- **Body** (400, 1.0625rem, line-height 1.45): Reading copy, with tabular numerals on the whole body. The decision sentence stops at 46ch. A section lede stops at 66ch. The account name is 1.05rem at weight 650; its meta line is 0.95rem, weight 400, in quiet.
- **Label** (700, 0.78rem, tracking 0.04em, uppercase): Table headers and sort controls, in quiet. The sample mark is 0.75rem, weight 600, the same tracking, also quiet and uppercase. The wordmark is 0.8rem, weight 700, tracking 0.16em, uppercase, in ice.

### Named Rules

**The One Face Rule.** Figtree is the only family, from the wordmark to the decision figure to chart labels. Segoe UI is the fallback, then sans-serif. Weights stay inside the self-hosted range, 400 to 700.

## Layout

The app is a row: a 240px rail, then the work column. The rail is sticky, full viewport height, padded 28px 16px 20px, and it scrolls on its own. It holds the wordmark, the open client, the section links (a column with a 2px gap), and the audience switch pinned to the bottom with `margin-top: auto`.

The work column opens with the decision, padded 36px 40px 0, then the sheet, padded 28px 40px 72px. Regions and the chart stack at 28px. The first section heading on a sheet pulls up to an 8px top margin; later headings use 36px. Controls share a 44px minimum height. Filter groups wrap with an 8px gap.

Below 800px the app becomes a column. The rail is static, full width, and auto height. Section links sit in one horizontal row that scrolls. The audience switch gains 12px of top margin. Decision and sheet padding collapse to 20px on the sides, and the action's 25px left margin drops to zero.

### Named Rules

**The Edge Draws Down Rule.** The decision copy is named `decision` for a view transition. The incoming copy reveals from the top over 460ms on cubic-bezier(0.16, 1, 0.3, 1), from a full bottom clip to fully open. Reduced motion removes that animation.

## Elevation & Depth

Depth is frosted glass on a dark ground. The page itself is bath plus the pool radial. The rail is steel at 86% opacity with an 18px backdrop blur and a hairline on its right edge. Regions and the chart are the sheet wash, an 18px blur, a full hairline, and one soft drop. The notice uses a 16px blur and the veil wash, and it does not take the drop. Focus is a ring, not a lift.

### Shadow Vocabulary

- **Sheet drop** (`box-shadow: 0 16px 36px #00000040`): The only shadow. It sits under regions and the chart.

### Named Rules

**The Frosted Sheet Rule.** A data surface is wash, blur, and a full hairline together. The drop is 0 16px 36px at 25% black, and only regions and the chart receive it. The rail blurs at 18px on steel. The notice blurs at 16px and stays shadowless.

## Shapes

Corners on the glass are left unset, so sheets, filters, fields, the action, and the rail read square. The audience radio is the exception: an 18px circle with a 2px ice ring and, when checked, an ice fill with an 8px bath center. Chart swatches are 18px by 8px rectangles. The action's arrow is a 16px open stroke, two segments, in the current color.

### Named Rules

**The Square Glass Rule.** Frosted sheets, filters, fields, and the action stay square. The only round form is the audience radio.

## Components

### Decision

The signature of the dashboard. A 3px ice rule on the left, 22px of inset, 2px of vertical padding. One heading, one ice figure, one quiet sentence at 46ch. The block carries the view-transition name `decision`, so a section change draws the new edge down over 460ms. Reduced motion holds it still.

### Action

Ice type, weight 700, minimum height 44px, with a 10px gap before a 16px stroke arrow. It sits 18px under the decision and 25px in from the decision's left edge on wide screens; that inset is 0 below 800px. Hover turns the type frost. Focus is the ice outline.

### Filters

Wash ground, frost type, hairline border, weight 600, minimum height 44px, padding 0 14px. Pressed is an ice ground, bath type, and an ice border. Hover on an unpressed filter turns the border and the type ice; the wash stays. Groups wrap on an 8px gap.

### Navigation

The rail is 240px of steel glass. The wordmark is ice, tracked uppercase, at 0.8rem. Links are frost at 72% opacity, weight 600, minimum height 44px, padding 0 10px. The selected link and the hovered link are ice at full opacity. Below 800px the links are a sideways scrolling row. The skip link is ice with bath type, weight 700, padding 8px 12px, parked above the viewport until it is focused, then 12px from the top.

### Audience radio

An 18px circle, 2px ice border, transparent until checked. Checked fills with ice and centers an 8px bath dot. Each label row is at least 44px tall, weight 600, with an 8px gap. The legend is weight 700.

### Sheets

Regions and the chart share the frosted sheet: wash, hairline, 18px blur, and the sheet drop. A region can scroll horizontally. The chart is padded 16px 16px 8px. A caption is weight 700, padding 16px 16px 0, aligned left. Empty copy is a quiet block, max 46ch, with the heading's top margin removed.

### Tables

Cells are padded 14px 16px. Headers are quiet, uppercase, 0.78rem, weight 700, tracking 0.04em, with a hairline under the header row. Body rows close with a hairline; the last row drops it. Numeric columns align right. Rows without a hold are quiet. The row that contains the hold is ice at weight 700. The sample mark sits beside a figure in quiet uppercase at 0.75rem. Sort controls inherit the header style and clear their own border and padding.

### Fields

The account switch in the rail is bath, frost type, a hairline, weight 600, minimum height 44px, padding 0 8px, full width of the account block. Status selects on the sheet use the filter box: wash, hairline, weight 600, padding 0 14px. A disabled status field keeps that box and sets the type to quiet, with a not-allowed cursor. Focus is the ice outline.

### Notice

The stand-in note. Veil wash, hairline, 16px blur, padding 12px 14px, max-width 68ch. No drop shadow.

### Chart

One spend chart lives on the frosted sheet. Labels are frost at 12px. Gridlines are frost at 25% opacity. Strokes are 2.5px: #e7eef3, #6d8a8c, and ice for the held series. Legend swatches are 18px by 8px, with a 16px gap between items. Those two extra strokes belong to this chart.

### Focus

`:focus-visible` is a 2px solid ice outline, offset 3px, on every element. Text selection is an ice ground with bath type. The scrollbar thumb is ice and the track is bath.

## Do's and Don'ts

### Do:

- **Do** ground the page on bath (#0e1618) and the pool radial: 900px by 480px of #1a3336 at the top-right, transparent by 60%.
- **Do** keep ice (#7ec8c3) to the cold edge: the 3px decision rule, the decision figure, the selected section, the held row, the pressed filter, the action at rest, the wordmark, the checked radio, the skip link, text selection, and the 2px focus outline at a 3px offset.
- **Do** put tables and the chart on a frosted sheet: wash #d7e6e40c, 18px backdrop blur, a 1px hairline #d7e6e42e, and the soft drop 0 16px 36px #00000040.
- **Do** use self-hosted Figtree (latin and latin-ext, weights 400–700) and tabular numerals on the body.
- **Do** keep controls at least 44px tall.
- **Do** reveal the incoming decision from the top in 460ms on cubic-bezier(0.16, 1, 0.3, 1), and drop that animation when the user prefers reduced motion.

### Don't:

- **Don't** fill the decision with a band of color. The edge is the 3px ice rule, and the figure is ice type on the bath.
- **Don't** use ice as a sheet, a table ground, or an unpressed filter.
- **Don't** round sheets, filters, fields, or the action. The audience radio is the only circle.
- **Don't** set unheld rows in frost or ice. They stay quiet so one hold can read.
- **Don't** add a hard offset shadow. The only shadow is the soft drop under regions and charts.
- **Don't** introduce a second family or a raster image. Chart labels are Figtree. The spend chart's other strokes (#e7eef3 and #6d8a8c) stay inside that chart.
