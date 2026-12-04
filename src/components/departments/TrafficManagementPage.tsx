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
  Car,
  CloudRain,
  Navigation,
  Route,
} from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import { buildTrafficTelemetryFromSnapshots } from '../../data/bengaluruDepartmentsData.ts';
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

interface TrafficManagementPageProps {
  mapsApiKey: string;
  quotaExceeded: boolean;
  onNavigatePage: (page: PageId) => void;
}

export function TrafficManagementPage({
  mapsApiKey,
  quotaExceeded,
  onNavigatePage,
}: TrafficManagementPageProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    trafficBottleneckActive,
    setTrafficBottleneckActive,
  } = useCitySimulation();

  const data = buildTrafficTelemetryFromSnapshots(locationSnapshots, selectedLocationId);

  const topTrafficSnaps = [...locationSnapshots]
    .sort((a, b) => b.traffic.congestionPct - a.traffic.congestionPct)
    .slice(0, 3);

  const actions: ActionRecommendationItem[] = topTrafficSnaps.map((snap, idx) => ({
    id: `t-act-${snap.location.id}-${idx}`,
    priority: snap.traffic.status === 'Heavy' ? 'Critical' : 'High',
    zone: `${snap.location.name} · ${snap.location.infrastructure.trafficCorridor}`,
    title: snap.electricity.outageActive
      ? `Deploy BTP Wardens & UPS to Offline Signals in ${snap.location.name}`
      : `Activate Adaptive Signal Wave & VMS Rerouting on ${snap.location.majorRoads[0]}`,
    detail: `Corridor at ${snap.traffic.congestionPct}% congestion (${snap.traffic.avgSpeedKmh} km/h). Protect BMTC transit & ambulance priority.`,
    actionLabel: snap.electricity.outageActive ? 'Dispatch Wardens' : 'Apply Signal Sync',
  }));

  return (
    <div className="min-h-screen bg-slate-50 py-8 md:py-10">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        <DepartmentShellHeader
          activeDepartment="traffic"
          departmentLabel="Department 4 · Traffic & Transportation"
          pageTitle="Traffic Intelligence & Mobility Monitoring"
          subtitle="Track Bengaluru road congestion, arterial speeds, dark-signal wards, BMTC bus delays, and interconnected impacts on municipal operations."
          onNavigatePage={onNavigatePage}
          simulationControls={
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>Quick Bottleneck Test (or choose any ward in City Simulator)</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTrafficBottleneckActive(false)}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    !trafficBottleneckActive
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  Baseline Flow
                </button>
                <button
                  type="button"
                  onClick={() => setTrafficBottleneckActive(true)}
                  className={`py-1.5 px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    trafficBottleneckActive
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50'
                  }`}
                >
                  Silk Board Jam
                </button>
              </div>
            </div>
          }
        />

        {/* 1. TRAFFIC OVERVIEW DASHBOARD */}
        <section aria-label="Traffic Overview Dashboard" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <KpiStatCard
            label="City Congestion Index"
            value={`${data.congestionPct}%`}
            subtext={`Across ${locationSnapshots.length} tracked wards`}
            tone={data.congestionPct > 70 ? 'rose' : data.congestionPct > 58 ? 'amber' : 'emerald'}
            badge={data.congestionPct > 70 ? 'Severe Jam' : 'Peak Flow'}
          />
          <KpiStatCard
            label="Congested & Dark Wards"
            value={data.incidentsCount}
            subtext="Heavy bottlenecks & signal faults"
            tone={data.incidentsCount > 5 ? 'rose' : 'amber'}
            badge="City Incidents"
          />
          <KpiStatCard
            label="Average Travel Speed"
            value={`${data.avgSpeedKmh} km/h`}
            subtext="Mean speed across all corridors"
            tone={data.avgSpeedKmh < 20 ? 'rose' : 'blue'}
            badge="Telemetry Avg"
          />
          <KpiStatCard
            label="Flood-Affected Corridors"
            value={data.roadClosuresCount}
            subtext="High waterlogging slowdowns"
            tone={data.roadClosuresCount > 1 ? 'amber' : 'blue'}
            badge="Weather Link"
          />
          <KpiStatCard
            label="Public Transit (BMTC)"
            value={data.busDisruptionLabel}
            subtext="ORR & Arterial Shuttle Sync"
            tone={data.busDisruptionLabel.includes('Delay') ? 'amber' : 'emerald'}
            badge="Transit Sync"
          />
        </section>

        {/* 2. CITY-WIDE INTERACTIVE BENGALURU TRAFFIC MAP */}
        <section aria-label="Interactive Traffic Map" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-slate-900">
              City-Wide Bengaluru Live Traffic &amp; Corridor Map ({locationSnapshots.length} Wards)
            </h2>
            <span className="text-xs text-slate-500">
              Click any locality or corridor to inspect speed, signal state &amp; connected spillover delays
            </span>
          </div>
          <DepartmentBengaluruMap
            department="traffic"
            apiKey={mapsApiKey}
            quotaExceeded={quotaExceeded}
            snapshots={locationSnapshots}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenLocationDashboard={openLocationDashboard}
            showLiveTrafficLayer={true}
            legendLabels={{
              low: 'Smooth Traffic',
              medium: 'Moderate Congestion',
              high: 'Heavy Congestion / Dark Signal',
            }}
          />
        </section>

        {/* 3. TRAFFIC ANALYTICS CHARTS */}
        <section aria-label="Traffic Analytics Charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  City Congestion Density &amp; Peak Speed Trend
                </h2>
                <p className="text-xs text-slate-500">Hourly composite congestion (%) and corridor speed (km/h)</p>
              </div>
              <Navigation className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.densityTrend} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trafficCongGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={11} />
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
                    dataKey="congestion"
                    name="Congestion Index (%)"
                    stroke="#e11d48"
                    strokeWidth={2.2}
                    fill="url(#trafficCongGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="speed"
                    name="Avg Speed (km/h)"
                    stroke="#2563eb"
                    strokeWidth={2}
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
                  Highest-Congestion Wards — Bengaluru Comparison
                </h2>
                <p className="text-xs text-slate-500">Dynamically ranked across all tracked wards &amp; custom zones</p>
              </div>
              <Route className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.areaComparison} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="area" stroke="#64748b" fontSize={10.5} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="index" name="Congestion Index %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 4. TRAFFIC PREDICTION & 5. INTERCONNECTED CROSS-SECTOR IMPACT */}
        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Traffic Bottleneck Prediction &amp; Alternate Routes
                </h2>
                <p className="text-xs text-slate-500">
                  Click any corridor to open its full Location-Wise Dashboard
                </p>
              </div>
              <CloudRain className="w-5 h-5 text-blue-600" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.bottlenecks.map((b) => (
                <div
                  key={b.locationId}
                  onClick={() => openLocationDashboard(b.locationId)}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/40 hover:border-blue-300 transition-colors p-4 space-y-1.5 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{b.corridor}</h3>
                    <span className="font-mono text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                      Est. Delay {b.delay}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{b.cause}</p>
                  <p className="text-xs font-medium text-blue-700">
                    Suggested Route: <span className="text-slate-700 font-normal">{b.altRoute}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          <CityIncidentSimulatorPanel defaultCategory="traffic" compact />

          <CrossSectorImpactSection department="traffic" onNavigatePage={onNavigatePage} />
        </section>

        {/* 6. RECOMMENDED ACTIONS */}
        <RecommendedActionsPanel
          title="Traffic Management & Route Intervention Actions"
          subtitle="Recommended BTP signal timing, diversion, and transit priority steps across priority corridors"
          items={actions}
        />
      </div>
    </div>
  );
}
