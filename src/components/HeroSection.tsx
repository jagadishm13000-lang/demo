import { useCallback, useEffect, useRef, useState } from 'react';
import { CityAlert, HeroContent, InfrastructureNode } from '../types/city.ts';
import { HERO_FRAMES } from '../lib/heroFrames.ts';

interface HeroSectionProps {
  heroContent: HeroContent;
  nodes: InfrastructureNode[];
  alerts: CityAlert[];
  onExploreClick: () => void;
  onEnterDashboard: () => void;
}

interface HeroHotspot {
  id: string;
  label: string;
  x: number;
  y: number;
  sector: string;
  metric: string;
  status: 'Critical' | 'Moderate' | 'Nominal';
}

const HERO_HOTSPOTS: HeroHotspot[] = [
  {
    id: 'vidhana',
    label: 'Vidhana Soudha Ring',
    x: 560,
    y: 235,
    sector: 'Civic Utility & Signal Spine',
    metric: '96% Asset Health · Nominal',
    status: 'Nominal',
  },
  {
    id: 'stadium',
    label: 'Chinnaswamy Corridor',
    x: 845,
    y: 245,
    sector: 'Traffic & Transit Hub',
    metric: '72% Load · 29 km/h avg',
    status: 'Moderate',
  },
  {
    id: 'ulsoor',
    label: 'Ulsoor Lake Feeder',
    x: 990,
    y: 210,
    sector: 'Water & 66kV Substation',
    metric: '64% Grid Load · 99.4% Uptime',
    status: 'Nominal',
  },
  {
    id: 'ubcity',
    label: 'UB City Central Nexus',
    x: 905,
    y: 360,
    sector: 'Multi-System Convergence',
    metric: '88% Peak Sync · Active Watch',
    status: 'Critical',
  },
];

export function HeroSection(_props: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroTitleRef = useRef<HTMLDivElement | null>(null);

  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(HERO_FRAMES.length).fill(null)
  );
  const loadedFlagsRef = useRef<boolean[]>(
    new Array(HERO_FRAMES.length).fill(false)
  );
  const targetFrameRef = useRef(0);
  const currentFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const targetTitleOpacityRef = useRef(1);
  const currentTitleOpacityRef = useRef(1);
  const transitionRafRef = useRef<number | null>(null);
  const prevScrollYRef = useRef(0);
  const prevRawProgressRef = useRef(0);
  const autoAdvanceCooldownRef = useRef(0);

  const [firstFrameReady, setFirstFrameReady] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<HeroHotspot>(HERO_HOTSPOTS[3]);

  // Draw a specific loaded frame onto the canvas with exact object-cover aspect math
  const drawFrameToCanvas = useCallback((desiredIndex: number) => {
    const canvas = canvasRef.current;
    const container = stageRef.current;
    if (!canvas || !container) return;

    const total = HERO_FRAMES.length;
    const clamped = Math.max(0, Math.min(total - 1, desiredIndex));

    // Find nearest decoded frame so fast scrubs never flash black
    let drawIdx = -1;
    if (loadedFlagsRef.current[clamped]) {
      drawIdx = clamped;
    } else {
      for (let offset = 1; offset < total; offset++) {
        if (clamped - offset >= 0 && loadedFlagsRef.current[clamped - offset]) {
          drawIdx = clamped - offset;
          break;
        }
        if (clamped + offset < total && loadedFlagsRef.current[clamped + offset]) {
          drawIdx = clamped + offset;
          break;
        }
      }
    }

    if (drawIdx === -1) return;
    const img = imagesRef.current[drawIdx];
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetWidth = Math.max(1, Math.round(rect.width * dpr));
    const targetHeight = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const canvasAspect = targetWidth / targetHeight;
    const imgAspect = img.naturalWidth / img.naturalHeight;

    let drawW: number;
    let drawH: number;
    let offsetX: number;
    let offsetY: number;

    if (canvasAspect > imgAspect) {
      drawW = targetWidth;
      drawH = targetWidth / imgAspect;
      offsetX = 0;
      offsetY = (targetHeight - drawH) * 0.5;
    } else {
      drawH = targetHeight;
      drawW = targetHeight * imgAspect;
      offsetX = (targetWidth - drawW) * 0.5;
      offsetY = 0;
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    lastDrawnFrameRef.current = drawIdx;
  }, []);

  // Priority progressive preloading of all 118 Bengaluru drone frames
  useEffect(() => {
    let cancelled = false;
    const total = HERO_FRAMES.length;

    const loadSingleFrame = (index: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled || loadedFlagsRef.current[index]) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (cancelled) {
            resolve();
            return;
          }
          imagesRef.current[index] = img;
          loadedFlagsRef.current[index] = true;
          if (index === 0) {
            setFirstFrameReady(true);
            drawFrameToCanvas(Math.round(currentFrameRef.current));
          } else if (Math.abs(index - Math.round(currentFrameRef.current)) <= 2) {
            drawFrameToCanvas(Math.round(currentFrameRef.current));
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = HERO_FRAMES[index];
      });

    async function preloadFrames() {
      // 1. Frame 0 first for instant paint
      await loadSingleFrame(0);

      // 2. Every 4th keyframe across the timeline so instant scroll jumps look sharp
      const keyframeIndices: number[] = [];
      const remainderIndices: number[] = [];
      for (let i = 1; i < total; i++) {
        if (i % 4 === 0 || i === total - 1) {
          keyframeIndices.push(i);
        } else {
          remainderIndices.push(i);
        }
      }

      const loadQueue = [...keyframeIndices, ...remainderIndices];
      const concurrency = 6;
      let cursor = 0;

      const worker = async () => {
        while (!cancelled && cursor < loadQueue.length) {
          const nextIdx = loadQueue[cursor++];
          await loadSingleFrame(nextIdx);
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => worker()));
    }

    void preloadFrames();

    return () => {
      cancelled = true;
    };
  }, [drawFrameToCanvas]);

  // Resize observer so canvas stays razor sharp on viewport changes
  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const handleResize = () => {
      drawFrameToCanvas(Math.round(currentFrameRef.current));
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(container);
    window.addEventListener('resize', handleResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [drawFrameToCanvas]);

  // Smoothly scroll into the second section (#problem) at the end of the flyover
  const cancelSectionTransition = useCallback(() => {
    if (transitionRafRef.current !== null) {
      cancelAnimationFrame(transitionRafRef.current);
      transitionRafRef.current = null;
    }
  }, []);

  const transitionToSecondSection = useCallback(() => {
    const problemEl = document.getElementById('problem');
    if (!problemEl) return;

    cancelSectionTransition();
    autoAdvanceCooldownRef.current = Date.now() + 1800;

    const startY = window.scrollY;
    const targetY = problemEl.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(targetY - startY) < 8) return;

    const durationMs = 950;
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      // Smooth quintic ease-out for silky landing into section 2
      const eased = 1 - Math.pow(1 - t, 4);
      window.scrollTo({
        top: startY + (targetY - startY) * eased,
        behavior: 'instant',
      });
      if (t < 1) {
        transitionRafRef.current = requestAnimationFrame(step);
      } else {
        transitionRafRef.current = null;
      }
    };

    transitionRafRef.current = requestAnimationFrame(step);
  }, [cancelSectionTransition]);

  // Cancel any auto-transition if user manually scrolls or presses keys
  useEffect(() => {
    const onCancel = () => cancelSectionTransition();
    window.addEventListener('wheel', onCancel, { passive: true });
    window.addEventListener('touchstart', onCancel, { passive: true });
    window.addEventListener('keydown', onCancel);
    return () => {
      window.removeEventListener('wheel', onCancel);
      window.removeEventListener('touchstart', onCancel);
      window.removeEventListener('keydown', onCancel);
      cancelSectionTransition();
    };
  }, [cancelSectionTransition]);

  // Scroll listener + smooth RAF interpolation across all 118 frames
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId: number | null = null;
    let lastUiSync = 0;

    const updateTargetFromScroll = () => {
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));

      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > prevScrollYRef.current;
      const prevRaw = prevRawProgressRef.current;
      prevScrollYRef.current = currentScrollY;
      prevRawProgressRef.current = raw;

      targetTitleOpacityRef.current =
        raw <= 0.3 ? 1 : Math.max(0, 1 - (raw - 0.3) / 0.22);

      if (prefersReducedMotion) {
        targetFrameRef.current = 0;
        currentFrameRef.current = 0;
        currentTitleOpacityRef.current = targetTitleOpacityRef.current;
        if (heroTitleRef.current) {
          heroTitleRef.current.style.opacity = String(targetTitleOpacityRef.current);
        }
        setScrollProgress(raw);
        return;
      }

      targetFrameRef.current = raw * (HERO_FRAMES.length - 1);

      // Automatically reveal the second section once the user scrolls to the end of frame 118
      if (
        scrollingDown &&
        prevRaw < 0.985 &&
        raw >= 0.985 &&
        Date.now() > autoAdvanceCooldownRef.current &&
        rect.bottom > window.innerHeight * 0.6
      ) {
        transitionToSecondSection();
      }

      const now = performance.now();
      if (now - lastUiSync > 50) {
        lastUiSync = now;
        setScrollProgress(raw);
      }
    };

    const renderTick = () => {
      const target = targetFrameRef.current;
      const current = currentFrameRef.current;
      const diff = target - current;

      if (Math.abs(diff) > 0.04) {
        currentFrameRef.current = current + diff * 0.2;
      } else {
        currentFrameRef.current = target;
      }

      const rounded = Math.round(currentFrameRef.current);
      if (rounded !== lastDrawnFrameRef.current) {
        drawFrameToCanvas(rounded);
      }

      const titleTarget = targetTitleOpacityRef.current;
      const titleCurrent = currentTitleOpacityRef.current;
      const titleDiff = titleTarget - titleCurrent;
      if (Math.abs(titleDiff) > 0.005) {
        currentTitleOpacityRef.current = titleCurrent + titleDiff * 0.18;
      } else {
        currentTitleOpacityRef.current = titleTarget;
      }
      if (heroTitleRef.current) {
        const op = currentTitleOpacityRef.current;
        heroTitleRef.current.style.opacity = op.toFixed(3);
        heroTitleRef.current.style.transform = `translate3d(0, ${((1 - op) * -18).toFixed(1)}px, 0)`;
      }

      rafId = requestAnimationFrame(renderTick);
    };

    updateTargetFromScroll();
    rafId = requestAnimationFrame(renderTick);
    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
    };
  }, [drawFrameToCanvas, transitionToSecondSection]);

  const hotspotLayerOpacity = Math.max(0, Math.min(1, 1 - scrollProgress / 0.28));

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative h-[320vh] bg-slate-50"
    >
      {/* Sticky Full-Viewport Scroll-Scrubbed Drone Flyover Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 min-h-screen lg:h-screen w-full overflow-hidden flex items-center justify-center pt-16 md:pt-20"
      >
        {/* Instant First-Frame Underlay + Fallback */}
        {!fallbackError ? (
          <img
            src={HERO_FRAMES[0]}
            alt="Aerial night flyover of Bengaluru illuminated corridors"
            referrerPolicy="no-referrer"
            onError={() => setFallbackError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center brightness-105 contrast-105 pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-slate-200 via-sky-100 to-slate-100" />
        )}

        {/* High-FPS 118-Frame Scroll-Driven Canvas */}
        <canvas
          ref={canvasRef}
          aria-label="Scroll-driven Bengaluru night flyover animation"
          className={`absolute inset-0 w-full h-full pointer-events-none brightness-105 contrast-105 transition-opacity duration-300 ${
            firstFrameReady ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Balanced atmospheric gradient so the aerial view blends cleanly into light UI panels */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/10 to-white/15 pointer-events-none" />

        {/* Seamless End-of-Flyover Dissolve into Light Section 2 (slate-50) */}
        <div
          className="absolute inset-0 bg-slate-50 pointer-events-none transition-opacity duration-200"
          style={{ opacity: Math.max(0, Math.min(0.85, (scrollProgress - 0.86) / 0.14 * 0.85)) }}
          aria-hidden="true"
        />

        {/* Interactive Landmark Pins (aligned to opening aerial framing, fading out during zoom) */}
        {hotspotLayerOpacity > 0.04 && (
          <svg
            style={{ opacity: hotspotLayerOpacity }}
            className="absolute inset-0 w-full h-full transition-opacity duration-150"
            viewBox="0 0 1440 810"
            preserveAspectRatio="xMidYMid slice"
            aria-label="Interactive Bengaluru corridor landmarks"
          >
            {HERO_HOTSPOTS.map((pt) => {
              const isSelected = activeHotspot.id === pt.id;
              const ringColor =
                pt.status === 'Critical'
                  ? '#fb7185'
                  : pt.status === 'Moderate'
                  ? '#fbbf24'
                  : '#38bdf8';

              return (
                <g
                  key={pt.id}
                  onClick={() => setActiveHotspot(pt)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 22 : 14}
                    fill={ringColor}
                    fillOpacity={isSelected ? 0.25 : 0.12}
                    stroke={ringColor}
                    strokeWidth={isSelected ? 1.8 : 1.1}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6.5 : 4.5}
                    fill={ringColor}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x + 14}
                    y={pt.y + 4}
                    fill={isSelected ? '#ffffff' : '#f1f5f9'}
                    fontSize={isSelected ? '13' : '11.5'}
                    fontWeight={isSelected ? '700' : '500'}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Centered URBAN SYNC Title (fades out smoothly after 30% scrolling) */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 md:px-10 flex items-center justify-center pointer-events-none">
          <div
            ref={heroTitleRef}
            className="text-center select-none will-change-[opacity,transform]"
          >
            <h1 className="font-display text-5xl sm:text-7xl md:text-8xl font-extrabold tracking-[0.22em] text-white uppercase drop-shadow-[0_6px_28px_rgba(15,23,42,0.55)]">
              URBAN SYNC
            </h1>
          </div>
        </div>
      </div>
    </section>
  );
}
