import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type FC,
} from "react";
import { CHRISTMAS_THEME } from "./config";
import "./ChristmasTheme.css";

/**
 * Navbar decorations: pixel snow caps along the top edge, a string of
 * twinkling fairy lights along the bottom edge, and a Santa hat for the logo.
 * Everything is decorative, aria-hidden and pointer-events: none.
 *
 * The cap and light spans are measured from the centre nav links so they sit
 * under "About … Contact" instead of running the full header width. The
 * measurement is written to CSS custom properties on the .xmas-nav wrapper;
 * when the links collapse into the mobile drawer there is no centre row to
 * follow, so the properties are cleared and CSS falls back to full width.
 */

const BULB_COLORS = ["#ff4d4d", "#ffd11a", "#33cc66", "#3399ff"] as const;

const SnowCaps: FC = () => (
  <svg
    className="xmas-snow-cap"
    width="100%"
    height="8"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <pattern
        id="xmas-snow-cap-tile"
        width="96"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <rect x="0" y="0" width="96" height="1" fill="#ffffff" fillOpacity="0.4" />
        <rect x="16" y="0" width="4" height="2" fill="#ffffff" />
        <rect x="14" y="2" width="8" height="2" fill="#ffffff" />
        <rect x="12" y="4" width="12" height="2" fill="#ffffff" />
        <rect x="10" y="6" width="16" height="2" fill="#ffffff" />
        <rect x="64" y="0" width="2" height="2" fill="#ffffff" />
        <rect x="63" y="2" width="4" height="2" fill="#ffffff" />
        <rect x="61" y="4" width="8" height="2" fill="#ffffff" />
        <rect x="60" y="6" width="10" height="2" fill="#ffffff" />
        <rect x="76" y="6" width="16" height="2" fill="#ffffff" fillOpacity="0.7" />
      </pattern>
    </defs>
    <rect width="100%" height="8" fill="url(#xmas-snow-cap-tile)" />
  </svg>
);

const FairyLights: FC = () => (
  <div className="xmas-fairy-lights" aria-hidden="true">
    {Array.from({ length: CHRISTMAS_THEME.bulbCount }, (_, index) => (
      <span
        key={index}
        className="xmas-bulb"
        style={
          {
            "--xmas-bulb": BULB_COLORS[index % BULB_COLORS.length],
            animationDelay: `${((index % 7) * 0.23 + (index % 3) * 0.09).toFixed(2)}s`,
          } as CSSProperties
        }
      />
    ))}
  </div>
);

const LogoSantaHat: FC = () => (
  <svg
    className="xmas-hat"
    viewBox="0 0 12 10"
    width="17"
    height="14"
    shapeRendering="crispEdges"
    aria-hidden="true"
    focusable="false"
  >
    {/* Cone: widens as it drops toward the brim */}
    <g fill="#e53935">
      <rect x="5" y="1" width="3" height="1" />
      <rect x="4" y="2" width="5" height="1" />
      <rect x="3" y="3" width="6" height="1" />
      <rect x="2" y="4" width="7" height="1" />
      <rect x="1" y="5" width="8" height="1" />
      <rect x="1" y="6" width="8" height="1" />
      <rect x="0" y="7" width="9" height="1" />
    </g>
    {/* Fold shadow down the trailing edge */}
    <g fill="#b71c1c">
      <rect x="8" y="3" width="1" height="1" />
      <rect x="8" y="4" width="1" height="1" />
      <rect x="9" y="5" width="1" height="1" />
      <rect x="9" y="6" width="1" height="1" />
      <rect x="9" y="7" width="1" height="1" />
    </g>
    {/* Pom */}
    <rect x="4" y="0" width="3" height="2" fill="#ffffff" />
    {/* Brim */}
    <rect x="0" y="8" width="12" height="2" fill="#ffffff" />
    <rect x="0" y="9" width="12" height="1" fill="#ececec" />
  </svg>
);

const NavbarChristmas: FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const navbar = root.closest(".navbar");
    if (!navbar) return;
    /* Only the centre text links (About … Contact) — not the search, theme
       toggle or quote CTA that share the same row. */
    const links = Array.from(
      navbar.querySelectorAll<HTMLElement>(".navbar-link")
    ).filter((el) => !el.classList.contains("navbar-cta"));
    if (links.length < 2) {
      /* No centre row to measure (unexpected): still reveal the decorations
         at the full-width fallback rather than leaving them hidden. */
      root.classList.add("xmas-nav--ready");
      return;
    }

    const measure = () => {
      const barRect = navbar.getBoundingClientRect();
      const rects = links
        .map((el) => el.getBoundingClientRect())
        .filter(
          (rect) =>
            rect.width > 0 &&
            rect.height > 0 &&
            rect.top >= barRect.top - 1 &&
            rect.bottom <= barRect.bottom + 1
        );

      /* Below 875px the links live in a fixed drawer, so there is no centre
         row to follow: clear the span and let CSS fall back to full width. */
      if (rects.length < 2) {
        root.style.removeProperty("--xmas-span-x");
        root.style.removeProperty("--xmas-span-w");
        return;
      }

      const left = Math.min(...rects.map((rect) => rect.left));
      const right = Math.max(...rects.map((rect) => rect.right));
      root.style.setProperty(
        "--xmas-span-x",
        `${Math.round(left - barRect.left)}px`
      );
      root.style.setProperty("--xmas-span-w", `${Math.round(right - left)}px`);
    };

    measure();
    /* Reveal on the next frame: the span is already written to the custom
       properties, so the decorations appear at their final width instead of
       transitioning in from full width on mount. */
    const revealFrame = window.requestAnimationFrame(() => {
      root.classList.add("xmas-nav--ready");
    });

    const observer = new ResizeObserver(measure);
    observer.observe(navbar);
    links.forEach((el) => observer.observe(el));
    window.addEventListener("resize", measure);
    /* Web-font swap changes link widths after first paint. */
    void document.fonts?.ready.then(measure).catch(() => {});

    return () => {
      window.cancelAnimationFrame(revealFrame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      root.classList.remove("xmas-nav--ready");
    };
  }, []);

  return (
    <div ref={rootRef} className="xmas-nav" aria-hidden="true">
      <SnowCaps />
      <FairyLights />
    </div>
  );
};

export { NavbarChristmas, SnowCaps, FairyLights, LogoSantaHat };
