---
name: Distro
description: Distro design system v4. White and lavender, one purple, flat panels, a serif display face on the landing page only.
colors:
  background: "#FFFFFF"
  surface: "#FFFFFF"
  light-purple: "#F4F1FF"
  lavender: "#EFEAFF"
  charcoal: "#1F2430"
  charcoal-muted: "#5B6270"
  border: "#E8E4F7"
  primary: "#6D5EF7"
  primary-hover: "#5A4CE0"
  primary-text: "#5646D6"
  secondary: "#8B7CFF"
  primary-foreground: "#FFFFFF"
  success: "#1B8A5A"
  success-surface: "#E8F7EF"
  warning: "#9A6B00"
  warning-surface: "#FDF3DC"
  destructive: "#C4304B"
  destructive-surface: "#FCE9EC"
typography:
  display:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 5vw, 4.75rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  h1:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  h2:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
  mono:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.8125rem"
    fontWeight: 450
    lineHeight: 1.4
    fontFeature: "'tnum' 1, 'zero' 1"
rounded:
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "1.75rem"
  full: "9999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  6: "1.5rem"
  8: "2rem"
  12: "3rem"
  16: "4rem"
  24: "6rem"
  32: "8rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1.5rem"
    height: "2.75rem"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.lg}"
    padding: "2rem"
---

# Design System v4: Distro

Supersedes v3 (glass, gradient mesh, floating cards, parallax). v4 follows the CUPA app pattern for the dashboard and an editorial landing page. It removes decoration that carried no meaning.

## 1. Principles

- One brand colour, `#6D5EF7`, applied without exceptions. Text stays neutral charcoal `#1F2430`.
- Premium means restraint and hierarchy. Cards do not float, glow or lift. Hover changes colour, never position.
- Nothing shown that is not true. No sample names, amounts, counts, logos or testimonials. Empty values are a dash.
- Say each thing once. One headline per page names one transformation.
- No black backgrounds and no dark sections. White is the surface of record.

## 2. Color

Tokens are in the frontmatter. Three surfaces: white `background`, lavender `light-purple` for active states, and `canvas` `#F8F7FD` behind dashboard pages. `secondary` `#8B7CFF` is decorative only (gradient stops) and never a text or small-fill colour. Status colours name a payment state and nothing else.

## 3. Typography

- Geist for interface text, Geist Mono for addresses, hashes and amounts. Every figure uses tabular numerals (`.num`).
- Instrument Serif for display headlines on the landing page only (`font-serif`). Never inside the dashboard.
- Headings 600 weight with negative tracking in the dashboard. Body 1rem or 0.875rem, line height 1.5 to 1.65.

## 4. Surfaces

- **Panel** (`components/ui/panel.tsx`): `rounded-2xl`, 1px `border`, white. Title row, then a `border-soft` divider, then the body. Flat, no shadow.
- **Page header** (`components/ui/page-header.tsx`): the brand field (`.hero-field`) with the Distro mark set large and cut by the card edge. The mark is the one element only this brand has.
- **Status** (`components/ui/status.tsx`): plain text with a dot. Only an active run pulses, and reduced motion stills it.
- Money reads like a document: label, amount first, full address, network, fee, transaction link.

## 5. Dashboard shell

On desktop one framed white panel on a grey surround: sidebar (logo, New distribution, nav, wallet) and a `canvas` pane where the page scrolls. On a phone it is a header with a menu. Check every screen at phone width. The logo returns to the landing page.

## 6. Landing page

A centred hero with a serif headline, one primary pill button with an arrow, and the dashboard shown in a browser window on the brand field (`.brand-field`). The window is built from real layout with dashes for values. Sections after the hero: how it works, the guarantees, FAQ, a closing band. Copy comes from what is live today. Scheduled runs are marked as not live. No audit claim, because the contracts are not audited.

A faint dot texture sits behind the hero only (`.dot-texture`).

## Landing rhythm

Sections alternate white and lavender (`light-purple`). Cards take the opposite tint: lavender cards on white, brand-field cards and a white card on lavender. The footer is lavender with four columns.

## Glass

Glass (`.glass-card`) appears once on the landing page: the review card above the product window, on the brand field, never on white. The closing band is flat: one headline and one button, no watermark. Blur applies from 768px up. Phones get a plain translucent panel.

## 7. Motion

Motion serves state changes only. Honour `prefers-reduced-motion` in CSS and in JavaScript animation. No scroll reveals, parallax or animated backgrounds.

## 8. Do's and Don'ts

Do: use the panel, status and page header components; keep numbers tabular; mark unfinished features "Soon" or remove them; check contrast numerically.

Don't: add glow blobs, gradient meshes, glass cards, hover lifts, icon tiles, eyebrow pills, numbered markers, tinted status pills, check-circle success headers, em dashes in copy, or any control that does nothing.
