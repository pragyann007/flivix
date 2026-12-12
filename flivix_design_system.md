---
name: "Flivix — Editorial Press Studio"
description: "Editorial brutalism meets tactile studio canvas: warm archival paper surfaces, crisp carbon ink borders, crimson press primary, and ochre highlights."
---

## Overview

Flivix is an AI publishing studio built for educational creators who reject generic AI slop. The interface feels like a physical printmaker's proofing table crossed with a technical node graph: warm archival paper surfaces, razor-sharp 0px brutalist frames, 2px carbon ink borders, and deliberate crimson-and-ochre press accents. Every screen prioritizes structural clarity, live document fidelity, and unmistakable human-in-the-loop control.

## Colors

The palette pairs warm archival stone surfaces with deep carbon ink (`#1B1C19`), a saturated crimson press primary (`#93000B` / `#B91C1C`) for publishing actions, ochre (`#904D00` / `#FE932C`) for human-in-the-loop checkpoints and highlights, and blueprint cobalt (`#00497F`) for pipeline nodes and technical diagrams.

```yaml
colors:
  ink: "#1B1C19"
  success: "#166534"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#904D00"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#93000B"
    on-primary: "#FFFFFF"
    primary-container: "#B91C1C"
    on-primary-container: "#FFFFFF"
    secondary: "#904D00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FE932C"
    on-secondary-container: "#1B1C19"
    tertiary: "#00497F"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#0061A6"
    on-tertiary-container: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF9F4"
    on-background: "#1B1C19"
    surface: "#FBF9F4"
    surface-dim: "#DCDAD5"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3EE"
    surface-container: "#F0EEE9"
    surface-container-high: "#EAE8E3"
    surface-container-highest: "#E4E2DD"
    on-surface: "#1B1C19"
    surface-variant: "#E4E2DD"
    on-surface-variant: "#474743"
    outline: "#1B1C19"
    outline-variant: "#C8C6C2"
    inverse-surface: "#1B1C19"
    inverse-on-surface: "#FBF9F4"
    inverse-primary: "#FFB4AB"
  dark:
    primary: "#FFB4AB"
    on-primary: "#690005"
    primary-container: "#B91C1C"
    on-primary-container: "#FFEDEA"
    secondary: "#FFB77D"
    on-secondary: "#4D2600"
    secondary-container: "#D97707"
    on-secondary-container: "#1B1C19"
    tertiary: "#A0CAFF"
    on-tertiary: "#003259"
    tertiary-container: "#0061A6"
    on-tertiary-container: "#EAF1FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131411"
    on-background: "#E4E2DD"
    surface: "#131411"
    surface-dim: "#0E0E0C"
    surface-bright: "#30312D"
    surface-container-lowest: "#0E0E0C"
    surface-container-low: "#1B1C19"
    surface-container: "#1F201D"
    surface-container-high: "#2A2A27"
    surface-container-highest: "#353532"
    on-surface: "#E4E2DD"
    surface-variant: "#30312D"
    on-surface-variant: "#C8C6C2"
    outline: "#ACABA7"
    outline-variant: "#474743"
    inverse-surface: "#E4E2DD"
    inverse-on-surface: "#1B1C19"
    inverse-primary: "#B91C1C"
```

## Typography

High-contrast editorial pairing: **Playfair Display** brings authoritative book-publishing gravitas to titles and chapter headings, **Poppins** keeps studio controls and body copy crisp and geometric, and **Spline Sans Mono** grounds API routes, chunk counts, token metrics, and pipeline timestamps in technical precision.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.25px
  label-md:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.5px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first studio layout anchored by a persistent left rail (`240px`) for the 5-stage publishing flow (`01 Knowledge`, `02 Persona`, `03 Pipeline`, `04 Studio`, `05 Export`) and a full-bleed asymmetric work canvas with 2px structural dividers. An 8px base rhythm governs all gutters and card padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

No soft drop shadows or glassmorphism. Depth is constructed physically through tonal paper steps (`surface` -> `surface-container-low` -> `surface-container-lowest`), crisp `2px solid` carbon ink borders (`border-light-outline`), and hard `4px 4px 0px #1B1C19` offset ink shadows reserved strictly for primary press buttons and active checkpoint banners.

## Shapes

Sharp 0px brutalist corners across all structural frames, cards, inputs, and buttons (`rounded-none`), paired with `2px` micro-chamfers only on inline status tags when needed.

```yaml
rounded:
  none: 0px
  DEFAULT: 0px
  sm: 2px
  md: 2px
  lg: 4px
  full: 9999px
```

## Motion & Micro-interaction

Mechanical press feel: primary buttons translate `2px, 2px` on active press to seat into their hard ink shadow. Stage transitions are crisp and immediate (`100ms`), with zero decorative looping animations.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Direct, printshop-confident, zero AI buzzwords. Use concrete publishing verbs (`Ingest Source`, `Synthesize Persona`, `Approve Outline`, `Revise Section`, `Render Print PDF`). Never use "Seamlessly", "Elevate", or "Magic". Display chunk counts, token budgets, and page counts in tabular monospace.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
