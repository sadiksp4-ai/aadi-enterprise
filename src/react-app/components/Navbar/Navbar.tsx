import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Search } from "lucide-react";
import "./Navbar.css";
import { getAssetUrl } from "../../utils";
import { EnquiryDrawer } from "../EnquiryDrawer";
import GlobalSearch from "../Search/GlobalSearch";
import { MorphingButton } from "../ui/morphing-button";
import { DirectionalTooltip } from "../ui/directional-tooltip";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle";
import {
  ENABLE_CHRISTMAS_THEME,
  LogoSantaHat,
  NavbarChristmas,
} from "../../features/christmas";

const NAV_LINKS = [
  { to: "/about", label: "About" },
  { to: "/products", label: "Products" },
  { to: "/catalogs", label: "Catalogues" },
  { to: "/clients", label: "Clients" },
  { to: "/partners", label: "Partners" },
  { to: "/contact", label: "Contact" },
];

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const openedSearchFromMenu = useRef(false);
  const location = useLocation();

  const toggleMenu = () => {
    setIsMenuOpen((open) => !open);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  const openSearch = () => {
    openedSearchFromMenu.current = isMenuOpen;
    if (isMenuOpen) {
      setIsMenuOpen(false);
      window.requestAnimationFrame(() => setIsSearchOpen(true));
      return;
    }
    setIsSearchOpen(true);
  };

  const handleSearchOpenChange = (open: boolean) => {
    setIsSearchOpen(open);
    if (!open && openedSearchFromMenu.current) {
      openedSearchFromMenu.current = false;
      window.requestAnimationFrame(() => {
        document
          .querySelector<HTMLButtonElement>(".hamburger")
          ?.focus({ preventScroll: true });
      });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Close the mobile menu on route change and lock body scroll while open.
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <nav
      className={`navbar fixed top-0 left-0 z-[1000] flex w-full items-center justify-between border-b backdrop-blur-md transition-all duration-300 ${
        isScrolled ? "navbar--scrolled py-3" : "py-4"
      }`}
    >
      {ENABLE_CHRISTMAS_THEME ? <NavbarChristmas /> : null}
      <Link to="/" className="navbar-logo-link" onClick={closeMenu} aria-label="Aadi Enterprises — home">
        <span className="navbar-logo-mark">
          <img
            src={getAssetUrl("logo.webp")}
            alt=""
            className="navbar-logo-img"
            width={44}
            height={40}
            decoding="async"
          />
          {ENABLE_CHRISTMAS_THEME ? <LogoSantaHat /> : null}
        </span>
        <span className="navbar-logo-text">
          <span className="navbar-logo-name">Aadi Enterprises</span>
          <span className="navbar-logo-tag">Hospitality Solutions</span>
        </span>
      </Link>
      <div className={`navbar-links${isMenuOpen ? " active" : ""}`} id="primary-navigation">
        {NAV_LINKS.map(({ to, label }) => {
          const isActive =
            location.pathname === to ||
            (to === "/catalogs" && location.pathname.startsWith("/catalog/"));
          return (
            <Link
              key={to}
              to={to}
              onClick={closeMenu}
              className={`navbar-link font-medium ${isActive ? "active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
        <button
          type="button"
          className="navbar-search-trigger"
          onClick={openSearch}
          aria-label="Search the website"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search size={18} aria-hidden="true" />
          <span className="navbar-search-label">Search</span>
        </button>
        <div className="navbar-theme">
          <span className="navbar-theme-label" aria-hidden="true">
            Appearance
          </span>
          <ThemeToggle />
        </div>
        <MorphingButton
          idleText="Request a Quote"
          variant="primary"
          className="navbar-cta text-xs sm:text-sm"
          onClick={() => setIsQuoteOpen(true)}
        />
      </div>
      <DirectionalTooltip content={isMenuOpen ? "Close menu" : "Open menu"} side="bottom" delayDuration={200}>
        <button
          type="button"
          className={`hamburger${isMenuOpen ? " open" : ""}`}
          onClick={toggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          <span className="bar"></span>
          <span className="bar"></span>
          <span className="bar"></span>
        </button>
      </DirectionalTooltip>

      <EnquiryDrawer open={isQuoteOpen} onOpenChange={setIsQuoteOpen} />
      <GlobalSearch
        open={isSearchOpen}
        onOpenChange={handleSearchOpenChange}
      />
    </nav>
  );
};

export default Navbar;
