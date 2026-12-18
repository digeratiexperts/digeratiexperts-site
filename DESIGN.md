---
name: Digerati Experts
description: Approved Arizona website direction for managed IT, cybersecurity and client services.
colors:
  primary: "#c7005d"
  primary-deep: "#a6004c"
  paper: "#f6f0ea"
  surface: "#faf6f1"
  ink: "#0e0d12"
  body: "#313036"
  icon: "#d90066"
  line: "#d8cfc9"
  on-primary: "#ffffff"
typography:
  body:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.45
    letterSpacing: "-0.022em"
rounded:
  button: "0.48em"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.button}"
    padding: "0.86em 1.27em"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
---

# Digerati Experts website

## Overview

This is a reference for the approved public redesign. [Design authority](design/DESIGN-AUTHORITY.md) governs changes. Follow [the approved site direction](docs/design/de-next-homepage.md) and the route styles in `client/src/approved/`. The tokens above describe the homepage in `home.css`. Keep specialized surfaces distinct.

## Colors and typography

Warm ivory sets off graphite text. Magenta identifies the next action. Keep Inter and its existing responsive type scale. Preserve the input, navigation and reading sizes when adjusting headline wraps. Check contrast and visible keyboard focus on both light and dark backgrounds.

## Layout

- Home introduces the company. Reserve the glass server composition for its hero. The dark service strip is specific to that composition.
- Services and industries explain a decision. Use an appropriate workflow, record or example. A law office might review who can open a case file when an attorney leaves.
- Pricing and store pages support comparison. Keep assumptions, exclusions, totals and actions close together.
- Resources and legal pages favor comfortable reading and navigation. Booking, support and account pages prioritize the next task, clear feedback and recovery from errors.

## Components and imagery

Use `DE_LOGO_PRIMARY` on light surfaces and `DE_LOGO_REVERSE` on dark surfaces from `client/src/lib/brandAssets.ts`. Keep the original artwork, proportions and contrast. Never redraw, recolor or replace the supplied logos with text.

Use the route classification in `studioFor.ts`. Retain familiar controls and purposeful state indicators. Compare adjacent pages side by side for repeated artwork, identical grids and predictable sequences of panels. If a visual adds no information, omit it.

## Review

Treat detector warnings as prompts for inspection. Keep the approved typeface and verify selected states with a keyboard. Review rendered screens at 390, 768 and 1440 CSS pixels. Follow the gallery and repeated artwork checks in [the site QA notes](docs/design/de-next-homepage.md). Check the full task before sign-off.
