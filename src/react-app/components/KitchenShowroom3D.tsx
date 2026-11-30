import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './KitchenShowroom3D.css';
import WhatsAppIcon from './WhatsAppIcon';
import { WHATSAPP_DISPLAY_NUMBER, getWhatsAppUrl } from '../utils/whatsapp';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import { LAYERS } from './kitchen-showroom/stations';

const LazyShowroomCanvas = lazy(() => import('./kitchen-showroom/ShowroomCanvas'));

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ShowroomStatus({ status }: { status: string }) {
  return (
    <div className="ks3d-plan">
      <p className="ks3d-plan-status" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

function quoteUrl(title: string): string {
  return getWhatsAppUrl(`Hello Aadi Enterprises! I would like a quote for the ${title} layer.`);
}

function KitchenShowroom3D() {
  const [activeLayers, setActiveLayers] = useState<boolean[]>(() => LAYERS.map(() => true));
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [webglAvailable, setWebglAvailable] = useState(supportsWebGL);
  const [mountScene, setMountScene] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    if (typeof IntersectionObserver === 'undefined') {
      setMountScene(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMountScene(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );

    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const toggleLayer = (index: number) => {
    setActiveLayers((previous) => previous.map((on, i) => (i === index ? !on : on)));
  };

  const toggleOpen = (index: number) => {
    setOpenIndex((previous) => (previous === index ? null : index));
  };

  let viewportContent: ReactNode;

  if (!webglAvailable) {
    viewportContent = (
      <ShowroomStatus status="3D preview is unavailable in this browser. The layer switches still work." />
    );
  } else if (!mountScene) {
    viewportContent = <ShowroomStatus status="Preparing the 3D showroom." />;
  } else {
    viewportContent = (
      <SceneBoundary onFail={() => setWebglAvailable(false)}>
        <Suspense fallback={<ShowroomStatus status="Loading the 3D showroom." />}>
          <LazyShowroomCanvas
            activeLayers={activeLayers}
            focusIndex={openIndex}
            reducedMotion={prefersReducedMotion}
            onFocus={setOpenIndex}
          />
        </Suspense>
      </SceneBoundary>
    );
  }

  return (
    <section className="ks3d" aria-labelledby="ks3d-title">
      <div className="ks3d-inner">
        <div className="ks3d-stage">
          <aside className="ks3d-controls">
            <h2 id="ks3d-title" className="ks3d-title">
              Configure your hospitality floor.
            </h2>
            <p className="ks3d-lede">
              Toggle each operational layer to inspect equipment and brands.
            </p>

            <ul className="ks3d-layers">
              {LAYERS.map((layer, index) => {
                const on = activeLayers[index];
                const open = openIndex === index;

                return (
                  <li key={layer.id} className="ks3d-layer" data-on={on}>
                    <div className="ks3d-layer-row">
                      <button
                        type="button"
                        className="ks3d-layer-trigger"
                        aria-expanded={open}
                        aria-controls={`ks3d-actions-${layer.id}`}
                        onClick={() => toggleOpen(index)}
                      >
                        <span className="ks3d-layer-title">{layer.title}</span>
                        <span className="ks3d-layer-sub">{layer.subtitle}</span>
                      </button>

                      <span className="ks3d-layer-metric">{layer.metric}</span>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`Show ${layer.title} layer`}
                        className="ks3d-switch"
                        onClick={() => toggleLayer(index)}
                      >
                        <span className="ks3d-track" aria-hidden="true">
                          <span className="ks3d-knob" />
                        </span>
                      </button>
                    </div>

                    {open && (
                      <div id={`ks3d-actions-${layer.id}`} className="ks3d-actions">
                        <p className="ks3d-actions-brands">{layer.brands.join(' · ')}</p>
                        <div className="ks3d-actions-links">
                          <Link to={layer.href} className="ks3d-btn">
                            Explore Products
                          </Link>
                          <a
                            href={quoteUrl(layer.title)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ks3d-wa"
                          >
                            <WhatsAppIcon size={17} />
                            Request Quote on WhatsApp
                          </a>
                        </div>
                        <a
                          href={quoteUrl(layer.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ks3d-phone"
                        >
                          {WHATSAPP_DISPLAY_NUMBER}
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className="ks3d-visual">
            <div
              className="ks3d-viewport"
              ref={viewportRef}
              role="group"
              aria-label="Interactive 3D point-cloud floorplan of four commercial kitchen and dining layers."
            >
              <span className="ks3d-corner ks3d-corner-tl" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-tr" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-bl" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-br" aria-hidden="true" />
              {viewportContent}
            </div>

            <div className="ks3d-telemetry">
              <span>Commercial Kitchen & Dining CAD · Pune</span>
              <span>
                {prefersReducedMotion ? 'Drag to orbit · Static view' : 'Drag to orbit · Auto-rotating'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default KitchenShowroom3D;
