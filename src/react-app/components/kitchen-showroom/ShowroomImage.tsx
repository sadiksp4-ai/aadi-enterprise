import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LAYERS } from './stations';
import { HOTSPOTS, SHOWROOM_IMAGE } from './hotspots';
import { getAssetUrl } from '../../utils';

interface ShowroomImageProps {
  activeLayers: boolean[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  reducedMotion: boolean;
}

/** Pointer parallax limits in pixels, per the showroom motion spec. */
const PARALLAX_X = 8;
const PARALLAX_Y = 5;

export default function ShowroomImage({ activeLayers, selectedId, onSelect, reducedMotion }: ShowroomImageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [entranceDone, setEntranceDone] = useState(false);

  const entered = inView && imageReady;

  // The entrance runs once, the first time the stage approaches the viewport.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 },
    );

    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Wait for the lazy image before revealing, so the fade never shows a blank frame.
  useEffect(() => {
    const image = stageRef.current?.querySelector('img');
    if (!image) return;

    if (image.complete && image.naturalWidth > 0) {
      setImageReady(true);
      return;
    }

    const onReady = () => setImageReady(true);
    image.addEventListener('load', onReady);
    image.addEventListener('error', onReady);
    return () => {
      image.removeEventListener('load', onReady);
      image.removeEventListener('error', onReady);
    };
  }, []);

  // Pulse starts only after the entrance settles, so the two never compete.
  useEffect(() => {
    if (!entered) return;
    const timer = window.setTimeout(() => setEntranceDone(true), 2300);
    return () => window.clearTimeout(timer);
  }, [entered]);

  // Desktop pointer parallax. Interpolated in requestAnimationFrame and stopped
  // when settled so no frame loop runs while the pointer is still.
  useEffect(() => {
    if (reducedMotion) return;

    const stage = stageRef.current;
    const layer = layerRef.current;
    if (!stage || !layer) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const paint = () => {
      currentX += (targetX - currentX) * 0.09;
      currentY += (targetY - currentY) * 0.09;

      const settled = Math.abs(targetX - currentX) < 0.05 && Math.abs(targetY - currentY) < 0.05;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }

      layer.style.setProperty('--parallax-x', `${currentX.toFixed(2)}px`);
      layer.style.setProperty('--parallax-y', `${currentY.toFixed(2)}px`);

      frame = settled ? 0 : requestAnimationFrame(paint);
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      const ratioX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ratioY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, ratioX)) * PARALLAX_X;
      targetY = Math.max(-1, Math.min(1, ratioY)) * PARALLAX_Y;
      start();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      start();
    };

    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerleave', onPointerLeave);

    return () => {
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      if (frame) cancelAnimationFrame(frame);
      layer.style.removeProperty('--parallax-x');
      layer.style.removeProperty('--parallax-y');
    };
  }, [reducedMotion]);

  return (
    <div
      ref={stageRef}
      className="ks3d-image-stage ks3d-stage-live js"
      data-entered={entered}
      data-entrance-done={entranceDone}
      data-has-selection={selectedId ? 'true' : 'false'}
    >
      <div className="ks3d-ambient" aria-hidden="true" />

      <div ref={layerRef} className="ks3d-image-layer">
        <img
          className="ks3d-image"
          src={getAssetUrl(`${SHOWROOM_IMAGE.base}-1600.webp`)}
          srcSet={`${getAssetUrl(`${SHOWROOM_IMAGE.base}-960.webp`)} 960w, ${getAssetUrl(`${SHOWROOM_IMAGE.base}-1600.webp`)} 1600w`}
          sizes="(max-width: 1023px) calc(100vw - 2.5rem), 78vw"
          width={SHOWROOM_IMAGE.width}
          height={SHOWROOM_IMAGE.height}
          alt={SHOWROOM_IMAGE.alt}
          loading="lazy"
          decoding="async"
        />

        {HOTSPOTS.map((hotspot, index) => {
          const on = activeLayers[hotspot.layer];
          const selected = selectedId === hotspot.id;

          return (
            <button
              key={hotspot.id}
              type="button"
              className="ks3d-hotspot"
              aria-label={`${hotspot.name} (${LAYERS[hotspot.layer].title})`}
              aria-pressed={selected}
              data-on={on}
              data-selected={selected}
              inert={!on}
              style={
                {
                  left: `${hotspot.x}%`,
                  top: `${hotspot.y}%`,
                  '--hotspot-index': index,
                } as CSSProperties
              }
              onClick={() => onSelect(hotspot.id)}
            >
              <span className="ks3d-hotspot-label" aria-hidden="true">
                {hotspot.name}
              </span>
            </button>
          );
        })}
      </div>

      <div className="ks3d-floor-glow" aria-hidden="true" />
    </div>
  );
}
