/**
 * Christmas theme — seasonal feature flag.
 *
 * ON:  festive snowfall, navbar snow caps, fairy lights and a logo Santa hat.
 * OFF: nothing mounts, no canvas, no listeners, no decoration DOM.
 *
 * To retire the theme entirely, delete this folder and the three mount points:
 *   - App.tsx            <ChristmasSnow />
 *   - Navbar.tsx         <NavbarChristmas />
 *   - Navbar.tsx         <LogoSantaHat /> inside .navbar-logo-mark
 */
export const ENABLE_CHRISTMAS_THEME = false;

export const CHRISTMAS_THEME = {
  /** Fairy-light bulbs strung across the navbar. */
  bulbCount: 18,
  /** Snowfall density: one particle per N CSS pixels of viewport area. */
  snowAreaPerParticle: 15000,
  snowMin: 34,
  snowMax: 110,
} as const;
