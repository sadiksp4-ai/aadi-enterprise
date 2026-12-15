# Christmas theme

Seasonal decoration layer for the Aadi Enterprises site. Fully removable.

## Toggle

`./config.ts` → `ENABLE_CHRISTMAS_THEME = false` removes every effect
(snowfall, snow caps, fairy lights, Santa hat). Nothing else to change.

## What it adds

| Piece | Where | Notes |
| --- | --- | --- |
| Pixel snowfall | fixed canvas, `z-index: 999` | 2x2 and 4x4 squares, pixel plus-signs, 8-bit snowflakes; pure `#fff`, `image-rendering: pixelated`; `pointer-events: none` |
| Snow caps (`.xmas-snow-cap`) | top edge of `.navbar` | 96x8 tiled SVG pixel mound, measured to span About…Contact |
| Fairy lights (`.xmas-fairy-lights`) | bottom edge of `.navbar` | 18 bulbs, red/yellow/green/blue, staggered `xmas-twinkle` keyframes, same About…Contact span |
| Santa hat | top-right peak of the logo emblem | 12x10 SVG on a crisp grid, `shape-rendering: crispEdges`, brim on the orange arrowhead |

The cap and light spans are measured in `NavbarChristmas.tsx` from the
`.navbar-link` row and written to `--xmas-span-x` / `--xmas-span-w`. Below
875px the links become the mobile drawer, so the span is cleared and the
decorations fall back to full bar width.

## Accessibility

- Snow canvas is skipped entirely for `prefers-reduced-motion: reduce`.
- Bulb twinkle is disabled under the same media query (static glow instead).
- All decoration nodes are `aria-hidden` and never focusable.
- Every layer uses `pointer-events: none`, including the full-screen canvas,
  so clicks, hovers and form fields are untouched.

## Removing it completely

1. Set the flag to `false`, or
2. Delete this folder and the three mount points (see `index.ts`), plus the
   `.xmas-*` and `.navbar-logo-mark` rules if you want zero CSS left behind.
   The `.navbar-logo-mark` wrapper span around the logo image is harmless on
   its own.
