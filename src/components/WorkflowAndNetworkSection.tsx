import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { BrainCircuit, Database, GitMerge, ShieldCheck } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    step: 'Step 01',
    title: 'Collect',
    description:
      'Ingest telemetry and structured feeds across Bengaluru traffic sensors, power substations, water trunk lines, and civic asset registries.',
    icon: Database,
    detail: 'Traffic loop detectors · 66kV/220kV substation SCADA · Cauvery trunk flowmeters',
  },
  {
    step: 'Step 02',
    title: 'Connect',
    description:
      'Normalize disparate departmental formats into a single geospatial and temporal graph inside UrbanSync AI.',
    icon: GitMerge,
    detail: 'Unified GeoJSON coordinates · Shared Bengaluru zone taxonomy · Event correlation',
  },
  {
    step: 'Step 03',
    title: 'Analyze',
    description:
      'Apply anomaly detection and AI pattern correlation to identify emerging bottlenecks before cascading outages occur.',
    icon: BrainCircuit,
    detail: 'Cross-sector risk scoring · Acoustic seepage pattern recognition · Load forecasting',
  },
  {
    step: 'Step 04',
    title: 'Respond',
    description:
      'Deliver prioritized alerts, cross-agency routing advisories, and actionable maintenance schedules to urban operators.',
    icon: ShieldCheck,
    detail: 'Automated triage · Coordinated utility dispatch · Emergency corridor alerts',
  },
];

interface NetworkLink {
  id: string;
  pair: string;
  headline: string;
  mechanism: string;
  bengaluruExample: string;
  nodes: [string, string];
}

const LINKS: NetworkLink[] = [
  {
    id: 'traffic-electricity',
    pair: 'Traffic ↔ Electricity',
    headline: 'Signal continuity depends on grid stability',
    mechanism:
      'Substation voltage dips or feeder trips de-energize intersection controllers, triggering instant corridor gridlock unless pre-switched to battery backup.',
    bengaluruExample:
      'Electronic City Feeder B2 harmonic spikes directly affect Hosur Road adaptive signal cabinets.',
    nodes: ['traffic', 'electricity'],
  },
  {
    id: 'traffic-infra',
    pair: 'Traffic ↔ Public Infrastructure',
    headline: 'Surface drainage governs road capacity',
    mechanism:
      'Culvert siltation and damaged utility manholes convert moderate rainfall into arterial bottlenecks across multi-lane flyover approaches.',
    bengaluruExample:
      'Bellandur Lake outfall capacity reduction amplifies Outer Ring Road evening travel times.',
    nodes: ['traffic', 'infrastructure'],
  },
  {
    id: 'water-electricity',
    pair: 'Water ↔ Electricity',
    headline: 'Pumping stations are major grid loads',
    mechanism:
      'High-head Cauvery trunk relays require continuous substation power; uncoordinated pumping worsens peak commercial energy strain.',
    bengaluruExample:
      'Shifting TK Halli pumping windows off peak evening hours relieves southern feeder load.',
    nodes: ['water', 'electricity'],
  },
  {
    id: 'infra-utilities',
    pair: 'Infrastructure ↔ Public Utilities',
    headline: 'Shared underground corridors demand coordination',
    mechanism:
      'Unmapped excavation for one utility damages adjacent fiber, power ducts, and water distribution mains.',
    bengaluruExample:
      'Central Business District smart utility ducts integrate moisture and structural health telemetry.',
    nodes: ['infrastructure', 'water'],
  },
  {
    id: 'traffic-emergency',
    pair: 'Traffic ↔ Emergency Services',
    headline: 'Ambulance and dispatch speed rely on corridor visibility',
    mechanism:
      'Predicting junction spillover enables dynamic green-wave signal prioritization and alternative service-road routing.',
    bengaluruExample:
      'Silk Board saturation alerts trigger early Agara bypass advisories for emergency vehicles.',
    nodes: ['traffic', 'emergency'],
  },
];

const GRAPH_NODES: Record<
  string,
  { x: number; y: number; label: string; color: string }
> = {
  traffic: { x: 260, y: 78, label: 'Traffic & Transit', color: '#d97706' },
  electricity: { x: 438, y: 182, label: 'Electricity Grid', color: '#0284c7' },
  water: { x: 372, y: 318, label: 'Water Supply', color: '#2563eb' },
  infrastructure: { x: 148, y: 318, label: 'Public Infrastructure', color: '#7c3aed' },
  emergency: { x: 82, y: 182, label: 'Emergency & Civic', color: '#e11d48' },
};

export function WorkflowAndNetworkSection() {
  const workflowRef = useRef<HTMLElement | null>(null);
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [activeLinkId, setActiveLinkId] = useState<string>('traffic-electricity');

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.workflow-stage', {
        y: 20,
        opacity: 0,
        duration: 0.55,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: workflowRef.current,
          start: 'top 80%',
          once: true,
        },
      });
    }, workflowRef);

    return () => ctx.revert();
  }, []);

  // Gentle auto-walkthrough across the 4 stages
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStageIdx((i) => (i + 1) % STAGES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const activeLink = LINKS.find((l) => l.id === activeLinkId) ?? LINKS[0];

  const handleSvgNodeClick = (nodeKey: string) => {
    const match = LINKS.find((l) => l.nodes.includes(nodeKey));
    if (match) setActiveLinkId(match.id);
  };

  return (
    <>
      {/* Section 6: How UrbanSync Works */}
      <section
        ref={workflowRef}
        className="relative py-20 md:py-28 bg-white border-t border-slate-200 overflow-hidden"
      >
        <div
          className="absolute -bottom-20 left-1/3 w-[480px] h-[480px] rounded-full bg-sky-100/70 blur-[130px] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              How UrbanSync Works
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              From siloed signals to coordinated action.
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div
              className="hidden lg:block absolute top-11 left-12 right-12 h-0.5 bg-gradient-to-r from-blue-200 via-sky-300 to-indigo-200"
              aria-hidden="true"
            />

            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = idx === activeStageIdx;
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  className={`workflow-stage text-left relative rounded-xl border p-6 space-y-4 transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-white border-blue-500 shadow-lg shadow-blue-600/10 -translate-y-1'
                      : 'bg-slate-50 border-slate-200 hover:border-blue-300 hover:bg-white shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className={`w-11 h-11 rounded-lg border flex items-center justify-center relative z-10 transition-colors ${
                        isActive
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-blue-50 border-blue-200 text-blue-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                      {stage.step}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      {stage.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {stage.description}
                    </p>
                  </div>

                  <p className="pt-2 border-t border-slate-200 text-xs text-blue-700 font-medium leading-snug">
                    {stage.detail}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 7: Interconnected City Systems */}
      <section
        id="interconnected"
        className="relative py-20 md:py-28 bg-slate-50 border-t border-slate-200 overflow-hidden"
      >
        <div
          className="absolute top-1/3 right-1/4 w-[460px] h-[460px] rounded-full bg-indigo-100/70 blur-[140px] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-blue-600 tracking-wide">
                Interconnected City Systems
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
                Every urban system depends on every other.
              </h2>
            </div>
            <p className="text-sm md:text-base text-slate-600 max-w-md">
              Click any node or coupling path to animate real-time dependency signals across Bengaluru&apos;s urban mesh.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Animated SVG Dependency Mesh with Traveling Signal Pulses */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <svg
                viewBox="0 0 520 385"
                className="w-full h-auto"
                role="img"
                aria-label="Interconnected city systems dependency network"
              >
                <defs>
                  <filter id="meshGlow">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {LINKS.map((link) => {
                  const a = GRAPH_NODES[link.nodes[0]];
                  const b = GRAPH_NODES[link.nodes[1]];
                  const isActive = link.id === activeLink.id;
                  const pathD = `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
                  const revPathD = `M ${b.x} ${b.y} L ${a.x} ${a.y}`;

                  return (
                    <g
                      key={link.id}
                      onClick={() => setActiveLinkId(link.id)}
                      className="cursor-pointer"
                    >
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isActive ? '#2563eb' : 'rgba(148,163,184,0.38)'}
                        strokeWidth={isActive ? 3 : 1.5}
                        strokeDasharray={isActive ? '7 6' : undefined}
                      >
                        {isActive && (
                          <animate
                            attributeName="stroke-dashoffset"
                            from="39"
                            to="0"
                            dur="1.2s"
                            repeatCount="indefinite"
                          />
                        )}
                      </path>

                      {isActive && (
                        <>
                          <circle r="4.5" fill="#2563eb">
                            <animateMotion dur="2s" repeatCount="indefinite" path={pathD} />
                          </circle>
                          <circle r="4.5" fill="#6366f1">
                            <animateMotion dur="2.4s" repeatCount="indefinite" path={revPathD} />
                          </circle>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* Center Hub */}
                <circle
                  cx="260"
                  cy="210"
                  r="38"
                  fill="#eff6ff"
                  stroke="#2563eb"
                  strokeWidth="2"
                />
                <text
                  x="260"
                  y="207"
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Outfit, sans-serif"
                >
                  UrbanSync
                </text>
                <text
                  x="260"
                  y="223"
                  textAnchor="middle"
                  fill="#2563eb"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Core
                </text>

                {/* System Nodes (Clickable) */}
                {Object.entries(GRAPH_NODES).map(([key, node]) => {
                  const highlighted = activeLink.nodes.includes(key);
                  return (
                    <g
                      key={key}
                      onClick={() => handleSvgNodeClick(key)}
                      className="cursor-pointer"
                    >
                      <line
                        x1="260"
                        y1="210"
                        x2={node.x}
                        y2={node.y}
                        stroke="rgba(37,99,235,0.16)"
                        strokeWidth="1"
                      />
                      {highlighted && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="30"
                          fill={node.color}
                          fillOpacity="0.14"
                        >
                          <animate
                            attributeName="r"
                            values="24;32;24"
                            dur="2.4s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={highlighted ? 24 : 19}
                        fill="#ffffff"
                        stroke={highlighted ? node.color : '#cbd5e1'}
                        strokeWidth={highlighted ? 2.5 : 1.5}
                      />
                      <circle cx={node.x} cy={node.y} r="5.5" fill={node.color} />
                      <text
                        x={node.x}
                        y={node.y + (node.y < 150 ? -34 : 40)}
                        textAnchor="middle"
                        fill={highlighted ? '#0f172a' : '#475569'}
                        fontSize="12"
                        fontWeight={highlighted ? '700' : '600'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Right: Coupling Selector & Dependency Explanation */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                {LINKS.map((link) => {
                  const active = link.id === activeLink.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => setActiveLinkId(link.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 shadow-xs'
                      }`}
                    >
                      {link.pair}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeLink.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 space-y-5 shadow-sm"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-semibold text-blue-600">
                      Dependency Path · {activeLink.pair}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-slate-900">
                      {activeLink.headline}
                    </h3>
                  </div>

                  <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                    {activeLink.mechanism}
                  </p>

                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-xs font-medium text-slate-500 mb-1">
                      Bengaluru Operational Scenario (Demonstration)
                    </p>
                    <p className="text-sm text-blue-700 font-medium leading-relaxed">
                      {activeLink.bengaluruExample}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
