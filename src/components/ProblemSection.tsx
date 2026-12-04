import { useRef, useState, useEffect } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Activity, Car, Database, Droplets, Play, Pause, Zap } from 'lucide-react';

interface ChallengeItem {
  id: string;
  code: string;
  title: string;
  icon: typeof Car;
  accent: string;
  bullets: string[];
  cascadeSummary: string;
  impacts: { target: string; effect: string; severity: number }[];
}

const CHALLENGES: ChallengeItem[] = [
  {
    id: 'traffic',
    code: '01',
    title: 'Traffic Congestion',
    icon: Car,
    accent: '#d97706',
    bullets: [
      'Increasing vehicle density on arterial rings',
      'Interchange bottlenecks at Silk Board and KR Puram',
      'Delayed emergency response vehicle movement',
      'Signal spillover during localized roadwork',
    ],
    cascadeSummary:
      'Severe corridor gridlock blocks municipal maintenance crews, delays emergency response, and concentrates evening commercial power demand.',
    impacts: [
      { target: 'Public Infrastructure', effect: 'Delays field repair dispatch to broken utility assets', severity: 84 },
      { target: 'Emergency Services', effect: 'Extends ambulance transit windows across Outer Ring Road', severity: 92 },
      { target: 'Electricity Grid', effect: 'Shifts evening peak load patterns across commercial hubs', severity: 68 },
    ],
  },
  {
    id: 'electricity',
    code: '02',
    title: 'Electricity Infrastructure',
    icon: Zap,
    accent: '#0284c7',
    bullets: [
      'Unexpected localized feeder disruptions',
      'Sharp evening commercial demand fluctuations',
      'Aging substation transformer thermal stress',
      'Uncoordinated load shedding across zones',
    ],
    cascadeSummary:
      'A feeder trip or voltage dip immediately disables intersection traffic signals and halts water booster pumping stations.',
    impacts: [
      { target: 'Traffic Signals', effect: 'Unpowered signal controllers trigger instant corridor gridlock', severity: 90 },
      { target: 'Water Pumping', effect: 'Pressure drops across high-elevation municipal reservoirs', severity: 82 },
      { target: 'Civic Lighting', effect: 'Reduces corridor visibility along arterial flyovers', severity: 71 },
    ],
  },
  {
    id: 'water',
    code: '03',
    title: 'Water Management',
    icon: Droplets,
    accent: '#2563eb',
    bullets: [
      'Intermittent ward-level supply interruptions',
      'Sub-surface trunk leakage detection delays',
      'Uneven pressure across distribution zones',
      'Reactive excavation of arterial roads',
    ],
    cascadeSummary:
      'Undetected main leaks undermine road pavement sub-bases, forcing emergency carriageway closures that disrupt traffic flow.',
    impacts: [
      { target: 'Traffic Corridors', effect: 'Emergency pipeline excavation forces multi-day lane closures', severity: 86 },
      { target: 'Electricity Demand', effect: 'Compensatory pumping drives unscheduled feeder load', severity: 74 },
      { target: 'Public Infrastructure', effect: 'Soil washout weakens adjacent storm drains and ducts', severity: 79 },
    ],
  },
  {
    id: 'infrastructure',
    code: '04',
    title: 'Public Infrastructure',
    icon: Activity,
    accent: '#7c3aed',
    bullets: [
      'Limited real-time visibility into civic asset health',
      'Delayed preventive stormwater culvert maintenance',
      'Disconnected citizen and field-crew reporting',
      'Reactive monsoon flood response',
    ],
    cascadeSummary:
      'Silted stormwater culverts and damaged road surfaces turn routine evening rain into multi-hour traffic standstills and duct faults.',
    impacts: [
      { target: 'Traffic Flow', effect: 'Surface waterlogging reduces arterial capacity by up to 60%', severity: 94 },
      { target: 'Electricity Ducts', effect: 'Moisture ingress triggers preventive feeder isolation', severity: 76 },
      { target: 'Water Quality', effect: 'Cross-contamination risk near aging distribution chambers', severity: 69 },
    ],
  },
  {
    id: 'data',
    code: '05',
    title: 'Fragmented City Data',
    icon: Database,
    accent: '#059669',
    bullets: [
      'Independent siloed agency monitoring portals',
      'No shared cross-department incident context',
      'Slow manual coordination between utilities',
      'Missing predictive risk correlation',
    ],
    cascadeSummary:
      'When traffic, power, water, and civic teams operate on isolated dashboards, cascading urban failures are discovered only after citizens feel them.',
    impacts: [
      { target: 'All Municipal Agencies', effect: 'Duplicate road digging and uncoordinated repair schedules', severity: 88 },
      { target: 'Decision Speed', effect: 'Hours lost reconciling separate spreadsheets and feeds', severity: 85 },
      { target: 'Predictive Planning', effect: 'Inability to anticipate compound multi-system events', severity: 91 },
    ],
  },
];

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ProblemSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>('traffic');
  const [autoPlay, setAutoPlay] = useState(true);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.45,
  });

  // Pure GPU compositor parallax & smooth scroll-coupled choreography
  const glowY = useTransform(smoothProgress, [0, 1], [-40, 60]);
  const headerY = useTransform(smoothProgress, [0, 0.24, 0.85, 1], [32, 0, 0, -18]);
  const headerOpacity = useTransform(smoothProgress, [0.02, 0.2], [0.25, 1]);
  const cardsColumnY = useTransform(smoothProgress, [0, 0.28, 0.85, 1], [36, 0, 0, -16]);
  const panelColumnY = useTransform(smoothProgress, [0, 0.32, 0.85, 1], [52, 0, 0, -28]);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setSelectedId((prev) => {
        const idx = CHALLENGES.findIndex((c) => c.id === prev);
        return CHALLENGES[(idx + 1) % CHALLENGES.length].id;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const active = CHALLENGES.find((c) => c.id === selectedId) ?? CHALLENGES[0];

  return (
    <section
      id="problem"
      ref={sectionRef}
      className="relative py-20 md:py-28 bg-slate-50 border-t border-slate-200 overflow-hidden scroll-mt-16 md:scroll-mt-20"
    >
      <motion.div
        style={{ y: glowY }}
        className="absolute -top-24 left-1/4 w-[480px] h-[480px] rounded-full bg-blue-100/75 blur-[130px] pointer-events-none will-change-transform"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
        <motion.div
          style={{ y: headerY, opacity: headerOpacity }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 will-change-transform"
        >
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              The Problem · A City Out of Sync
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
              A city doesn&apos;t have one problem. It has connected problems.
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Urban systems in Bengaluru are physically interdependent, yet digitally isolated. Select any challenge to watch how a single disruption cascades across the city.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 transition-colors self-start cursor-pointer shrink-0 shadow-xs"
          >
            {autoPlay ? (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{autoPlay ? 'Pause Cascade Cycle' : 'Auto-Cycle Cascades'}</span>
          </button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Five Interconnected Challenge Selectors */}
          <motion.div
            style={{ y: cardsColumnY }}
            className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 will-change-transform"
          >
            {CHALLENGES.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = item.id === active.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.6,
                    delay: idx * 0.06,
                    ease: SMOOTH_EASE,
                  }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    setAutoPlay(false);
                    setSelectedId(item.id);
                  }}
                  className={`text-left p-5 rounded-xl border transition-[background-color,border-color,box-shadow] duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    idx === 4 ? 'sm:col-span-2' : ''
                  } ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-500 shadow-md shadow-blue-600/10'
                      : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/60 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="font-mono text-xs text-blue-600 font-semibold tabular-nums">
                      {item.code}. {item.title}
                    </span>
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-200 ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-600">
                    {item.bullets.map((b) => (
                      <li key={b} className="leading-snug">
                        {b}
                      </li>
                    ))}
                  </ul>
                </motion.button>
              );
            })}
          </motion.div>

          {/* Right: Animated Ripple-Effect Cascade Diagram */}
          <motion.div
            style={{ y: panelColumnY }}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.7, delay: 0.12, ease: SMOOTH_EASE }}
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 md:p-8 space-y-6 shadow-sm will-change-transform"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                className="space-y-6"
              >
                <div className="space-y-2 border-b border-slate-200 pb-5">
                  <p className="text-xs font-semibold text-blue-600">
                    Cascading Impact Trace · Live Ripple Simulation
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-slate-900">
                    {active.title} Ripple
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {active.cascadeSummary}
                  </p>
                </div>

                {/* SVG Ripple Propagation Graph with Flowing Particles */}
                <div className="relative py-2">
                  <svg
                    viewBox="0 0 420 186"
                    className="w-full h-auto"
                    aria-label={`Cascade diagram for ${active.title}`}
                  >
                    <defs>
                      <linearGradient id="cascadeGlowLine" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={active.accent} />
                        <stop offset="100%" stopColor="#6366f1" />
                      </linearGradient>
                    </defs>

                    <rect
                      x="8"
                      y="68"
                      width="126"
                      height="48"
                      rx="8"
                      fill="#eff6ff"
                      stroke={active.accent}
                      strokeWidth="2"
                    />
                    <text
                      x="71"
                      y="96"
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {active.title.split(' ')[0]} Stress
                    </text>

                    {[28, 92, 156].map((targetY, i) => {
                      const pathId = `cascade-path-${active.id}-${i}`;
                      const d = `M 134 92 C 195 92, 200 ${targetY}, 256 ${targetY}`;
                      return (
                        <g key={targetY}>
                          <path
                            id={pathId}
                            d={d}
                            fill="none"
                            stroke="url(#cascadeGlowLine)"
                            strokeWidth="2"
                            strokeDasharray="6 6"
                          >
                            <animate
                              attributeName="stroke-dashoffset"
                              from="48"
                              to="0"
                              dur={`${1.5 + i * 0.35}s`}
                              repeatCount="indefinite"
                            />
                          </path>
                          <circle r="4" fill="#2563eb">
                            <animateMotion dur={`${1.6 + i * 0.3}s`} repeatCount="indefinite">
                              <mpath href={`#${pathId}`} />
                            </animateMotion>
                          </circle>
                          <circle cx="256" cy={targetY} r="4" fill="#6366f1" />
                          <rect
                            x="264"
                            y={targetY - 18}
                            width="148"
                            height="36"
                            rx="6"
                            fill="#f8fafc"
                            stroke="#cbd5e1"
                          />
                          <text
                            x="338"
                            y={targetY + 4}
                            textAnchor="middle"
                            fill="#0f172a"
                            fontSize="11"
                            fontWeight="600"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {active.impacts[i]?.target}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="space-y-3.5 pt-2 border-t border-slate-200">
                  {active.impacts.map((imp, idx) => (
                    <div key={imp.target} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-indigo-700">
                          {imp.target}
                        </span>
                        <span className="font-mono text-blue-700 font-semibold tabular-nums">
                          {imp.severity}% coupling
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{imp.effect}</p>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: imp.severity / 100 }}
                          transition={{
                            duration: 0.55,
                            delay: idx * 0.06,
                            ease: SMOOTH_EASE,
                          }}
                          style={{ transformOrigin: 'left' }}
                          className="h-full w-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
