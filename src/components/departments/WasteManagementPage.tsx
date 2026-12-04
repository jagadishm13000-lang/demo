import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Bug,
  Droplets,
  Trash2,
  Truck,
  Wind,
} from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import { buildWasteTelemetryFromSnapshots } from '../../data/bengaluruDepartmentsData.ts';
import { PageId } from '../../types/city.ts';
import { CityIncidentSimulatorPanel } from './CityIncidentSimulatorPanel.tsx';
import { CrossSectorImpactSection } from './CrossSectorImpactSection.tsx';
import { DepartmentBengaluruMap } from './DepartmentBengaluruMap.tsx';
import {
  ActionRecommendationItem,
  DepartmentShellHeader,
  KpiStatCard,
  RecommendedActionsPanel,
} from './DepartmentSharedChrome.tsx';

interface WasteManagementPageProps {
  mapsApiKey: string;
  quotaExceeded: boolean;
  onNavigatePage: (page: PageId) => void;
}

export function WasteManagementPage({
  mapsApiKey,
  quotaExceeded,
  onNavigatePage,
}: WasteManagementPageProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    wasteSurgeActive,
    setWasteSurgeActive,
  } = useCitySimulation();

  const data = buildWasteTelemetryFromSnapshots(locationSnapshots, selectedLocationId);

  const priorityWasteSnaps = [...locationSnapshots]
    .sort((a, b) => b.waste.overflowBins - a.waste.overflowBins)
    .slice(0, 3);

  const overflowWards = locationSnapshots.filter((s) => s.waste.status === 'Overflow Risk');
  const rainCriticalCount = locationSnapshots.filter((s) => s.water.status === 'Critical').length;

  const actions: ActionRecommendationItem[] = priorityWasteSnaps.map((snap, idx) => ({
    id: `ws-act-${snap.location.id}-${idx}`,
    priority: snap.waste.status === 'Overflow Risk' ? 'Critical' : 'High',
    zone: `${snap.location.name} · ${snap.location.infrastructure.wasteHub}`,
    title: `Clear ${snap.waste.overflowBins} Overflowing Smart Bins in ${snap.location.name}`,
    detail: `Collection SLA at ${snap.waste.collectionPct}% · Compactor delay +${snap.waste.compactorDelayMin} min due to corridor traffic.`,
    actionLabel: 'Dispatch Compactor',
  }));

  return (
    <div className="min-h-screen bg-slate-50 py-8 md:py-10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        <DepartmentShellHeader
          activeDepartment="waste"
          departmentLabel="Department 3 · Waste Management"
          pageTitle="Waste Intelligence & Urban Sanitation"
          subtitle="Monitor Bengaluru waste collection coverage across all wards, overflowing smart bins, sanitation fleet delays, and interconnected storm-drain & traffic impacts."
          onNavigatePage={onNavigatePage}
          simulationControls={
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Quick Waste Surge (or choose any ward in City Simulator)</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWasteSurgeActive(false)}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    !wasteSurgeActive
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  Baseline SLA
                </button>
                <button
                  type="button"
                  onClick={() => setWasteSurgeActive(true)}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    wasteSurgeActive
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50'
                  }`}
                >
                  Bellandur Overflow
                </button>
              </div>
            </div>
          }
        />

        {/* 1. WASTE OVERVIEW DASHBOARD */}
        <section aria-label="Waste Overview Dashboard" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiStatCard
            label="City Waste Collection SLA"
            value={`${data.collectionPct}%`}
            subtext={`Across ${locationSnapshots.length} tracked wards`}
            tone={data.collectionPct < 84 ? 'rose' : 'emerald'}
            badge={data.collectionPct < 84 ? 'SLA Delayed' : 'On Schedule'}
          />
          <KpiStatCard
            label="Uncollected Reports"
            value={data.uncollectedReports}
            subtext="Active civic & smart-bin alerts"
            tone={data.uncollectedReports > 160 ? 'rose' : 'amber'}
            badge="Citizen + IoT"
          />
          <KpiStatCard
            label="Overflowing Smart Bins"
            value={data.overflowingBinsCount}
            subtext={`${overflowWards.length} wards in Overflow Risk`}
            tone={overflowWards.length > 1 ? 'rose' : 'amber'}
            badge="Priority Bins"
          />
          <KpiStatCard
            label="Collection Vehicle Status"
            value={data.vehiclesActiveCount}
            subtext="GPS tracked BBMP compactor fleet"
            tone={data.vehiclesActiveCount.includes('Delayed') ? 'amber' : 'blue'}
            badge="Fleet GPS"
          />
          <KpiStatCard
            label="Sanitation Alert Level"
            value={data.sanitationAlertLevel}
            subtext="Drain-clogging & public hygiene score"
            tone={data.sanitationAlertLevel === 'High Risk' ? 'rose' : 'amber'}
            badge="Ward Watch"
          />
        </section>

        {/* 2. CITY-WIDE INTERACTIVE BENGALURU WASTE MAP */}
        <section aria-label="Interactive Waste Hotspot Map" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">
              City-Wide Bengaluru Sanitation &amp; Overflowing Bin Map ({locationSnapshots.length} Wards)
            </h2>
            <span className="text-xs text-slate-500">
              Click any locality or collection hub to inspect SLA %, overflowing bins &amp; flood drain risk
            </span>
          </div>
          <DepartmentBengaluruMap
            department="waste"
            apiKey={mapsApiKey}
            quotaExceeded={quotaExceeded}
            snapshots={locationSnapshots}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenLocationDashboard={openLocationDashboard}
            legendLabels={{
              low: 'Nominal Collection SLA',
              medium: 'Compactor Delayed',
              high: 'Overflow / Drain Hazard',
            }}
          />
        </section>

        {/* 3. WASTE ANALYTICS CHARTS */}
        <section aria-label="Waste Analytics Charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Highest Volume Wards — Waste Generated vs Collected
                </h2>
                <p className="text-xs text-slate-500">Tonnes per day across priority &amp; selected wards</p>
              </div>
              <Truck className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.areaAccumulation} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="area" stroke="#64748b" fontSize={10.5} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="tons" name="Generated (T/day)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Collected (T/day)" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Sanitation Reporting &amp; Clearance Performance
                </h2>
                <p className="text-xs text-slate-500">Overflow complaints logged vs cleared city-wide</p>
              </div>
              <Trash2 className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.reportingTrend} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="wasteReportGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="reports"
                    name="Uncollected Alerts"
                    stroke="#d97706"
                    strokeWidth={2.2}
                    fill="url(#wasteReportGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="cleared"
                    name="Cleared Reports"
                    stroke="#059669"
                    strokeWidth={2}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 4. WASTE IMPACT PREDICTION & 5. INTERCONNECTED CROSS-SECTOR IMPACT */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Waste Impact Prediction Engine
              </h2>
              <p className="text-xs text-slate-500">
                Forecasted consequences across drainage, flood risk, public health &amp; lake pollution
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  Drainage Blockage Risk
                </span>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {overflowWards.length > 0 ? `${overflowWards.length} Wards High` : 'Moderate Watch'}
                </p>
                <p className="text-slate-600">
                  {overflowWards.length > 0
                    ? `Uncollected waste in ${overflowWards.map((w) => w.location.name).join(', ')} threatening stormwater grates.`
                    : 'Storm inlet gratings monitored around commercial transfer clusters.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-blue-700">
                  <Droplets className="w-4 h-4" aria-hidden="true" />
                  Waterlogging Amplification
                </span>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {rainCriticalCount > 0 && overflowWards.length > 0 ? 'Severe (+2.1x)' : 'Elevated'}
                </p>
                <p className="text-slate-600">
                  Combined rainfall runoff and overflowing street bins accelerates localized pooling.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
                  <Bug className="w-4 h-4" aria-hidden="true" />
                  Hygiene &amp; Vector Pest Risk
                </span>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {overflowWards.length > 1 ? 'High Priority' : 'Controlled'}
                </p>
                <p className="text-slate-600">
                  Delayed organic transfer around wholesale &amp; eatery belts increases sanitation priority.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-teal-700">
                  <Wind className="w-4 h-4" aria-hidden="true" />
                  Lake Leachate &amp; Odor Watch
                </span>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {overflowWards.length > 0 ? 'Active Watch' : 'Low Runoff'}
                </p>
                <p className="text-slate-600">
                  Prevents organic waste leachate runoff into Bellandur, Madiwala &amp; Hebbal lakes.
                </p>
              </div>
            </div>
          </div>

          <CityIncidentSimulatorPanel defaultCategory="waste" compact />

          <CrossSectorImpactSection department="waste" onNavigatePage={onNavigatePage} />
        </section>

        {/* 6. RECOMMENDED ACTIONS */}
        <RecommendedActionsPanel
          title="Priority Sanitation & Waste Collection Actions"
          subtitle="High-priority BBMP solid waste clearance across highest-overflow wards"
          items={actions}
        />
      </div>
    </div>
  );
}
