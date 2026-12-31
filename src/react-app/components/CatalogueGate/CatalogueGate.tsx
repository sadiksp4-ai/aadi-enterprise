import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Loader2, Phone, X } from "lucide-react";
import WhatsAppIcon from "../WhatsAppIcon";
import {
  CATALOGUE_GATE_CONFIG,
  INTEREST_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
} from "../../lib/catalogue-config";
import {
  grantCatalogueAccess,
  isCatalogueUnlocked,
  useCatalogueAccess,
} from "../../lib/catalogue-access";
import {
  MAX_NOTES_LENGTH,
  normalizeIndianMobile,
  validateLeadForm,
  type LeadFieldName,
  type LeadFormErrors,
  type LeadFormValues,
} from "../../lib/catalogue-validation";
import { getStoredUtms, submitLead } from "../../lib/leads";
import {
  trackCatalogueGateOpen,
  trackCatalogueGateSubmit,
} from "../../lib/analytics";
import { usePrefersReducedMotion } from "../../lib/use-reduced-motion";
import { getAssetUrl } from "../../utils";
import {
  CatalogueGateContext,
  useCatalogueGate,
  type CatalogueGateContextValue,
  type GateRequest,
  type OpenCatalogueGateOptions,
} from "./CatalogueGateContext";
import "./CatalogueGate.css";

const INITIAL_VALUES: LeadFormValues = {
  name: "",
  property: "",
  phone: "",
  email: "",
  propertyType: "",
  interests: [],
  notes: "",
  company_website: "",
};

/** Tracks the last request id that emitted the open event (StrictMode safe). */
let lastTrackedOpenId = -1;

export function CatalogueGateProvider({ children }: { children: ReactNode }) {
  const access = useCatalogueAccess();
  const unlocked = !CATALOGUE_GATE_CONFIG.gateEnabled || access !== null;
  const [request, setRequest] = useState<GateRequest | null>(null);
  const requestIdRef = useRef(0);

  const openGate = useCallback((options: OpenCatalogueGateOptions = {}) => {
    if (!CATALOGUE_GATE_CONFIG.gateEnabled) {
      options.onUnlocked?.();
      return;
    }
    if (isCatalogueUnlocked()) {
      options.onUnlocked?.();
      return;
    }
    requestIdRef.current += 1;
    setRequest({
      id: requestIdRef.current,
      catalogue: options.catalogue ?? null,
      source: options.source ?? "unknown",
      onUnlocked: options.onUnlocked,
    });
  }, []);

  const closeGate = useCallback(() => {
    setRequest(null);
  }, []);

  const value = useMemo<CatalogueGateContextValue>(
    () => ({
      openGate,
      closeGate,
      isOpen: request !== null,
      unlocked,
      request,
    }),
    [openGate, closeGate, request, unlocked],
  );

  return (
    <CatalogueGateContext.Provider value={value}>
      {children}
    </CatalogueGateContext.Provider>
  );
}

export function CatalogueGate() {
  const { request, closeGate } = useCatalogueGate();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {request ? (
        <CatalogueGateDialog key={request.id} request={request} onClose={closeGate} />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

type SubmitStatus = "form" | "submitting" | "success";
type DeliveryMode = "endpoint" | "mailto" | "local" | "honeypot";

function focusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'summary, a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (node) =>
      node.getAttribute("aria-hidden") !== "true" &&
      node.getAttribute("tabindex") !== "-1" &&
      node.tabIndex >= 0 &&
      (typeof node.checkVisibility === "function"
        ? node.checkVisibility({ checkVisibilityCSS: true })
        : node.getClientRects().length > 0),
  );
}

function CatalogueGateDialog({
  request,
  onClose,
}: {
  request: GateRequest;
  onClose: () => void;
}) {
  const titleId = useId();
  const descId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const [values, setValues] = useState<LeadFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<LeadFormErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("form");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("endpoint");
  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);

  const catalogue = request.catalogue;

  const handleClose = useCallback(() => {
    // Keep the dialog present while a request is pending so completion cannot
    // race with a dismissed modal.
    if (submittingRef.current) return;
    onClose();
  }, [onClose]);

  // Open analytics + initial focus + body scroll lock + focus trap.
  useEffect(() => {
    if (lastTrackedOpenId !== request.id) {
      lastTrackedOpenId = request.id;
      trackCatalogueGateOpen({
        catalogue: request.catalogue?.slug ?? "",
        source: request.source,
      });
    }

    const activeOnOpen = document.activeElement;
    triggerRef.current =
      activeOnOpen instanceof HTMLElement && activeOnOpen !== document.body
        ? activeOnOpen
        : null;

    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const focusTimer = window.setTimeout(() => {
      const target =
        nameInputRef.current ?? panelRef.current?.querySelector<HTMLElement>("input, button");
      target?.focus({ preventScroll: true });
    }, 0);

    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const nodes = focusableElements(panel);
      if (!nodes.length) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      const activeNode = active instanceof HTMLElement ? active : null;

      if (!activeNode || !panel.contains(activeNode) || !nodes.includes(activeNode)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && activeNode === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeNode === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onDocumentKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onDocumentKeyDown);
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      if (triggerRef.current?.isConnected) {
        triggerRef.current.focus({ preventScroll: true });
      }
    };
  }, [request.id, request.catalogue?.slug, request.source, handleClose]);

  // Move focus to the continuation action when the form is replaced by the
  // success state, so keyboard focus never falls back to the page behind.
  useEffect(() => {
    if (status === "success") {
      continueRef.current?.focus({ preventScroll: true });
    }
  }, [status]);

  const setField = <K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (field !== "company_website" && field !== "propertyType" && field !== "interests") {
      setErrors((prev) => {
        if (!prev[field as LeadFieldName]) return prev;
        const next = { ...prev };
        delete next[field as LeadFieldName];
        return next;
      });
    }
    if (submitError) setSubmitError("");
  };

  const onBlurField = (field: LeadFieldName) => {
    const nextErrors = validateLeadForm(values);
    setErrors((prev) => ({
      ...prev,
      [field]: nextErrors[field],
    }));
  };

  const toggleInterest = (interest: string) => {
    const next = values.interests.includes(interest)
      ? values.interests.filter((item) => item !== interest)
      : [...values.interests, interest];
    setField("interests", next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || status === "submitting") return;

    const nextErrors = validateLeadForm(values);
    setErrors(nextErrors);
    setSubmitError("");
    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0] as string;
      const target = panelRef.current?.querySelector<HTMLElement>(
        `[name="${firstField}"]`,
      );
      target?.focus({ preventScroll: true });
      return;
    }

    // Honeypot: silently succeed without sending anything.
    if (values.company_website.trim()) {
      grantCatalogueAccess({
        name: values.name.trim(),
        email: values.email.trim(),
      });
      setDeliveryMode("honeypot");
      setStatus("success");
      request.onUnlocked?.();
      return;
    }

    submittingRef.current = true;
    setStatus("submitting");
    try {
      const utms = getStoredUtms();
      const payload = {
        name: values.name.trim(),
        property: values.property.trim(),
        phone: normalizeIndianMobile(values.phone),
        email: values.email.trim(),
        propertyType: values.propertyType,
        interests: values.interests,
        notes: values.notes.trim(),
        catalogueSlug: catalogue?.slug ?? "",
        catalogueTitle: catalogue?.title ?? "",
        source: request.source,
        pageUrl: window.location.href,
        userAgent: navigator.userAgent,
        submittedAt: new Date().toISOString(),
        ...utms,
      };
      const result = await submitLead(payload);
      grantCatalogueAccess({
        name: payload.name,
        email: payload.email,
      });
      trackCatalogueGateSubmit({
        catalogue: catalogue?.slug ?? "",
        source: request.source,
      });
      submittingRef.current = false;
      setDeliveryMode(result.mode);
      setStatus("success");
      request.onUnlocked?.();
    } catch {
      submittingRef.current = false;
      setStatus("form");
      setSubmitError(
        "We couldn't submit your details just now. Please try again, or reach us on WhatsApp.",
      );
    }
  };

  const whatsappHref = useMemo(() => {
    const message = `Hello Aadi Enterprises! I've unlocked the ${
      catalogue?.title ?? "catalogue"
    } and would like to discuss a requirement.`;
    return `https://wa.me/${CATALOGUE_GATE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
      message,
    )}`;
  }, [catalogue?.title]);

  const callHref = `tel:${CATALOGUE_GATE_CONFIG.phoneNumber}`;

  const backdropMotion = reducedMotion
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };

  const panelMotion = reducedMotion
    ? { initial: false as const, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : {
        initial: { opacity: 0, y: 24, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 16, scale: 0.98 },
        transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div className="cg-root">
      <motion.div
        className="cg-backdrop"
        aria-hidden="true"
        onClick={handleClose}
        {...backdropMotion}
      />
      <div className="cg-positioner">
        <motion.div
          ref={panelRef}
          className="sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          tabIndex={-1}
          {...panelMotion}
        >
          <button
            type="button"
            className="cg-close"
            aria-label="Close"
            disabled={status === "submitting"}
            onClick={handleClose}
          >
            <X size={18} aria-hidden="true" />
          </button>

          {status === "success" ? (
            <div className="sheet-success" role="status" aria-live="polite">
              <span className="cg-success-mark" aria-hidden="true">
                ✓
              </span>
              <h2 id={titleId} className="cg-title">
                You're in.
              </h2>
              <p id={descId} className="cg-sub">
                The catalogue is unlocked. A member of our team will follow up within one
                working day.
              </p>
              {deliveryMode === "mailto" ? (
                <p className="cg-success-note">
                  If your email app didn&apos;t open, reach us directly.
                </p>
              ) : null}
              <div className="cg-success-actions">
                <a
                  className="cg-btn cg-btn--primary"
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon size={16} />
                  WhatsApp us
                </a>
                <a className="cg-btn cg-btn--ghost" href={callHref}>
                  <Phone size={16} aria-hidden="true" />
                  Call us
                </a>
              </div>
              <button
                ref={continueRef}
                type="button"
                className="cg-continue"
                onClick={handleClose}
              >
                Continue
              </button>
            </div>
          ) : (
            <>
              <header className="sheet-head">
                <div className="sheet-heading">
                  <p className="sheet-eyebrow">Catalogue access</p>
                  <h2 id={titleId} className="cg-title">
                    Request access
                  </h2>
                  <p id={descId} className="cg-sub">
                    Tell us who you are and we will unlock the full catalogue immediately —
                    plus any pages you want quoted.
                  </p>
                </div>

                {catalogue ? (
                  <div className="cg-preview">
                    {catalogue.coverImage ? (
                      <img
                        className="cg-preview-cover"
                        src={getAssetUrl(catalogue.coverImage)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    ) : null}
                    <div className="cg-preview-text">
                      <span className="cg-preview-label">Catalogue</span>
                      <strong className="cg-preview-title">{catalogue.title}</strong>
                      <span className="cg-preview-meta">
                        {typeof catalogue.pageCount === "number"
                          ? `${catalogue.pageCount} pages`
                          : null}
                        {typeof catalogue.pageCount === "number" &&
                        typeof catalogue.skuCount === "number" &&
                        catalogue.skuCount > 0
                          ? " · "
                          : null}
                        {typeof catalogue.skuCount === "number" && catalogue.skuCount > 0
                          ? `${catalogue.skuCount} SKUs`
                          : null}
                      </span>
                    </div>
                  </div>
                ) : null}
              </header>

              <form className="sheet-form" onSubmit={handleSubmit} noValidate>
                <div className="sheet-body">
                <div className="cg-grid-2">
                  <div className="cg-field">
                    <label className="cg-label" htmlFor="cg-name">
                      Name
                    </label>
                    <input
                      ref={nameInputRef}
                      id="cg-name"
                      name="name"
                      type="text"
                      className="cg-input"
                      autoComplete="name"
                      required
                      value={values.name}
                      onChange={(event) => setField("name", event.target.value)}
                      onBlur={() => onBlurField("name")}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "cg-name-error" : undefined}
                    />
                    <p
                      id="cg-name-error"
                      className="err"
                      role={errors.name ? "alert" : undefined}
                    >
                      {errors.name ?? ""}
                    </p>
                  </div>

                  <div className="cg-field">
                    <label className="cg-label" htmlFor="cg-property">
                      Property / organisation
                    </label>
                    <input
                      id="cg-property"
                      name="property"
                      type="text"
                      className="cg-input"
                      autoComplete="organization"
                      required
                      value={values.property}
                      onChange={(event) => setField("property", event.target.value)}
                      onBlur={() => onBlurField("property")}
                      aria-invalid={Boolean(errors.property)}
                      aria-describedby={errors.property ? "cg-property-error" : undefined}
                    />
                    <p
                      id="cg-property-error"
                      className="err"
                      role={errors.property ? "alert" : undefined}
                    >
                      {errors.property ?? ""}
                    </p>
                  </div>
                </div>

                <div className="cg-grid-2">
                  <div className="cg-field">
                    <label className="cg-label" htmlFor="cg-phone">
                      Phone
                    </label>
                    <input
                      id="cg-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      className="cg-input"
                      autoComplete="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={values.phone}
                      onChange={(event) => setField("phone", event.target.value)}
                      onBlur={() => onBlurField("phone")}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? "cg-phone-error" : undefined}
                    />
                    <p
                      id="cg-phone-error"
                      className="err"
                      role={errors.phone ? "alert" : undefined}
                    >
                      {errors.phone ?? ""}
                    </p>
                  </div>

                  <div className="cg-field">
                    <label className="cg-label" htmlFor="cg-email">
                      Email
                    </label>
                    <input
                      id="cg-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      className="cg-input"
                      autoComplete="email"
                      required
                      placeholder="name@example.com"
                      value={values.email}
                      onChange={(event) => setField("email", event.target.value)}
                      onBlur={() => onBlurField("email")}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "cg-email-error" : undefined}
                    />
                    <p
                      id="cg-email-error"
                      className="err"
                      role={errors.email ? "alert" : undefined}
                    >
                      {errors.email ?? ""}
                    </p>
                  </div>
                </div>

                <div className="cg-field">
                  <label className="cg-label" htmlFor="cg-property-type">
                    Property type <span className="cg-optional">(optional)</span>
                  </label>
                  <select
                    id="cg-property-type"
                    name="propertyType"
                    className="cg-select"
                    value={values.propertyType}
                    onChange={(event) => setField("propertyType", event.target.value)}
                  >
                    <option value="">Select a property type</option>
                    {PROPERTY_TYPE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                {!catalogue ? (
                  <details className="sheet-disclosure">
                    <summary className="sheet-disclosure-summary">
                      <span>What are you sourcing?</span>
                      <ChevronDown
                        size={16}
                        className="sheet-disclosure-chevron"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="sheet-disclosure-panel">
                      <div
                        className="cg-chips"
                        role="group"
                        aria-label="What are you sourcing?"
                      >
                        {INTEREST_OPTIONS.map((interest) => {
                          const active = values.interests.includes(interest);
                          return (
                            <button
                              key={interest}
                              type="button"
                              className={`cg-chip${active ? " is-active" : ""}`}
                              aria-pressed={active}
                              onClick={() => toggleInterest(interest)}
                            >
                              {interest}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </details>
                ) : null}

                <details className="sheet-disclosure">
                  <summary className="sheet-disclosure-summary">
                    <span>Add a note</span>
                    <ChevronDown
                      size={16}
                      className="sheet-disclosure-chevron"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="sheet-disclosure-panel">
                    <div className="cg-field">
                      <div className="cg-label-row">
                        <label className="cg-label" htmlFor="cg-notes">
                          Notes <span className="cg-optional">(optional)</span>
                        </label>
                        <span className="cg-counter" aria-live="polite">
                          {values.notes.length}/{MAX_NOTES_LENGTH}
                        </span>
                      </div>
                      <textarea
                        id="cg-notes"
                        name="notes"
                        className="cg-textarea"
                        rows={3}
                        maxLength={MAX_NOTES_LENGTH}
                        value={values.notes}
                        onChange={(event) => setField("notes", event.target.value)}
                        onBlur={() => onBlurField("notes")}
                        aria-invalid={Boolean(errors.notes)}
                        aria-describedby={errors.notes ? "cg-notes-error" : undefined}
                      />
                      <p
                        id="cg-notes-error"
                        className="err"
                        role={errors.notes ? "alert" : undefined}
                      >
                        {errors.notes ?? ""}
                      </p>
                    </div>
                  </div>
                </details>

                {/* Honeypot field: hidden from humans and assistive tech. */}
                <div className="cg-honeypot" aria-hidden="true">
                  <label htmlFor="cg-company-website">Company website</label>
                  <input
                    id="cg-company-website"
                    name="company_website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.company_website}
                    onChange={(event) => setField("company_website", event.target.value)}
                  />
                </div>
                </div>

                <div className="sheet-foot">
                  {submitError ? (
                    <p className="cg-submit-error" role="alert">
                      {submitError}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    className="cg-submit"
                    disabled={status === "submitting"}
                    aria-busy={status === "submitting"}
                  >
                    {status === "submitting" ? (
                      <>
                        <Loader2 size={17} className="cg-spinner" aria-hidden="true" />
                        Unlocking…
                      </>
                    ) : (
                      "Unlock catalogue"
                    )}
                  </button>
                  <p className="cg-agreement">
                    By continuing you agree that Aadi Enterprises may contact you about this enquiry.
                  </p>
                  <p className="cg-reassurance">
                    No spam, no reselling your data. One follow-up at most.
                  </p>
                </div>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
