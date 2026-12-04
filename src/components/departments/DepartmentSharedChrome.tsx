import { ReactNode, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Droplets,
  Navigation,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  TimeHorizon,
  useCitySimulation,
} from '../../context/CitySimulationContext.tsx';
import { HORIZON_LABELS } from '../../data/bengaluruDepartmentsData.ts';
import { PageId } from '../../types/city.ts';
import { BengaluruCitySearchBar } from './BengaluruCitySearchBar.tsx';
import { CityIncidentSimulatorPanel } from './CityIncidentSimulatorPanel.tsx';

interface DepartmentShellHeaderProps {
  activeDepartment: 'water' | 'electricity' | 'traffic' | 'waste';
  pageTitle: string;
  departmentLabel: string;
  subtitle: string;
  onNavigatePage: (page: PageId) => void;
  simulationControls?: ReactNode;
}

const DEPT_TABS: {
  id: 'water' | 'electricity' | 'traffic' | 'waste';
  label: string;
  icon: typeof Droplets;
}[] = [
  { id: 'water', label: 'Water Intelligence', icon: Droplets },
  { id: 'electricity', label: 'Electricity Intelligence', icon: Zap },
  { id: 'traffic', label: 'Traffic & Transportation', icon: Navigation },
  { id: 'waste', label: 'Waste Management', icon: Trash2 },
];

export function DepartmentShellHeader({
  activeDepartment,
  pageTitle,
  departmentLabel,
  subtitle,
  onNavigatePage,
  simulationControls,
}: DepartmentShellHeaderProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    timeHorizon,
    setTimeHorizon,
    activeCascadeAlerts,
    hasActiveSimulation,
    resetAllSimulations,
  } = useCitySimulation();

  const [showCitySimulator, setShowCitySimulator] = useState(false);

  const sectorStatus = (id: 'water' | 'electricity' | 'traffic' | 'waste') => {
    if (id === 'water') {
      return locationSnapshots.some((s) => s.water.status === 'Critical') ? 'Alert' : 'Normal';
    }
    if (id === 'electricity') {
      return locationSnapshots.some((s) => s.electricity.outageActive) ? 'Alert' : 'Normal';
    }
    if (id === 'traffic') {
      return locationSnapshots.filter((s) => s.traffic.status === 'Heavy').length >= 4
        ? 'Alert'
        : 'Normal';
    }
    return locationSnapshots.some((s) => s.waste.status === 'Overflow Risk') ? 'Alert' : 'Normal';
  };

  return (
    <div className="space-y-5">
      {/* Top Department Switcher Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {DEPT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeDepartment;
            const alertState = sectorStatus(tab.id) === 'Alert';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigatePage(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-blue-600'}`} aria-hidden="true" />
                <span>{tab.label}</span>
                {alertState && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? 'bg-amber-300' : 'bg-rose-500 animate-pulse'
                    }`}
                    title="Active high-risk or simulated condition"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCitySimulator((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
              showCitySimulator
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>City-Wide Simulator ({locationSnapshots.length} Wards)</span>
          </button>

          <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-600">
            SIMULATED · API-READY
          </span>

          {hasActiveSimulation && (
            <button
              type="button"
              onClick={resetAllSimulations}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Simulations</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable City-Wide Incident Simulation Drawer */}
      {showCitySimulator && (
        <CityIncidentSimulatorPanel defaultCategory={activeDepartment} compact />
      )}

      {/* Page Title & Quick Scenario Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-blue-600 tracking-wide uppercase">
              {departmentLabel} · Bengaluru ({locationSnapshots.length} Localities)
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
              City-Wide Connected Twin
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{subtitle}</p>
        </div>

        {simulationControls && (
          <div className="xl:min-w-[360px] rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-2.5">
            {simulationControls}
          </div>
        )}
      </div>

      {/* Interconnected Cross-Sector Simulation Alert Strip */}
      {activeCascadeAlerts.length > 0 && (
        <div className="space-y-2">
          {activeCascadeAlerts.slice(0, 4).map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl border p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                alert.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    alert.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                  }`}
                  aria-hidden="true"
                />
                <div className="text-xs space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-200 uppercase font-bold">
                      {alert.provenance}
                    </span>
                    <p className="font-semibold">
                      {alert.title} ·{' '}
                      <span className="font-mono uppercase">
                        {alert.sourceSector} → {alert.targetSectors.join(' & ')}
                      </span>
                    </p>
                  </div>
                  <p className="opacity-90">{alert.summary}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openLocationDashboard(alert.locationId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-[11px] font-semibold cursor-pointer shadow-2xs"
                >
                  <span>Inspect {alert.locationName}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
                {alert.targetSectors.map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => onNavigatePage(target)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 hover:text-blue-700 hover:border-blue-300 text-[11px] font-semibold cursor-pointer shadow-2xs"
                  >
                    <span className="capitalize">{target}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Prominent Search Any Area in Bengaluru + Quick Area Selector + Time Window */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex-1">
            <BengaluruCitySearchBar compact />
          </div>

          {/* Date / Time Horizon Selector */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <CalendarClock className="w-3.5 h-3.5 text-slate-500 mr-1" aria-hidden="true" />
            {(Object.keys(HORIZON_LABELS) as TimeHorizon[]).map((h) => {
              const active = timeHorizon === h;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setTimeHorizon(h)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 border-blue-300 font-semibold'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {HORIZON_LABELS[h]}
                </button>
              );
            })}
          </div>
        </div>

        {/* City-Wide Focus Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setSelectedLocationId(null)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
              !selectedLocationId
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
            }`}
          >
            All {locationSnapshots.length} Bengaluru Wards
          </button>
          {[...locationSnapshots]
            .sort((a, b) => b.overallRiskScore - a.overallRiskScore)
            .slice(0, 9)
            .map((snap) => {
              const active = selectedLocationId === snap.location.id;
              return (
                <button
                  key={snap.location.id}
                  type="button"
                  onClick={() => setSelectedLocationId(snap.location.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {snap.location.name}
                </button>
              );
            })}
          {selectedLocationId && (
            <button
              type="button"
              onClick={() => openLocationDashboard(selectedLocationId)}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 hover:bg-cyan-100 cursor-pointer"
            >
              <span>Inspect Ward Modal</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function KpiStatCard({
  label,
  value,
  subtext,
  tone = 'blue',
  badge,
}: {
  label: string;
  value: string | number;
  subtext: string;
  tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
  badge?: string;
}) {
  const toneColor =
    tone === 'rose'
      ? 'text-rose-600'
      : tone === 'amber'
      ? 'text-amber-600'
      : tone === 'emerald'
      ? 'text-emerald-600'
      : tone === 'violet'
      ? 'text-violet-600'
      : 'text-blue-600';

  const badgeTone =
    tone === 'rose'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : tone === 'amber'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : tone === 'violet'
      ? 'bg-violet-50 text-violet-700 border-violet-200'
      : 'bg-blue-50 text-blue-700 border-blue-200';

  return (
    <motion.div
      key={String(value)}
      initial={{ opacity: 0.75, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {badge && (
          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-medium ${badgeTone}`}>
            {badge}
          </span>
        )}
      </div>
      <p className={`font-mono text-2xl font-bold tabular-nums ${toneColor}`}>{value}</p>
      <p className="text-[11px] text-slate-500">{subtext}</p>
    </motion.div>
  );
}

export interface ActionRecommendationItem {
  id: string;
  priority: 'Critical' | 'High' | 'Medium';
  zone: string;
  title: string;
  detail: string;
  actionLabel: string;
}

export function RecommendedActionsPanel({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: ActionRecommendationItem[];
}) {
  const { dispatchedActionIds, toggleActionDispatch } = useCitySimulation();

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-medium">
          Advisory Dispatch Queue
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const dispatched = dispatchedActionIds.includes(item.id);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span
                    className={`px-2 py-0.5 rounded border font-semibold ${
                      item.priority === 'Critical'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : item.priority === 'High'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    {item.priority}
                  </span>
                  <span className="text-slate-600 font-semibold">{item.zone}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600">{item.detail}</p>
              </div>

              <button
                type="button"
                onClick={() => toggleActionDispatch(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  dispatched
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {dispatched && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{dispatched ? 'Crew Dispatched' : item.actionLabel}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
