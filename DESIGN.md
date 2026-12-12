---
version: alpha
name: BozkırEdu Design Language
description: Reconstructed design language from https://mtal.bozkiredu.org governing BozkırEdu Not (not.bozkiredu.org).
colors:
  surface-page: "#ffffff"
  surface-subtle: "#f5f5f5"
  surface-elevated: "#ebebeb"
  ink-primary: "#000000"
  ink-secondary: "#4a4a4a"
  ink-muted: "#6e6e6e"
  border-hairline: "#dcdcdc"
  border-strong: "#000000"
  inv-bg: "#000000"
  inv-ink: "#ffffff"
  inv-muted: "#c8c8c8"
typography:
  sans:
    fontFamily: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  mono:
    fontFamily: '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Consolas, monospace'
  display:
    fontFamily: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif'
    fontSize: 48px
    lineHeight: 52.8px
    fontWeight: 400
    letterSpacing: -0.025em
  body:
    fontFamily: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif'
    fontSize: 16px
    lineHeight: 25.6px
    fontWeight: 400
  heading-card:
    fontFamily: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif'
    fontSize: 18px
    lineHeight: 28px
    fontWeight: 700
    letterSpacing: -0.025em
rounded:
  panel: 16px
  card: 12px
  control: 8px
  chip: 6px
spacing:
  card-padding: 20px
---

## Overview

Reconstructed draft of the BozkırEdu visual system observed on `https://mtal.bozkiredu.org` and applied to BozkırEdu Not (`https://not.bozkiredu.org`). Pure monochrome architectural surfaces, high-contrast ink hierarchy, self-hosted Plus Jakarta Sans Variable paired with JetBrains Mono Variable, and zero decorative color accents.

## Colors

Use pure black (`{colors.ink-primary}`) and pure white (`{colors.surface-page}`) as the structural foundation, stepped with neutral subtle (`{colors.surface-subtle}`) and elevated (`{colors.surface-elevated}`) fills. Reserve inverted high-contrast surfaces (`{colors.inv-bg}` with `{colors.inv-ink}`) for primary actions, active selections, icon badges, and closing CTA banners.

## Themes

| Token | Saf Beyaz (`paper`) | Saf Siyah OLED (`oled`) | Sıcak Kâğıt (`warm`) | Mürekkep Gri (`slate`) | Arşiv Sepya (`sepia`) | Defter Yeşili (`sage`) | Yüksek Kontrast (`contrast`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `--surface-page` | `#ffffff` | `#000000` | `#faf8f4` | `#121417` | `#f3ecd8` | `#f3f6f3` | `#ffffff` |
| `--surface-subtle` | `#f5f5f5` | `#141414` | `#f1ece2` | `#1a1e24` | `#e8dec5` | `#e6ece7` | `#f2f2f2` |
| `--surface-elevated` | `#ebebeb` | `#222222` | `#e6dfd1` | `#242a33` | `#dfd2b3` | `#d8e3db` | `#e5e5e5` |
| `--ink-primary` | `#000000` | `#ffffff` | `#1c1917` | `#eceff4` | `#2b2318` | `#142018` | `#000000` |
| `--ink-secondary` | `#4a4a4a` | `#b0b0b0` | `#4b4642` | `#b6beca` | `#4f4230` | `#35483b` | `#121212` |
| `--ink-muted` | `#6e6e6e` | `#858585` | `#635d57` | `#919aa8` | `#62533e` | `#485c4e` | `#1f1f1f` |
| `--border-hairline` | `#dcdcdc` | `#2b2b2b` | `#d6cec0` | `#2f3640` | `#c7b896` | `#c2d1c6` | `#000000` |
| `--border-strong` | `#000000` | `#ffffff` | `#1c1917` | `#eceff4` | `#2b2318` | `#142018` | `#000000` |

## Typography

Use `{typography.sans.fontFamily}` for all headings, UI controls, and reading surfaces. Pair regular weight (`400`) display headlines with bold-italic (`800 italic`) emphasis phrases to mirror the BozkırEdu wordmark rhythm. Reserve `{typography.mono.fontFamily}` with `tabular-nums` for counters, keyboard caps, step indices, file extensions, and status metadata.

## Layout

Use a translucent sticky header (`backdrop-filter: blur(12px)`, disabled in Low-RAM mode) over a dot-grid hero surface (`20px × 20px` dot matrix). Organize landing sections into 2-column hero, 4-column principle cards, 3-column numbered feature cards (`01`–`06`), 4-column control cards, and a full-width inverted CTA banner.

## Elevation & Depth

Combine hairline borders (`{colors.border-hairline}`) with subtle multi-layered shadows (`--shadow-card`, `--shadow-card-hover`, `--shadow-elevated`) and top specular highlights (`--surface-specular`). Disable all shadows and backdrop blur under Low-RAM mode (`data-motion="reduced"`).

## Shapes

Use four concentric radius levels: `{rounded.panel}` for outer windows and banners, `{rounded.card}` for content cards, `{rounded.control}` for buttons and inputs, and `{rounded.chip}` for tags and inner tab items.
