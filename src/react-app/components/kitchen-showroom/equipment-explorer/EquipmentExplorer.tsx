import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import EquipmentViewer, { type ExplorerCameraApi } from './EquipmentViewer';
import ComponentInformation from './ComponentInformation';
import { findExplorerModel } from './explorer-config';
import { trackEvent } from '../../../lib/analytics';
import './EquipmentExplorer.css';

export interface EquipmentExplorerProps {
  modelId: string;
  reducedMotion: boolean;
  onClose: () => void;
}

/**
 * Focused equipment view. A single reusable shell for every supported model;
 * the model-specific parts live in explorer-config.ts.
 */
export default function EquipmentExplorer({ modelId, reducedMotion, onClose }: EquipmentExplorerProps) {
  const config = findExplorerModel(modelId);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cameraApi = useRef<ExplorerCameraApi | null>(null);
  const closeRef = useRef(onClose);
  const selectedRef = useRef<string | null>(null);

  const [exploded, setExploded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  closeRef.current = onClose;
  selectedRef.current = selectedId;

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;

    const previous = document.activeElement as HTMLElement | null;
    const focusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => element.offsetParent !== null);

    focusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (selectedRef.current) setSelectedId(null);
        else closeRef.current();
        return;
      }

      if (event.key !== 'Tab') return;
      const list = focusable();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    node.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      node.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, []);

  if (!config) return null;

  const reset = () => {
    setExploded(false);
    setSelectedId(null);
    cameraApi.current?.reset();
  };

  const activateExploded = () => {
    if (exploded) return;
    setExploded(true);
    trackEvent('exploded_view_activated', {
      equipment_category: config.category,
      equipment_name: config.name,
    });
  };

  return (
    <div className="eqx" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="eqx-title">
      <header className="eqx-head">
        <button type="button" className="eqx-back" onClick={onClose} aria-label="Back to kitchen">
          <ChevronLeft size={18} aria-hidden="true" />
          <span>Back to kitchen</span>
        </button>

        <div className="eqx-heading">
          <p className="eqx-category">{config.category}</p>
          <h2 id="eqx-title" className="eqx-title">
            {config.name}
          </h2>
        </div>

        <p className="eqx-illustrative">Illustrative model</p>

        <button type="button" className="eqx-close" aria-label="Close equipment view" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="eqx-body">
        <div className="eqx-stage">
          {unavailable ? (
            <div className="eqx-error" role="status">
              <p>This model could not be loaded.</p>
              <button type="button" className="eqx-error-back" onClick={onClose}>
                Back to kitchen
              </button>
            </div>
          ) : (
            <>
              <EquipmentViewer
                config={config}
                exploded={exploded}
                selectedId={selectedId}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                onSelect={setSelectedId}
                onReady={() => setReady(true)}
                onUnavailable={() => setUnavailable(true)}
                apiRef={cameraApi}
              />
              {!ready && (
                <p className="eqx-loading" role="status">
                  Loading {config.name.toLowerCase()}…
                </p>
              )}
            </>
          )}

          {!unavailable && (
            <div className="eqx-controls" role="toolbar" aria-label="Equipment view controls">
              <div className="eqx-mode" role="group" aria-label="Assembly state">
                <button
                  type="button"
                  className="eqx-mode-btn"
                  aria-pressed={!exploded}
                  onClick={() => setExploded(false)}
                >
                  Assemble
                </button>
                <button
                  type="button"
                  className="eqx-mode-btn"
                  aria-pressed={exploded}
                  onClick={activateExploded}
                >
                  Exploded
                </button>
              </div>

              <span className="eqx-divider" aria-hidden="true" />

              <button type="button" className="eqx-tool" aria-label="Reset view" onClick={reset}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                className="eqx-tool"
                aria-label="Auto-rotate"
                aria-pressed={autoRotate}
                onClick={() => setAutoRotate((on) => !on)}
              >
                <RotateCw size={16} aria-hidden="true" />
                <span>Rotate</span>
              </button>
              <button
                type="button"
                className="eqx-tool eqx-tool-icon"
                aria-label="Zoom in"
                onClick={() => cameraApi.current?.zoomIn()}
              >
                <ZoomIn size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="eqx-tool eqx-tool-icon"
                aria-label="Zoom out"
                onClick={() => cameraApi.current?.zoomOut()}
              >
                <ZoomOut size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <ComponentInformation config={config} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
    </div>
  );
}
