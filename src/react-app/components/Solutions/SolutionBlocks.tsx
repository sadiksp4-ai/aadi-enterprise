import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Breadcrumbs, { type BreadcrumbItem } from "../Products/Breadcrumbs";
import WhatsAppIcon from "../WhatsAppIcon";
import { usePrefersReducedMotion } from "../../lib/use-reduced-motion";
import {
  heroReveal,
  revealItem,
  SECTION_VIEWPORT,
  staggerParent,
} from "../../lib/catalogue-motion";
import {
  trackCatalogueOpen,
  trackEmailClick,
  trackPhoneClick,
  trackWhatsAppClick,
} from "../../lib/analytics";
import { BUSINESS_FACTS } from "../../data/seo-meta";
import {
  buildFaqSchema,
  faqSchemaId,
  type SolutionFaq,
} from "../../data/solutions-faqs";
import { WHATSAPP_DISPLAY_NUMBER, getWhatsAppUrl } from "../../utils/whatsapp";
import "./SolutionLanding.css";

const TEL_HREF = `tel:${BUSINESS_FACTS.phone.replace(/[^+\d]/g, "")}`;

/* -------------------------------------------------------------------------
 * Tracked WhatsApp CTA — uses the existing GA4 helper directly and opts out
 * of the delegated link listener so one click is counted once.
 * ---------------------------------------------------------------------- */

interface TrackedWhatsAppLinkProps {
  readonly message: string;
  readonly label: string;
  readonly productContext: string;
  readonly className?: string;
  readonly children: ReactNode;
}

export const TrackedWhatsAppLink: React.FC<TrackedWhatsAppLinkProps> = ({
  message,
  label,
  productContext,
  className = "px-btn px-btn-outline",
  children,
}) => (
  <a
    href={getWhatsAppUrl(message)}
    target="_blank"
    rel="noopener noreferrer"
    className={className}
    data-analytics-manual="true"
    onClick={() =>
      trackWhatsAppClick({
        label,
        productOrCatalogue: productContext,
      })
    }
  >
    <WhatsAppIcon size={16} />
    {children}
  </a>
);

/* -------------------------------------------------------------------------
 * Hero
 * ---------------------------------------------------------------------- */

export interface SolutionHeroFact {
  readonly label: string;
  readonly value: string;
}

interface SolutionHeroProps {
  readonly breadcrumbs: readonly BreadcrumbItem[];
  readonly eyebrow: string;
  readonly title: string;
  readonly lead: string;
  readonly actions: ReactNode;
  readonly facts: readonly SolutionHeroFact[];
  readonly image: string;
  readonly imageAlt: string;
  readonly imageCaption: string;
  readonly imageVariant?: "photo" | "product";
}

export const SolutionHero: React.FC<SolutionHeroProps> = ({
  breadcrumbs,
  eyebrow,
  title,
  lead,
  actions,
  facts,
  image,
  imageAlt,
  imageCaption,
  imageVariant = "photo",
}) => {
  const reduced = usePrefersReducedMotion();

  return (
    <header className="sol-hero">
      <div className="px-shell">
        <Breadcrumbs items={breadcrumbs} />
        <div className="sol-hero-grid">
          <div className="sol-hero-copy">
            <motion.p
              className="px-eyebrow"
              {...heroReveal(0.05, reduced)}
            >
              {eyebrow}
            </motion.p>
            <motion.h1
              className="sol-hero-title"
              {...heroReveal(0.12, reduced)}
            >
              {title}
            </motion.h1>
            <motion.p
              className="sol-hero-lead"
              {...heroReveal(0.2, reduced)}
            >
              {lead}
            </motion.p>
            <motion.div
              className="sol-actions"
              {...heroReveal(0.28, reduced)}
            >
              {actions}
            </motion.div>
            <motion.dl
              className="sol-facts"
              {...heroReveal(0.36, reduced)}
            >
              {facts.map((fact) => (
                <div className="sol-fact" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
          <motion.figure
            className={`sol-hero-figure${
              imageVariant === "product" ? " sol-hero-figure--product" : ""
            }`}
            {...heroReveal(0.18, reduced)}
          >
            <div className="sol-hero-media">
              <img
                src={image}
                alt={imageAlt}
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <figcaption className="px-caption">{imageCaption}</figcaption>
          </motion.figure>
        </div>
      </div>
    </header>
  );
};

/* -------------------------------------------------------------------------
 * FAQ + JSON-LD
 * ---------------------------------------------------------------------- */

const FaqJsonLd: React.FC<{
  readonly path: string;
  readonly faqs: readonly SolutionFaq[];
}> = ({ path, faqs }) => {
  useEffect(() => {
    const id = faqSchemaId(path);
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = id;
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildFaqSchema(faqs));
    return () => {
      document.getElementById(id)?.remove();
    };
  }, [path, faqs]);

  return null;
};

interface SolutionFaqSectionProps {
  readonly path: string;
  readonly faqs: readonly SolutionFaq[];
  readonly eyebrow: string;
  readonly title: string;
  readonly intro?: string;
}

export const SolutionFaqSection: React.FC<SolutionFaqSectionProps> = ({
  path,
  faqs,
  eyebrow,
  title,
  intro,
}) => {
  const reduced = usePrefersReducedMotion();
  const headingId = `sol-faq-title-${faqSchemaId(path)}`;

  return (
    <section
      id="faq"
      className="px-section sol-faq"
      aria-labelledby={headingId}
    >
      <FaqJsonLd path={path} faqs={faqs} />
      <div className="px-shell">
        <div className="px-section-head">
          <div>
            <p className="px-eyebrow">{eyebrow}</p>
            <h2 id={headingId} className="px-section-title">
              {title}
            </h2>
          </div>
          {intro ? <p className="px-lead sol-faq-intro">{intro}</p> : null}
        </div>

        <motion.ol
          className="sol-faq-list"
          variants={staggerParent}
          initial={reduced ? "visible" : "hidden"}
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
        >
          {faqs.map((faq, index) => (
            <motion.li
              className="sol-faq-item"
              key={faq.question}
              variants={revealItem}
            >
              <span className="sol-faq-index" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="sol-faq-copy">
                <h3 className="sol-faq-question">{faq.question}</h3>
                <p className="sol-faq-answer">{faq.answer}</p>
              </div>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------
 * Closing CTA
 * ---------------------------------------------------------------------- */

interface SolutionCtaProps {
  readonly title: string;
  readonly text: string;
  readonly whatsappMessage: string;
  readonly whatsappLabel: string;
  readonly productContext: string;
  readonly primaryLabel?: string;
}

export const SolutionCta: React.FC<SolutionCtaProps> = ({
  title,
  text,
  whatsappMessage,
  whatsappLabel,
  productContext,
  primaryLabel = "Request a 24-Hour Quote",
}) => (
  <section className="sol-cta" aria-labelledby="sol-cta-title">
    <div className="px-shell sol-cta-inner">
      <p className="px-eyebrow">Next step</p>
      <h2 id="sol-cta-title" className="sol-cta-title">
        {title}
      </h2>
      <p className="sol-cta-text">{text}</p>
      <div className="sol-actions sol-cta-actions">
        <Link to="/contact" className="px-btn px-btn-primary">
          {primaryLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <TrackedWhatsAppLink
          message={whatsappMessage}
          label={whatsappLabel}
          productContext={productContext}
        >
          WhatsApp {WHATSAPP_DISPLAY_NUMBER}
        </TrackedWhatsAppLink>
      </div>
      <p className="sol-cta-contact">
        <a
          href={TEL_HREF}
          data-analytics-manual="true"
          onClick={() => trackPhoneClick("Solutions CTA phone")}
        >
          {WHATSAPP_DISPLAY_NUMBER}
        </a>
        <span aria-hidden="true">·</span>
        <a
          href={`mailto:${BUSINESS_FACTS.email}`}
          data-analytics-manual="true"
          onClick={() => trackEmailClick("Solutions CTA email")}
        >
          {BUSINESS_FACTS.email}
        </a>
        <span aria-hidden="true">·</span>
        <span>Pune, Maharashtra — serving India, Maldives &amp; Sri Lanka</span>
      </p>
    </div>
  </section>
);

/* -------------------------------------------------------------------------
 * Internal resource link grid
 * ---------------------------------------------------------------------- */

export interface SolutionResourceLink {
  readonly to: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly catalogue?: {
    readonly name: string;
    readonly slug: string;
  };
}

interface SolutionLinkGridProps {
  readonly links: readonly SolutionResourceLink[];
  readonly source: string;
}

export const SolutionLinkGrid: React.FC<SolutionLinkGridProps> = ({
  links,
  source,
}) => {
  const reduced = usePrefersReducedMotion();

  return (
    <motion.ul
      className="sol-links-grid"
      variants={staggerParent}
      initial={reduced ? "visible" : "hidden"}
      whileInView="visible"
      viewport={SECTION_VIEWPORT}
    >
      {links.map((link) => (
        <motion.li key={link.to} className="sol-link-item" variants={revealItem}>
          <Link
            to={link.to}
            className="sol-link-card"
            onClick={() => {
              if (link.catalogue) {
                trackCatalogueOpen({
                  catalogue: link.catalogue.name,
                  catalogueSlug: link.catalogue.slug,
                  label: link.title,
                  source,
                });
              }
            }}
          >
            <span className="sol-link-eyebrow">{link.eyebrow}</span>
            <span className="sol-link-title">{link.title}</span>
            <span className="sol-link-desc">{link.description}</span>
            <span className="sol-link-more" aria-hidden="true">
              Open
              <ArrowUpRight size={15} />
            </span>
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  );
};
