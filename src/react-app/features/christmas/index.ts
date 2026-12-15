/**
 * Christmas theme public surface.
 *
 * Mount points:
 *   App.tsx     {ENABLE_CHRISTMAS_THEME ? <ChristmasSnow /> : null}
 *   Navbar.tsx  {ENABLE_CHRISTMAS_THEME ? <NavbarChristmas /> : null}
 *   Navbar.tsx  {ENABLE_CHRISTMAS_THEME ? <LogoSantaHat /> : null}
 */
export { default as ChristmasSnow } from "./ChristmasSnow";
export { NavbarChristmas, LogoSantaHat } from "./NavbarChristmas";
export { ENABLE_CHRISTMAS_THEME, CHRISTMAS_THEME } from "./config";
