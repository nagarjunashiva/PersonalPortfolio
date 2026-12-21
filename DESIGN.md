---
name: Nagarjuna Shiva — Graphic-Novel Studio System
description: Spider-Verse meets Editorial Graphic Novel interactive portfolio design system across 2D HUD, cel-shaded 3D studio, and neural storyboard canvas.
colors:
  void-2am: "#0b0b0d"
  paper-2am: "#141419"
  ink-newsprint: "#f4efe6"
  graphite-stroke: "#1f1f24"
  vermilion-2am: "#ff3b1d"
  cyan-blueprint: "#38f2ff"
  paper-daylight: "#f3ede2"
  india-ink: "#111114"
  cobalt-daylight: "#1b5cff"
  vermilion-daylight: "#e02f14"
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', 'Arial Narrow', sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Archivo Variable', system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "'JetBrains Mono Variable', ui-monospace, monospace"
    fontSize: "0.76rem"
    fontWeight: 700
    letterSpacing: "0.06em"
rounded:
  none: "0px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
components:
  comic-btn:
    backgroundColor: "{colors.paper-2am}"
    textColor: "{colors.ink-newsprint}"
    rounded: "{rounded.none}"
    padding: "8px 14px"
  comic-btn-accent:
    backgroundColor: "{colors.vermilion-2am}"
    textColor: "{colors.void-2am}"
    rounded: "{rounded.none}"
    padding: "8px 14px"
  comic-btn-cyan:
    backgroundColor: "{colors.cyan-blueprint}"
    textColor: "{colors.void-2am}"
    rounded: "{rounded.none}"
    padding: "8px 14px"
---

# Design System: Nagarjuna Shiva Portfolio

## Overview
**Creative North Star: "Spider-Verse Meets Editorial Graphic Novel"**
Every visual surface—the 2.5s comic cold open, the always-visible Editorial HUD, the cel-shaded 3D Madurai studio, the articulated avatar rig, and the Brain Universe storyboard canvas—shares one inked graphic-novel material system. Dual frame-rate choreography pairs 60–120fps physics and camera damping with deliberate 12fps ("on twos") comic accents.

**Key Characteristics:**
- 3-band crisp cel shading (`NearestFilter`) + inverted-hull `BackSide` ink outlines + subtle screen-space Ben-Day halftone dithering.
- Zero soft drop shadows: all elevation uses sharp `2px` ink borders and hard `4px 4px 0` offset ink blocks.
- Seamless day/night inversion synchronizing DOM CSS custom properties (`data-theme="2am" | "daylight"`) with Three.js lighting and avatar props.

## Colors
Two calibrated ink-and-paper modes: **2:00 AM Studio Mode** (default nocturnal workstation) and **Daylight Studio Mode** (sunlit paper stock).

### Primary / Secondary / Neutral
- **Deep Ink Charcoal** (`#0b0b0d`): Primary 2:00 AM backdrop and shadow ink.
- **Warm Comic Newsprint** (`#f4efe6`): Primary 2:00 AM ink text, comic highlights, and crisp borders.
- **Vermilion Ink** (`#ff3b1d` / `#e02f14`): Primary kinetic emphasis, cut markers, and active CTA plates.
- **Blueprint Cyan / Cobalt** (`#38f2ff` / `#1b5cff`): X-Ray lens, neural strands, wireframe debug telemetry, and IST indicator accents.
- **Warm Paper Stock** (`#f3ede2`) & **India Ink** (`#111114`): Daylight studio surface and primary ink.

### Named Rules
**The Synchronized Ink Rule.** Toggling the desk lamp or studio window updates `data-theme` on `:root` and simultaneously shifts Three.js directional/rim lighting, sky backdrop, and avatar headphones.

## Typography
**Display / Body / Label-Mono Fonts:** `Bricolage Grotesque Variable`, `Archivo Variable`, and `JetBrains Mono Variable` (all self-hosted via `@fontsource-variable`).

### Hierarchy
- **Display** (`800`, up to `clamp(4rem, 11vw, 8.5rem)` in Cold Open / `2.75rem` case titles, `-0.03em` to `-0.05em` tracking): Comic headers, dates, and SFX callouts.
- **Body** (`400`, `1rem`, `1.5` line-height, `68ch` max measure): Editorial summaries and technical breakdowns.
- **Label-Mono** (`600–700`, `0.72rem–0.84rem`, `tabular-nums`): Live Madurai IST clock, HUD buttons, telemetry, and node tags.

## Layout
Full-viewport spatial stage on desktop (`>= 768px`) pinned under a recruiter-safe `EditorialHUD` (`max-width: 1560px`). Below `768px`, collapses cleanly into `MobileWebtoon.tsx` with `100svh` vertical comic beats and a `scroll-snap-type: x mandatory` Brain Hub card deck.

## Elevation & Depth
**Hard-Offset Ink Rule.** Interactive cards, drawers, and buttons use `box-shadow: 4px 4px 0 var(--shadow-color)` (`2px 2px 0` on compact chips and `:active` press states) with zero Gaussian blur.

## Shapes
Sharp architectural `0px` comic panel corners (`border: 2px solid var(--ink-border)`), contrasted intentionally with circular diegetic X-Ray reticles (`999px`) and central neural core badges.

## Components
- **EditorialHUD:** Fixed top bar with wordmark button, `24 FPS // MADURAI` live IST clock, direct `WORK / REEL / ABOUT / CONTACT` actions, `[SFX: OFF/ON]`, and `2:00 AM / DAYLIGHT` toggle.
- **XRayCursor:** Desktop fine-pointer circular reticle driven by `gsap.quickTo` (`transform`-only), expanding on the Avatar head with `[ ENTER MIND ]`.
- **CaseStudyModal:** GSAP `Flip` editorial sheet with procedural canvas stage, metrics grid, and `ESC` interruption.
- **ArsenalDrawer:** Slide-over bio, skill chips, `REPLAY ORIGIN` action, and one-click email clipboard copy.

## Do's and Don'ts
### Do:
- **Do** keep all hover transforms gated behind `@media (hover: hover) and (pointer: fine)`.
- **Do** use `THREE.Timer`, `dpr={[1, 2]}`, and pause R3F `frameloop` when covered by `BrainCanvas` or modals.
- **Do** ensure every animated dive and modal reverses cleanly on `Escape`.

### Don't:
- **Don't** mix PBR realism with cel-shaded comic meshes or soft blurred SaaS glass cards.
- **Don't** initialize `AudioContext` before the user explicitly unmutes `[SFX: ON]`.
- **Don't** ship generic `scale(0)` or `ease-in` UI transitions.
