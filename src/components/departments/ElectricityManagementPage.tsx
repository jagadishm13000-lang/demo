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
  Activity,
  Building,
  Droplets,
  Lightbulb,
  TrafficCone,
  Zap,
} from 'lucide-react';
import { OutageZone, useCitySimulation } from '../../context/CitySimulationContext.tsx';
import { buildElectricityTelemetryFromSnapshots } from '../../data/bengaluruDepartmentsData.ts';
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

interface ElectricityManagementPageProps {
  mapsApiKey: string;
  quotaExceeded: boolean;
  onNavigatePage: (page: PageId) => void;
}

const QUICK_OUTAGE_ZONES: { id: OutageZone; label: string }[] = [
  { id: null, label: 'All Grids Normal' },
  { id: 'Koramangala', label: 'Koramangala' },
  { id: 'Electronic City', label: 'Electronic City' },
  { id: 'Whitefield', label: 'Whitefield' },
  { id: 'Indiranagar', label: 'Indiranagar' },
];

export function ElectricityManagementPage({
  mapsApiKey,
  quotaExceeded,
  onNavigatePage,
}: ElectricityManagementPageProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    powerOutageZone,
    setPowerOutageZone,
    timeHorizon,
  } = useCitySimulation();

  const data = buildElectricityTelemetryFromSnapshots(
    locationSnapshots,
    timeHorizon,
    selectedLocationId
  );

  const priorityPowerSnaps = [...locationSnapshots]
    .sort(
      (a, b) =>
        (b.electricity.outageActive ? 200 : b.electricity.gridLoadPct) -
        (a.electricity.outageActive ? 200 : a.electricity.gridLoadPct)
    )
    .slice(0, 3);

  const actions: ActionRecommendationItem[] = priorityPowerSnaps.map((snap, idx) => ({
    id: `e-act-${snap.location.id}-${idx}`,
    priority: snap.electricity.outageActive ? 'Critical' : 'High',
    zone: `${snap.location.name} · ${snap.location.infrastructure.electricitySubstation}`,
    title: snap.electricity.outageActive
      ? `Restore Ring-Main Bus for ${snap.location.name} Essential Facilities`
      : `Balance ${snap.electricity.gridLoadPct}% Transformer Load in ${snap.location.name}`,
    detail: snap.electricity.outageActive
      ? `${snap.electricity.affectedSignalsCount} traffic intersections & ${snap.electricity.pumpsOnBackup} storm lift pumps on backup in ${snap.location.name}.`
      : `Keep dual-feeder headroom stable for ${snap.location.infrastructure.essentialFacilities[0] || snap.location.name}.`,
    actionLabel: snap.electricity.outageActive ? 'Execute Ring Switch' : 'Balance Feeder Load',
  }));

  return (
    <div className="min-h-screen bg-slate-50 py-8 md:py-10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        <DepartmentShellHeader
          activeDepartment="electricity"
          departmentLabel="Department 2 · Electricity Intelligence"
          pageTitle="Power Intelligence & Infrastructure Monitoring"
          subtitle="Track BESCOM 66kV/220kV grid load across all Bengaluru wards, substation stability, feeder outages, and cascading dependencies across traffic signals, water pumps, and waste systems."
          onNavigatePage={onNavigatePage}
          simulationControls={
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Quick Outage Test (or pick any ward in City Simulator)</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_OUTAGE_ZONES.map((z) => (
                  <button
                    key={z.label}
                    type="button"
                    onClick={() => setPowerOutageZone(z.id)}
                    className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      powerOutageZone === z.id
                        ? z.id === null
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {/* 1. ELECTRICITY OVERVIEW DASHBOARD */}
        <section aria-label="Electricity Overview Dashboard" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiStatCard
            label="Power Supply Status"
            value={`${data.supplyStatusPct}%`}
            subtext={`Across ${locationSnapshots.length} substations`}
            tone={data.activeOutagesCount > 0 ? 'rose' : 'emerald'}
            badge={data.activeOutagesCount > 0 ? 'Outage Alert' : 'Grid Stable'}
          />
          <KpiStatCard
            label="Active Outage Wards"
            value={data.activeOutagesCount}
            subtext={
              data.outageLocalityNames.length > 0
                ? `Offline: ${data.outageLocalityNames.join(', ')}`
                : 'Zero active 66kV outages'
            }
            tone={data.activeOutagesCount > 0 ? 'rose' : 'emerald'}
            badge="Feeder Telemetry"
          />
          <KpiStatCard
            label="Electricity Demand"
            value={`${data.demandMw.toLocaleString()} MW`}
            subtext="Bengaluru Metro Peak Draw"
            tone="blue"
            badge="Live Load"
          />
          <KpiStatCard
            label="Infrastructure Status"
            value={data.substationHealthLabel}
            subtext="220kV & 66kV Substation Fleet"
            tone={data.activeOutagesCount > 0 ? 'amber' : 'emerald'}
            badge="SCADA Sync"
          />
          <KpiStatCard
            label="Stressed / Affected Wards"
            value={data.affectedAreasCount}
            subtext="High-load or outage zones"
            tone={data.affectedAreasCount > 3 ? 'rose' : 'blue'}
            badge="Zone Watch"
          />
        </section>

        {/* 2. CITY-WIDE INTERACTIVE BENGALURU POWER MAP */}
        <section aria-label="Interactive Power Grid Map" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">
              City-Wide Bengaluru Power Distribution &amp; Substation Map ({locationSnapshots.length} Wards)
            </h2>
            <span className="text-xs text-slate-500">
              Click any ward or substation marker to inspect feeder headroom &amp; essential service backups
            </span>
          </div>
          <DepartmentBengaluruMap
            department="electricity"
            apiKey={mapsApiKey}
            quotaExceeded={quotaExceeded}
            snapshots={locationSnapshots}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenLocationDashboard={openLocationDashboard}
            legendLabels={{
              low: 'Optimal Grid Feed',
              medium: 'Elevated Peak Load',
              high: 'Outage / Critical Feeder',
            }}
          />
        </section>

        {/* 3. POWER MONITORING CHARTS */}
        <section aria-label="Power Monitoring Charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Electricity Consumption &amp; Supply Capacity Trend
                </h2>
                <p className="text-xs text-slate-500">MW Demand vs Available Grid Supply across Bengaluru</p>
              </div>
              <Activity className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.consumptionTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="powerDemandGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[2200, 4400]} />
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
                    dataKey="supply"
                    name="Grid Supply (MW)"
                    stroke="#059669"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="demand"
                    name="City Demand (MW)"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    fill="url(#powerDemandGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Highest-Load Wards — Outage &amp; Restore Telemetry
                </h2>
                <p className="text-xs text-slate-500">Feeder events &amp; average restore duration (min)</p>
              </div>
              <Zap className="w-5 h-5 text-amber-500" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.outageHistory} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="zone" stroke="#64748b" fontSize={10.5} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="avgRestoreMin" name="Avg Restore (min)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outages" name="Feeder Events" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 4. OUTAGE IMPACT PREDICTION & 5. INTERCONNECTED CROSS-SECTOR IMPACT */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                City-Wide Outage Impact Prediction Engine
              </h2>
              <p className="text-xs text-slate-500">
                {data.outageLocalityNames.length > 0
                  ? `Active outage cascade telemetry for: ${data.outageLocalityNames.join(', ')}`
                  : 'Predictive essential-service failover metrics across all Bengaluru substations'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-rose-600">
                  <TrafficCone className="w-4 h-4" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase font-mono">Non-Functional Signals</h3>
                </div>
                <p className="font-mono text-xl font-bold text-slate-900">
                  {data.darkSignalsCount} Junctions
                </p>
                <p className="text-xs text-slate-600">
                  Signal intersections requiring battery UPS or BTP warden control across outage wards.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-blue-600">
                  <Droplets className="w-4 h-4" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase font-mono">Water Pumping Stations</h3>
                </div>
                <p className="font-mono text-xl font-bold text-slate-900">
                  {data.pumpingStationsAffected} Stations
                </p>
                <p className="text-xs text-slate-600">
                  Cauvery booster &amp; stormwater lift pumps transitioned onto emergency diesel backup.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-600">
                  <Building className="w-4 h-4" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase font-mono">Essential Services</h3>
                </div>
                <p className="font-mono text-xl font-bold text-slate-900">
                  {data.hospitalsOnBackup} Facilities
                </p>
                <p className="text-xs text-slate-600">
                  Hospitals &amp; fire hubs in affected areas running verified secondary backup feeds.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-violet-600">
                  <Lightbulb className="w-4 h-4" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase font-mono">Street Lighting Grid</h3>
                </div>
                <p className="font-mono text-xl font-bold text-slate-900">
                  {data.activeOutagesCount > 0 ? `${data.activeOutagesCount * 420} Poles Off` : '99.4% Lit'}
                </p>
                <p className="text-xs text-slate-600">
                  Smart LED feeder status across all BBMP ward corridors.
                </p>
              </div>
            </div>
          </div>

          <CityIncidentSimulatorPanel defaultCategory="electricity" compact />

          <CrossSectorImpactSection department="electricity" onNavigatePage={onNavigatePage} />
        </section>

        {/* 6. RECOMMENDED ACTIONS */}
        <RecommendedActionsPanel
          title="Priority Grid Restoration & Essential Services Actions"
          subtitle="High-priority BESCOM & KPTCL dispatch interventions across Bengaluru wards"
          items={actions}
        />
      </div>
    </div>
  );
}
