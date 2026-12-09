import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Boxes, Move, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import './KitchenShowroom3D.css';
import WhatsAppIcon from './WhatsAppIcon';
import { getEquipmentEnquiryMessage, getWhatsAppUrl } from '../utils/whatsapp';
import { getAssetUrl } from '../utils';
import { trackEvent } from '../lib/analytics';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import { LAYERS, SHOWROOM_PARTNERS } from './kitchen-showroom/stations';
import { SHOWROOM_MODELS, findShowroomModel } from './kitchen-showroom/showroom-models';
import {
  findExplorerModel,
  hasExplorer,
} from './kitchen-showroom/equipment-explorer/explorer-config';
import {
  getEquipmentSolution,
  type EquipmentSolution,
} from './kitchen-showroom/equipment-solutions';
import type { ShowroomCameraApi } from './kitchen-showroom/ShowroomCanvas';

/** The interactive 3D kitchen is the only showroom view. */
const LazyKitchenModelCanvas = lazy(() => import('./kitchen-showroom/KitchenModelCanvas'));
const LazyEquipmentExplorer = lazy(
  () => import('./kitchen-showroom/equipment-explorer/EquipmentExplorer'),
);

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

function ShowroomFallback({ message }: { message: string }) {
  return (
    <div className="ks3d-fallback">
      <p role="status">{message}</p>
    </div>
  );
}

interface PanelDetails {
  name: string;
  layerIndex: number;
  /** Only set when a matching catalogue record exists. */
  brand?: string;
  href?: string;
  /** Plain-language note for generic equipment. */
  note?: string;
  /** True only for models with a real, verified component hierarchy. */
  explorable?: boolean;
  /** Showroom model id, used to open the focused explorer. */
  modelId?: string;
  /** Verified catalogue/brand connection for this equipment category. */
  solution: EquipmentSolution;
}

function selectionLayer(id: string): number | null {
  return findShowroomModel(id)?.layer ?? null;
}

function selectionName(id: string): string | undefined {
  return findShowroomModel(id)?.name;
}

function resolvePanel(id: string | null, activeLayers: boolean[]): PanelDetails | null {
  if (!id) return null;

  const model = findShowroomModel(id);
  if (!model || !activeLayers[model.layer]) return null;
  return {
    name: model.name,
    layerIndex: model.layer,
    href: LAYERS[model.layer].href,
    note: 'Illustrative 3D model. Not a specific manufacturer’s product; ask us for the range you need.',
    explorable: hasExplorer(model.id),
    modelId: model.id,
    solution: getEquipmentSolution(model.id, LAYERS[model.layer].id),
  };
}

function KitchenShowroom3D() {
  const [activeLayers, setActiveLayers] = useState<boolean[]>(() => LAYERS.map(() => true));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [layersOpen, setLayersOpen] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(supportsWebGL);
  const [mountScene, setMountScene] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const [explorerId, setExplorerId] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<ShowroomCameraApi | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || mountScene) return;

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
  }, [mountScene]);

  useEffect(() => {
    if (!selectedId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId]);

  const toggleLayer = (index: number) => {
    const next = activeLayers.map((on, i) => (i === index ? !on : on));
    setActiveLayers(next);

    if (!next[index]) {
      setSelectedId((previous) =>
        previous && selectionLayer(previous) === index ? null : previous,
      );
    }
  };

  const toggleItem = (id: string) => {
    const next = selectedId === id ? null : id;
    setSelectedId(next);

    if (!next) return;
    const layerIndex = selectionLayer(id);
    trackEvent('equipment_selected', {
      equipment_category: layerIndex === null ? undefined : LAYERS[layerIndex].title,
      equipment_name: selectionName(id),
      showroom_view: 'kitchen',
    });
  };

  const openExplorer = (modelId: string) => {
    const config = findExplorerModel(modelId);
    setExplorerId(modelId);
    if (config) {
      trackEvent('equipment_explorer_opened', {
        equipment_category: config.category,
        equipment_name: config.name,
      });
    }
  };

  const rotating = autoRotate && !prefersReducedMotion;
  const sceneReady = webglAvailable && mountScene;

  const livePanel = useMemo(
    () => resolvePanel(selectedId, activeLayers),
    [selectedId, activeLayers],
  );
  // Keep the last panel mounted long enough to play its exit transition.
  const [panelView, setPanelView] = useState<PanelDetails | null>(livePanel);
  const [panelClosing, setPanelClosing] = useState(false);

  useEffect(() => {
    if (livePanel) {
      setPanelView(livePanel);
      setPanelClosing(false);
      return;
    }

    if (!panelView) return;

    setPanelClosing(true);
    const timer = window.setTimeout(() => {
      setPanelView(null);
      setPanelClosing(false);
    }, 230);

    return () => window.clearTimeout(timer);
  }, [livePanel, panelView]);

  const panelLayer = panelView ? LAYERS[panelView.layerIndex] : null;
  const panelSolution = panelView?.solution;
  const panelBrand = panelView?.brand ?? panelSolution?.brand;
  const panelSummary = panelSolution?.summary;
  const panelHref = panelSolution?.href ?? panelView?.href ?? panelLayer?.href ?? '/products';
  const panelLinkLabel = panelSolution?.linkLabel ?? 'Explore products';
  const panelEnquiry = panelSolution
    ? getWhatsAppUrl(getEquipmentEnquiryMessage(panelSolution.category, panelSolution.brand))
    : getWhatsAppUrl();

  let sceneContent: ReactNode = null;

  if (!webglAvailable) {
    sceneContent = (
      <ShowroomFallback message="The interactive 3D kitchen needs WebGL, which this browser does not provide." />
    );
  } else if (!mountScene) {
    sceneContent = <span className="ks3d-sr-only">Loading the 3D kitchen.</span>;
  } else {
    sceneContent = (
      <SceneBoundary onFail={() => setWebglAvailable(false)}>
        <Suspense fallback={<span className="ks3d-sr-only">Loading the 3D kitchen.</span>}>
          <LazyKitchenModelCanvas
            activeLayers={activeLayers}
            selectedItem={selectedId}
            focusItem={focusId}
            reducedMotion={prefersReducedMotion}
            autoRotate={rotating}
            panMode={panMode}
            onPick={toggleItem}
            onDismiss={() => setSelectedId(null)}
            apiRef={cameraApi}
          />
        </Suspense>
      </SceneBoundary>
    );
  }

  return (
    <section className="ks3d" aria-labelledby="ks3d-title">
      <div className="ks3d-inner">
        <header className="ks3d-head">
          <h2 id="ks3d-title" className="ks3d-title">
            Explore Hospitality Solutions.
          </h2>
        </header>

        <div className="ks3d-layout">
          <div className="ks3d-layers-column">
            <div className="ks3d-layers-head">
              <h3 className="ks3d-layers-title">Layers</h3>
              <button
                type="button"
                className="ks3d-layers-toggle"
                aria-expanded={layersOpen}
                aria-controls="ks3d-layers"
                aria-label={layersOpen ? 'Hide layers' : 'Show layers'}
                onClick={() => setLayersOpen((open) => !open)}
              >
                <ChevronDown size={18} aria-hidden="true" />
              </button>
            </div>

            <ul id="ks3d-layers" className="ks3d-layers" data-open={layersOpen}>
              {LAYERS.map((layer, index) => {
                const on = activeLayers[index];

                return (
                  <li key={layer.id} className="ks3d-layer">
                    <span id={`ks3d-name-${layer.id}`} className="ks3d-layer-name">
                      {layer.title}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-labelledby={`ks3d-name-${layer.id}`}
                      className="ks3d-switch"
                      onClick={() => toggleLayer(index)}
                    >
                      <span className="ks3d-track" aria-hidden="true">
                        <span className="ks3d-knob" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="ks3d-visual">
            <div
              className="ks3d-viewport"
              ref={viewportRef}
              role="group"
              aria-label="Interactive 3D commercial kitchen with six operational layers."
            >
              <span className="ks3d-corner ks3d-corner-tl" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-tr" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-bl" aria-hidden="true" />
              <span className="ks3d-corner ks3d-corner-br" aria-hidden="true" />
              {sceneContent}
            </div>

            {sceneReady && (
              <div className="ks3d-toolbar" role="toolbar" aria-label="Camera controls">
                <button
                  type="button"
                  className="ks3d-tool"
                  aria-pressed={rotating}
                  onClick={() => setAutoRotate((on) => !on)}
                >
                  <RotateCw size={15} aria-hidden="true" />
                  Rotate
                </button>
                <button
                  type="button"
                  className="ks3d-tool"
                  aria-pressed={panMode}
                  onClick={() => setPanMode((on) => !on)}
                >
                  <Move size={15} aria-hidden="true" />
                  Pan
                </button>
                <button type="button" className="ks3d-tool" onClick={() => cameraApi.current?.reset()}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  className="ks3d-tool ks3d-tool-icon"
                  aria-label="Zoom in"
                  onClick={() => cameraApi.current?.zoomIn()}
                >
                  <ZoomIn size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="ks3d-tool ks3d-tool-icon"
                  aria-label="Zoom out"
                  onClick={() => cameraApi.current?.zoomOut()}
                >
                  <ZoomOut size={15} aria-hidden="true" />
                </button>
              </div>
            )}

            {sceneReady && (
              <details className="ks3d-equipment">
                <summary>Equipment list</summary>
                <div className="ks3d-equipment-groups">
                  {LAYERS.map((layer, layerIndex) => {
                    if (!activeLayers[layerIndex]) return null;
                    const seen = new Set<string>();
                    const items = SHOWROOM_MODELS.filter(
                      (model) => model.layer === layerIndex && model.selectable !== false,
                    ).filter((model) => {
                      if (seen.has(model.name)) return false;
                      seen.add(model.name);
                      return true;
                    });
                    if (items.length === 0) return null;

                    return (
                      <div key={layer.id} className="ks3d-equipment-group">
                        <p className="ks3d-equipment-title">{layer.title}</p>
                        <ul>
                          {items.map((model) => (
                            <li key={model.id}>
                              <button
                                type="button"
                                className="ks3d-equipment-item"
                                aria-pressed={selectedId === model.id}
                                onClick={() => toggleItem(model.id)}
                                onFocus={() => setFocusId(model.id)}
                                onBlur={() => setFocusId(null)}
                              >
                                {model.name}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}

            {panelView && panelLayer && (
              <aside
                key={panelView.name}
                className="ks3d-panel"
                data-closing={panelClosing}
                aria-label={`Selected equipment: ${panelView.name}`}
              >
                <div className="ks3d-panel-main">
                  <div className="ks3d-panel-copy">
                    <p className="ks3d-panel-layer">{panelLayer.title}</p>
                    <h3 className="ks3d-panel-name">{panelView.name}</h3>
                    {panelBrand && (
                      <p className="ks3d-panel-brand">
                        Related Aadi offering: <strong>{panelBrand}</strong>
                      </p>
                    )}
                    {panelSummary && <p className="ks3d-panel-text">{panelSummary}</p>}
                    {panelView.note && <p className="ks3d-panel-note">{panelView.note}</p>}
                  </div>
                </div>
                <div className="ks3d-panel-actions">
                  {panelView.explorable && panelView.modelId && (
                    <button
                      type="button"
                      className="ks3d-btn ks3d-explore"
                      onClick={() => openExplorer(panelView.modelId ?? '')}
                    >
                      <Boxes size={16} aria-hidden="true" />
                      Explore equipment
                    </button>
                  )}
                  <Link
                    to={panelHref}
                    className="ks3d-btn"
                    onClick={() =>
                      trackEvent('catalogue_link_clicked', {
                        equipment_category: panelSolution?.category,
                        destination: panelHref,
                        source: 'showroom_panel',
                        showroom_view: 'kitchen',
                      })
                    }
                  >
                    {panelLinkLabel}
                  </Link>
                  <a
                    href={panelEnquiry}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ks3d-wa"
                    onClick={() =>
                      trackEvent('whatsapp_enquiry_clicked', {
                        equipment_category: panelSolution?.category,
                        source: 'showroom_panel',
                        showroom_view: 'kitchen',
                      })
                    }
                  >
                    <WhatsAppIcon size={16} />
                    Enquire on WhatsApp
                  </a>
                  <button
                    type="button"
                    className="ks3d-close"
                    aria-label="Close equipment panel"
                    onClick={() => setSelectedId(null)}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </aside>
            )}
          </div>
        </div>

        <ul className="ks3d-partners" aria-label="Partner brands">
          {SHOWROOM_PARTNERS.map((partner) => (
            <li key={partner.name} className="ks3d-partner">
              <img
                src={getAssetUrl(partner.logo)}
                alt={partner.name}
                width={120}
                height={48}
                decoding="async"
                className={partner.invert ? 'ks3d-partner-invert' : undefined}
              />
            </li>
          ))}
        </ul>
      </div>

      {explorerId && (
        <Suspense
          fallback={
            <div className="ks3d-explorer-loading" role="status">
              Loading equipment view…
            </div>
          }
        >
          <LazyEquipmentExplorer
            modelId={explorerId}
            reducedMotion={prefersReducedMotion}
            onClose={() => setExplorerId(null)}
          />
        </Suspense>
      )}
    </section>
  );
}

export default KitchenShowroom3D;
