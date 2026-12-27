import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Link } from "react-router-dom";
import { Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import WhatsAppIcon from "./WhatsAppIcon";
import { trackWhatsAppClick } from "../lib/analytics";
import { usePrefersReducedMotion } from "../lib/use-reduced-motion";
import "./TeaserVideoModal.css";

const DISMISS_STORAGE_KEY = "aadi_teaser_popup_dismissed";
// Primary path matches the repository's `public/Videos/` folder casing so
// case-sensitive static hosts resolve the teaser without a wasted 404. The
// lowercase entry remains as a fallback for any lowercase-only deployment.
const TEASER_VIDEO_SOURCES = [
  "/Videos/teaser-collection.mp4",
  "/videos/teaser-collection.mp4",
] as const;
const TEASER_WHATSAPP_URL =
  "https://wa.me/919076304428?text=Hello%20Aadi%20Enterprises%2C%20I%20would%20like%20to%20inquire%20about%20the%20new%20hospitality%20collection%20launching%20soon.";
const TEASER_COLLECTION_LABEL =
  "New Hospitality Collection · Launching Soon";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

function wasDismissedThisSession(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === "1";
  } catch {
    // Storage can be unavailable in privacy modes; still show the preview.
    return false;
  }
}

/**
 * Homepage teaser video modal.
 *
 * Opens once per browser session (tracked with sessionStorage) and loads the
 * web-ready teaser from `/videos/teaser-collection.mp4`. The video starts
 * muted so autoplay is permitted on desktop and mobile; reduced-motion
 * visitors get a paused player and no entrance animation.
 */
export default function TeaserVideoModal() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [autoplayEnabled, setAutoplayEnabled] = useState(
    () => !prefersReducedMotion
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [sourceIndex, setSourceIndex] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures; closing still works for this page view.
    }
    setOpen(false);
  }, []);

  // Pause autoplay whenever the visitor prefers reduced motion.
  useEffect(() => {
    if (prefersReducedMotion) setAutoplayEnabled(false);
  }, [prefersReducedMotion]);

  // Auto-open on the first homepage visit of the browser session.
  useEffect(() => {
    if (wasDismissedThisSession()) return;
    if (document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement;
    }
    setOpen(true);
  }, []);

  // While open: lock page scroll, handle Escape, trap focus, restore focus.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.focus({ preventScroll: true });
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || active === dialogRef.current)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open, dismiss]);

  // Start, pause or restart playback whenever the modal/autoplay state changes.
  useEffect(() => {
    if (!open || videoError) return;
    const video = videoRef.current;
    if (!video) return;

    if (autoplayEnabled) {
      const playAttempt = video.play();
      if (playAttempt) {
        void playAttempt.catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
    }
  }, [open, autoplayEnabled, videoError, sourceIndex]);

  // Keep the element's muted property in sync for reliable autoplay.
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, open]);

  if (!open) return null;

  const progress =
    duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;
  const videoSrc = TEASER_VIDEO_SOURCES[sourceIndex];

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) dismiss();
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video || videoError) return;

    if (video.paused) {
      const playAttempt = video.play();
      if (playAttempt) {
        void playAttempt.catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const toggleAutoplay = () => {
    setAutoplayEnabled((enabled) => !enabled);
  };

  const handleWhatsAppClick = () => {
    trackWhatsAppClick({
      label: "teaser_video_modal",
      page: "/",
      productOrCatalogue: TEASER_COLLECTION_LABEL,
    });
  };

  return (
    <div className="tvm-backdrop" onClick={handleBackdropClick}>
      <div
        ref={dialogRef}
        className="tvm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tvm-badge"
        tabIndex={-1}
      >
        <div className="tvm-header">
          <p id="tvm-badge" className="tvm-badge">
            AADI ENTERPRISES · Exclusive Preview
          </p>
          <button
            type="button"
            className="tvm-close"
            onClick={dismiss}
            aria-label="Close"
            title="Close"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="tvm-stage">
          {videoError ? (
            <div className="tvm-fallback" role="status">
              <span className="tvm-fallback-monogram" aria-hidden="true">
                A
              </span>
              <p className="tvm-fallback-text">
                The preview video will be available here shortly.
              </p>
            </div>
          ) : (
            <video
              key={videoSrc}
              ref={videoRef}
              className="tvm-video"
              src={videoSrc}
              autoPlay={autoplayEnabled}
              muted={isMuted}
              loop
              playsInline
              preload="auto"
              aria-label="Exclusive preview of the new hospitality collection launching soon"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={(event) =>
                setCurrentTime(event.currentTarget.currentTime)
              }
              onLoadedMetadata={(event) => {
                const value = event.currentTarget.duration;
                setDuration(Number.isFinite(value) ? value : 0);
              }}
              onDurationChange={(event) => {
                const value = event.currentTarget.duration;
                setDuration(Number.isFinite(value) ? value : 0);
              }}
              onError={() => {
                if (sourceIndex < TEASER_VIDEO_SOURCES.length - 1) {
                  setCurrentTime(0);
                  setDuration(0);
                  setSourceIndex((index) => index + 1);
                  return;
                }
                setVideoError(true);
                setIsPlaying(false);
              }}
            />
          )}
          <span className="tvm-overlay-label">{TEASER_COLLECTION_LABEL}</span>
        </div>

        <div className="tvm-controls">
          <div className="tvm-progress-row">
            <div
              className="tvm-progress"
              role="progressbar"
              aria-label="Video progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
            >
              <span
                className="tvm-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="tvm-time" aria-live="off">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="tvm-control-row">
            <button
              type="button"
              className="tvm-control-btn"
              onClick={togglePlayback}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              title={isPlaying ? "Pause" : "Play"}
              disabled={videoError}
            >
              {isPlaying ? (
                <Pause size={15} aria-hidden="true" />
              ) : (
                <Play size={15} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="tvm-control-btn tvm-control-btn--mute"
              onClick={toggleMute}
              aria-label={
                isMuted
                  ? "Sound Muted — Click to Unmute"
                  : "Sound On — Click to Mute"
              }
              aria-pressed={!isMuted}
              disabled={videoError}
            >
              {isMuted ? (
                <VolumeX size={15} aria-hidden="true" />
              ) : (
                <Volume2 size={15} aria-hidden="true" />
              )}
              <span>
                {isMuted
                  ? "Sound Muted — Click to Unmute"
                  : "Sound On — Click to Mute"}
              </span>
            </button>

            <button
              type="button"
              className={`tvm-control-btn tvm-autoplay${
                autoplayEnabled ? " is-on" : ""
              }`}
              onClick={toggleAutoplay}
              aria-pressed={autoplayEnabled}
              disabled={videoError}
            >
              Autoplay {autoplayEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div className="tvm-footer">
          <div className="tvm-actions">
            <Link
              to="/contact"
              className="tvm-action tvm-action--inquire"
              onClick={dismiss}
            >
              Inquire Now
            </Link>
            <a
              className="tvm-action tvm-action--whatsapp"
              href={TEASER_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              data-analytics-manual="true"
            >
              <WhatsAppIcon size={16} />
              Inquire on WhatsApp
            </a>
          </div>

          <div className="tvm-footer-meta">
            <button
              type="button"
              className="tvm-close-window"
              onClick={dismiss}
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
