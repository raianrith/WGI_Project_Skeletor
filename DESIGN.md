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

<!-- impeccable:design-map -->
Name: Project Skeletor
Colors: primary: ice #7ec8c3; neutral: frost #d7e6e4; neutral: quiet #8aa3a6; neutral: bath #0e1618; neutral: steel #1c2a2c; neutral: pool #1a3336; neutral: line #d7e6e42e; neutral: wash #d7e6e40c (+1 more in the sidecar)
Fonts: Figtree (display, headline, title, body, label)
Spacing: control 8px, inset 16px, stack 28px, gutter 40px, target 44px
Radius: full 50%
North Star: "Quench"
Rules:
- The One Cold Edge Rule. Ice is the decision edge, the decision figure, the selected section, the held row, the pressed filter, the resting action, the wordmark, the checked radio, the skip link, selection, and focus.
- The Quiet Row Rule. A table row without a hold is quiet.
- The One Face Rule. Figtree is the only family, from the wordmark to the decision figure to chart labels.
- The Edge Draws Down Rule. The decision copy is named `decision` for a view transition.
- The Frosted Sheet Rule. A data surface is wash, blur, and a full hairline together.
- The Square Glass Rule. Frosted sheets, filters, fields, and the action stay square.
Elevation:
- Sheet drop: 0 16px 36px #00000040
Don't:
- Don't fill the decision with a band of color.
- Don't use ice as a sheet, a table ground, or an unpressed filter.
- Don't round sheets, filters, fields, or the action.
- Don't set unheld rows in frost or ice.
- Don't add a hard offset shadow.
- Don't introduce a second family or a raster image.
Do:
- Do ground the page on bath (#0e1618) and the pool radial: 900px by 480px of #1a3336 at the top-right, transparent by 60%.
- Do keep ice (#7ec8c3) to the cold edge: the 3px decision rule, the decision figure, the selected section, the held row, the pressed filter, the action at rest, the wordmark, the checked radio, the skip link, text selection, and the 2px focus outline at a 3px offset.
- Do put tables and the chart on a frosted sheet: wash #d7e6e40c, 18px backdrop blur, a 1px hairline #d7e6e42e, and the soft drop 0 16px 36px #00000040.
- Do use self-hosted Figtree (latin and latin-ext, weights 400–700) and tabular numerals on the body.
- Do keep controls at least 44px tall.
- (+1 more)
Map: app/fonts/figtree-latin.woff2
Map: app/fonts/figtree-latin-ext.woff2
Full: .impeccable/design-full.md (read a section when you need its detail)
