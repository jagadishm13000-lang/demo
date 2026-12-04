import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Car, Droplets, Layers, Network, Zap } from 'lucide-react';
import { SectorKey } from '../types/city.ts';

interface SolutionsSectionProps {
  onSelectSolution: (sector: SectorKey) => void;
}

interface SolutionCardData {
  key: SectorKey;
  index: string;
  title: string;
  description: string;
  metric: string;
  image: string;
  icon: typeof Car;
}

const SOLUTIONS: SolutionCardData[] = [
  {
    key: 'traffic',
    index: '01',
    title: 'Traffic Intelligence',
    description:
      'Monitor arterial corridor speeds, pinpoint congestion hotspots like Silk Board and ORR, and visualize transit bottlenecks before gridlock spreads.',
    metric: 'Corridor Flow & Signal Visibility',
    image: '/src/assets/images/solution_traffic_corridor_1794892297613.jpg',
    icon: Car,
  },
  {
    key: 'electricity',
    index: '02',
    title: 'Energy Intelligence',
    description:
      'Track substation transformer utilization, evening peak commercial demand, and feeder outage alerts across Bengaluru zones.',
    metric: 'Substation & Feeder Telemetry',
    image: '/src/assets/images/solution_energy_grid_1794892297671.jpg',
    icon: Zap,
  },
  {
    key: 'water',
    index: '03',
    title: 'Water Intelligence',
    description:
      'Visualize Cauvery trunk distribution pressure, reservoir capacity trends, and acoustic anomaly indicators for early leak response.',
    metric: 'Trunk Pressure & Leakage Signals',
    image: '/src/assets/images/solution_water_network_1794892297667.jpg',
    icon: Droplets,
  },
  {
    key: 'infrastructure',
    index: '04',
    title: 'Infrastructure Intelligence',
    description:
      'Monitor public assets, stormwater culvert capacity, underground utility ducts, and preventive municipal maintenance workflows.',
    metric: 'Civic Asset & Drainage Health',
    image: '/src/assets/images/hero_bengaluru_aerial_1794892296150.jpg',
    icon: Layers,
  },
  {
    key: 'all',
    index: '05',
    title: 'Unified City Intelligence',
    description:
      'Bring traffic, power, water, and civic datasets into a single operational command center with AI-assisted cross-system correlation.',
    metric: 'Centralized Multi-Agency Command',
    image: '/src/assets/images/future_bengaluru_vision_1794892298324.jpg',
    icon: Network,
  },
];

function InteractiveSolutionCard({
  sol,
  idx,
  failed,
  onImageError,
  onSelect,
}: {
  sol: SolutionCardData;
  idx: number;
  failed: boolean;
  onImageError: () => void;
  onSelect: () => void;
}) {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const Icon = sol.icon;
  const colSpan = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
  const heightClass = idx < 2 ? 'min-h-[350px]' : 'min-h-[320px]';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: idx * 0.06 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(null)}
      onClick={onSelect}
      className={`${colSpan} ${heightClass} group relative rounded-xl overflow-hidden border border-slate-200 hover:border-blue-400 bg-white flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 cursor-pointer shadow-sm hover:shadow-xl hover:shadow-blue-600/10`}
    >
      {/* Interactive Cursor Spotlight */}
      {coords && (
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
          style={{
            background: `radial-gradient(280px circle at ${coords.x}px ${coords.y}px, rgba(37, 99, 235, 0.07), transparent 70%)`,
          }}
        />
      )}

      {/* Top Media Strip */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-slate-100">
        {!failed ? (
          <img
            src={sol.image}
            alt={sol.title}
            referrerPolicy="no-referrer"
            onError={onImageError}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-blue-100 via-sky-50 to-slate-100" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-3">
          <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-white/95 text-blue-700 border border-slate-200 shadow-xs tabular-nums">
            {sol.index} · {sol.metric}
          </span>
          <div className="w-9 h-9 rounded-lg border border-blue-200 bg-white/95 backdrop-blur-md flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 group-hover:scale-110 transition-all duration-200 shadow-xs">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="relative z-20 p-6 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <h3 className="font-display text-2xl font-semibold text-slate-900">
            {sol.title}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {sol.description}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 group-hover:text-blue-700 transition-colors">
            <span>Explore solution in dashboard</span>
            <ArrowUpRight
              className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function SolutionsSection({ onSelectSolution }: SolutionsSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      id="solutions"
      className="relative py-20 md:py-28 bg-white border-t border-slate-200 overflow-hidden"
    >
      <div
        className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full bg-blue-50 blur-[140px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              The UrbanSync Solution
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              One city. One intelligent platform.
            </h2>
          </div>
          <p className="text-sm md:text-base text-slate-600 max-w-md leading-relaxed">
            Five interactive intelligence modules built to replace fragmented department silos with shared operational clarity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {SOLUTIONS.map((sol, idx) => (
            <InteractiveSolutionCard
              key={sol.title}
              sol={sol}
              idx={idx}
              failed={Boolean(failedImages[sol.title])}
              onImageError={() =>
                setFailedImages((prev) => ({ ...prev, [sol.title]: true }))
              }
              onSelect={() => onSelectSolution(sol.key)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
