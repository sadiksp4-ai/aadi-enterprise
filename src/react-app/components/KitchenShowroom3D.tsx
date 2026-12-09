import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Boxes, Move, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import './KitchenShowroom3D.css';
import WhatsAppIcon from './WhatsAppIcon';
import { getEquipmentEnquiryMessage, getWhatsAppUrl } from '../utils/whatsapp';
import { getAssetUrl } from '../utils';
import { trackEvent } from '../lib/analytics';
import { usePrefersReducedMotion } from '../lib/use-reduced-motion';
import { EQUIPMENT, LAYERS, SHOWROOM_PARTNERS } from './kitchen-showroom/stations';
import { HOTSPOTS } from './kitchen-showroom/hotspots';
import { SHOWROOM_MODELS, findShowroomModel } from './kitchen-showroom/showroom-models';
import { findCatalogueRecord, type CatalogueRecord } from './kitchen-showroom/catalogue-records';
import {
  findExplorerModel,
  hasExplorer,
} from './kitchen-showroom/equipment-explorer/explorer-config';
import {
  getEquipmentSolution,
  type EquipmentSolution,
} from './kitchen-showroom/equipment-solutions';
import ShowroomImage from './kitchen-showroom/ShowroomImage';
import type { ShowroomCameraApi } from './kitchen-showroom/ShowroomCanvas';

/**
 * 'image' shows the static kitchen visual with hotspots and is the default.
 * 'kitchen' is the CC0 GLB kitchen, chosen by the visitor. 'scene' is the
 * original blueprint point-cloud model, kept dormant for fallback use.
 */
export type ShowroomMode = 'image' | 'scene' | 'kitchen';
const SHOWROOM_MODE = 'image' as ShowroomMode;

const LazyShowroomCanvas = lazy(() => import('./kitchen-showroom/ShowroomCanvas'));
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
  record?: CatalogueRecord;
  /** Only set when a matching catalogue record exists. */
  brand?: string;
  image?: string;
  imageAlt?: string;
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

function selectionLayer(mode: ShowroomMode, id: string): number | null {
  if (mode === 'image') {
    return HOTSPOTS.find((hotspot) => hotspot.id === id)?.layer ?? null;
  }
  if (mode === 'kitchen') {
    return findShowroomModel(id)?.layer ?? null;
  }
  return EQUIPMENT.find((item) => item.id === id)?.layer ?? null;
}

function selectionName(mode: ShowroomMode, id: string): string | undefined {
  if (mode === 'image') {
    return HOTSPOTS.find((hotspot) => hotspot.id === id)?.name;
  }
  if (mode === 'kitchen') {
    return findShowroomModel(id)?.name;
  }
  return EQUIPMENT.find((item) => item.id === id)?.name;
}

function resolvePanel(mode: ShowroomMode, id: string | null, activeLayers: boolean[]): PanelDetails | null {
  if (!id) return null;

  if (mode === 'kitchen') {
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

  if (mode === 'image') {
    const hotspot = HOTSPOTS.find((item) => item.id === id);
    if (!hotspot || !activeLayers[hotspot.layer]) return null;
    const record = hotspot.record ? findCatalogueRecord(hotspot.record) : undefined;
    return {
      name: hotspot.name,
      layerIndex: hotspot.layer,
      record,
      // The brand is a verified fact on its own; catalogue copy is optional.
      brand: hotspot.brand,
      image: hotspot.image,
      imageAlt: hotspot.imageAlt,
      href: hotspot.href,
      solution: getEquipmentSolution(hotspot.id, LAYERS[hotspot.layer].id),
    };
  }

  const item = EQUIPMENT.find((entry) => entry.id === id);
  if (!item || !activeLayers[item.layer]) return null;
  return {
    name: item.name,
    layerIndex: item.layer,
    href: LAYERS[item.layer].href,
    solution: getEquipmentSolution(item.id, LAYERS[item.layer].id),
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
  const [view, setView] = useState<'photo' | 'kitchen'>('photo');
  const [panMode, setPanMode] = useState(false);
  const [explorerId, setExplorerId] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<ShowroomCameraApi | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const mode: ShowroomMode = view === 'kitchen' && webglAvailable ? 'kitchen' : SHOWROOM_MODE;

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
  }, [mode, mountScene]);

  const switchView = (next: 'photo' | 'kitchen') => {
    setSelectedId(null);
    if (next === 'kitchen') setMountScene(true);
    setView(next);
    trackEvent('showroom_view_selected', { showroom_view: next });
  };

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
        previous && selectionLayer(mode, previous) === index ? null : previous,
      );
    }
  };

  const toggleItem = (id: string) => {
    const next = selectedId === id ? null : id;
    setSelectedId(next);

    if (!next) return;
    const layerIndex = selectionLayer(mode, id);
    trackEvent('equipment_selected', {
      equipment_category: layerIndex === null ? undefined : LAYERS[layerIndex].title,
      equipment_name: selectionName(mode, id),
      showroom_view: mode,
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
    () => resolvePanel(mode, selectedId, activeLayers),
    [mode, selectedId, activeLayers],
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
  const panelSummary = panelView?.record?.headline ?? panelSolution?.summary;
  const panelHref = panelSolution?.href ?? panelView?.href ?? panelLayer?.href ?? '/products';
  const panelLinkLabel = panelSolution?.linkLabel ?? 'Explore products';
  const panelEnquiry = panelSolution
    ? getWhatsAppUrl(getEquipmentEnquiryMessage(panelSolution.category, panelSolution.brand))
    : getWhatsAppUrl();

  let sceneContent: ReactNode = null;

  if (mode === 'kitchen') {
    sceneContent = !mountScene ? (
      <span className="ks3d-sr-only">Loading the 3D kitchen.</span>
    ) : (
      <SceneBoundary
        onFail={() => {
          setView('photo');
          setWebglAvailable(false);
        }}
      >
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
  } else if (mode === 'scene') {
    if (!webglAvailable) {
      sceneContent = <ShowroomFallback message="3D view is unavailable in this browser." />;
    } else if (!mountScene) {
      sceneContent = <span className="ks3d-sr-only">Loading the 3D showroom.</span>;
    } else {
      sceneContent = (
        <SceneBoundary onFail={() => setWebglAvailable(false)}>
          <Suspense fallback={<span className="ks3d-sr-only">Loading the 3D showroom.</span>}>
            <LazyShowroomCanvas
              activeLayers={activeLayers}
              selectedItem={selectedId}
              reducedMotion={prefersReducedMotion}
              autoRotate={rotating}
              onPick={toggleItem}
              apiRef={cameraApi}
            />
          </Suspense>
        </SceneBoundary>
      );
    }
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
            {webglAvailable && (
              <div className="ks3d-view-switch" role="group" aria-label="Showroom view">
                <button
                  type="button"
                  className="ks3d-view"
                  aria-pressed={mode === 'image'}
                  onClick={() => switchView('photo')}
                >
                  Photo
                </button>
                <button
                  type="button"
                  className="ks3d-view"
                  aria-pressed={mode === 'kitchen'}
                  onClick={() => switchView('kitchen')}
                >
                  3D kitchen
                </button>
              </div>
            )}

            {mode === 'image' ? (
              <ShowroomImage
                activeLayers={activeLayers}
                selectedId={selectedId}
                onSelect={toggleItem}
                reducedMotion={prefersReducedMotion}
              />
            ) : (
              <>
                <div
                  className="ks3d-viewport"
                  ref={viewportRef}
                  role="group"
                  aria-label={
                    mode === 'kitchen'
                      ? 'Interactive 3D commercial kitchen with six operational layers.'
                      : 'Interactive 3D point-cloud floorplan of five commercial kitchen and dining layers.'
                  }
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
                    {mode === 'kitchen' && (
                      <button
                        type="button"
                        className="ks3d-tool"
                        aria-pressed={panMode}
                        onClick={() => setPanMode((on) => !on)}
                      >
                        <Move size={15} aria-hidden="true" />
                        Pan
                      </button>
                    )}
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

                {mode === 'kitchen' && sceneReady && (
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
              </>
            )}

            {panelView && panelLayer && (
              <aside
                key={panelView.name}
                className="ks3d-panel"
                data-closing={panelClosing}
                aria-label={`Selected equipment: ${panelView.name}`}
              >
                <div className="ks3d-panel-main">
                  {panelView.image && (
                    <img
                      className="ks3d-panel-image"
                      src={getAssetUrl(panelView.image)}
                      alt={panelView.imageAlt ?? ''}
                      width={480}
                      height={360}
                      decoding="async"
                    />
                  )}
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
                        showroom_view: mode,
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
                        showroom_view: mode,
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
