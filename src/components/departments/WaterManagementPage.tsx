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
  CloudRain,
  Droplets,
  Gauge,
  Waves,
} from 'lucide-react';
import { RainfallLevel, useCitySimulation } from '../../context/CitySimulationContext.tsx';
import {
  buildWaterTelemetryFromSnapshots,
  WATER_RESERVOIRS,
} from '../../data/bengaluruDepartmentsData.ts';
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

interface WaterManagementPageProps {
  mapsApiKey: string;
  quotaExceeded: boolean;
  onNavigatePage: (page: PageId) => void;
}

export function WaterManagementPage({
  mapsApiKey,
  quotaExceeded,
  onNavigatePage,
}: WaterManagementPageProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    rainfallLevel,
    setRainfallLevel,
    timeHorizon,
  } = useCitySimulation();

  const data = buildWaterTelemetryFromSnapshots(locationSnapshots, timeHorizon, selectedLocationId);
  const criticalWaterSnaps = [...locationSnapshots]
    .filter((s) => s.water.status === 'Critical' || s.water.status === 'Watch')
    .sort((a, b) => b.water.drainLoadPct - a.water.drainLoadPct);

  const wasteBlockedWater = locationSnapshots.filter((s) => s.waste.status === 'Overflow Risk');

  const actions: ActionRecommendationItem[] = (
    criticalWaterSnaps.slice(0, 3).length > 0
      ? criticalWaterSnaps.slice(0, 3)
      : locationSnapshots.slice(0, 3)
  ).map((snap, idx) => ({
    id: `w-act-${snap.location.id}-${idx}`,
    priority: snap.water.status === 'Critical' ? 'Critical' : 'High',
    zone: `${snap.location.name} (${snap.location.wardNumber})`,
    title:
      snap.water.status === 'Critical'
        ? `Deploy Mobile Dewatering Pumps at ${snap.location.infrastructure.waterAsset}`
        : `Pre-Desilt Storm Inlets along ${snap.location.majorRoads[0]}`,
    detail: `Drain utilization at ${snap.water.drainLoadPct}% · Est. surface pooling ${snap.water.waterloggingDepthM} m. ${snap.water.pumpingStatus}.`,
    actionLabel: snap.water.status === 'Critical' ? 'Dispatch Pump Crew' : 'Assign Drain Team',
  }));

  return (
    <div className="min-h-screen bg-slate-50 py-8 md:py-10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        <DepartmentShellHeader
          activeDepartment="water"
          departmentLabel="Department 1 · Water Intelligence"
          pageTitle="Water Intelligence & Flood Monitoring"
          subtitle="Monitor Bengaluru rainfall intensity, Raja Kaluve stormwater capacity across all wards, reservoir health, and interconnected cross-sector cascades."
          onNavigatePage={onNavigatePage}
          simulationControls={
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                  <CloudRain className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Quick Squall Simulation (or use City-Wide Simulator)</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'normal', label: 'Baseline' },
                    { id: 'heavy', label: 'Heavy Rain (54mm)' },
                    { id: 'cloudburst', label: 'Cloudburst (86mm)' },
                  ] as { id: RainfallLevel; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRainfallLevel(opt.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      rainfallLevel === opt.id
                        ? opt.id === 'normal'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {/* 1. WATER OVERVIEW DASHBOARD */}
        <section aria-label="Water Overview Dashboard" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiStatCard
              label="Peak Rainfall Level"
              value={`${data.currentRainfallMm} mm/hr`}
              subtext={`Across ${locationSnapshots.length} tracked wards`}
              tone={data.currentRainfallMm >= 40 ? 'rose' : 'blue'}
              badge={data.currentRainfallMm >= 40 ? 'Squall Active' : 'Watch'}
            />
            <KpiStatCard
              label="Critical Flood Wards"
              value={data.waterloggedCount}
              subtext="Wards exceeding 82% drain threshold"
              tone={data.waterloggedCount > 2 ? 'rose' : 'amber'}
              badge="City-Wide"
            />
            <KpiStatCard
              label="Flood Risk Level"
              value={data.floodRiskLabel}
              subtext="Composite basin & inlet score"
              tone={
                data.floodRiskLabel === 'Critical'
                  ? 'rose'
                  : data.floodRiskLabel === 'Elevated'
                  ? 'amber'
                  : 'emerald'
              }
              badge="Predictive"
            />
            <KpiStatCard
              label="Mean Drainage Load"
              value={`${data.avgDrainCapacity}%`}
              subtext={
                wasteBlockedWater.length > 0
                  ? `${wasteBlockedWater.length} wards have waste grate hazards`
                  : 'Stormwater trunk utilization'
              }
              tone={data.avgDrainCapacity > 72 ? 'rose' : 'amber'}
              badge="Raja Kaluve"
            />
            <KpiStatCard
              label="Reservoir Composite"
              value={`${data.reservoirCompositePct}%`}
              subtext="Cauvery + T.G. Halli + Hesaraghatta"
              tone="emerald"
              badge="Healthy"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
            {WATER_RESERVOIRS.map((res) => (
              <div key={res.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{res.name}</span>
                  <span className="font-mono text-blue-700 font-semibold">
                    {res.levelPct}% · {res.capacityTmc}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500"
                    style={{ width: `${res.levelPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. CITY-WIDE INTERACTIVE BENGALURU FLOOD MAP */}
        <section aria-label="Interactive Waterlogging and Drainage Map" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">
              City-Wide Bengaluru Flood-Risk &amp; Ward Drainage Map ({locationSnapshots.length} Localities)
            </h2>
            <span className="text-xs text-slate-500">
              Click any ward or polygon to inspect runoff load &amp; launch its full Location Dashboard
            </span>
          </div>
          <DepartmentBengaluruMap
            department="water"
            apiKey={mapsApiKey}
            quotaExceeded={quotaExceeded}
            snapshots={locationSnapshots}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenLocationDashboard={openLocationDashboard}
            legendLabels={{
              low: 'Normal Drain Flow',
              medium: 'Elevated Watch',
              high: 'Critical Waterlogging Risk',
            }}
          />
        </section>

        {/* 3. RAINFALL MONITORING CHARTS */}
        <section aria-label="Rainfall Monitoring Charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Peak City Rainfall Trend vs Historical Baseline
                </h2>
                <p className="text-xs text-slate-500">Hourly peak precipitation (mm/hr) vs 5-yr Bengaluru average</p>
              </div>
              <Droplets className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.rainfallTrend} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rainCurrentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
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
                    dataKey="rainfall"
                    name="Peak Rainfall (mm/hr)"
                    stroke="#2563eb"
                    strokeWidth={2.2}
                    fill="url(#rainCurrentGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="historical"
                    name="5-Yr Historical Avg"
                    stroke="#0ea5e9"
                    strokeDasharray="4 4"
                    strokeWidth={1.8}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Highest Stress Wards — Rainfall &amp; Storm Drain Load
                </h2>
                <p className="text-xs text-slate-500">Top active &amp; selected localities across Bengaluru</p>
              </div>
              <Gauge className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.areaRainfall} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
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
                  <Bar dataKey="drainLoad" name="Drain Capacity %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="intensity" name="Rainfall (mm/hr)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 4. FLOOD PREDICTION + 5. INTERCONNECTED CROSS-SECTOR IMPACT */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Flood &amp; Waterlogging Prediction Engine
                </h2>
                <p className="text-xs text-slate-500">
                  Evaluates rainfall, waste inlet blockage &amp; pump power status across all Bengaluru wards
                </p>
              </div>
              <Waves className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.floodPredictionZones.map((item) => (
                <div
                  key={item.locationId}
                  onClick={() => openLocationDashboard(item.locationId)}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-300 transition-colors p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{item.zone}</span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                          item.risk === 'Critical'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : item.risk === 'Elevated'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {item.risk}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        Predicted Impact
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{item.factors}</p>
                    <p className="text-[11px] text-slate-500 font-mono">Impact Corridor: {item.impactArea}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[11px] text-slate-500 block">Predicted Depth</span>
                    <span className="font-mono text-xl font-bold text-blue-700">{item.depth}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <CityIncidentSimulatorPanel defaultCategory="water" compact />

          <CrossSectorImpactSection department="water" onNavigatePage={onNavigatePage} />
        </section>

        {/* 6. RECOMMENDED ACTIONS */}
        <RecommendedActionsPanel
          title="Priority Drainage & Flood Response Actions"
          subtitle="Operator-triggered municipal actions prioritized across highest-stress wards"
          items={actions}
        />
      </div>
    </div>
  );
}
