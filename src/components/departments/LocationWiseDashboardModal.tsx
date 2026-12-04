import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Flame,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import {
  buildWardBoundaryPolygon,
  IncidentSeverity,
  SectorCategory,
} from '../../data/bengaluruCityLocations.ts';
import { PageId } from '../../types/city.ts';

interface LocationWiseDashboardModalProps {
  onNavigatePage: (page: PageId) => void;
}

const PROVENANCE_STYLES: Record<string, string> = {
  simulated: 'bg-violet-50 text-violet-700 border-violet-200',
  reported: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-rose-50 text-rose-700 border-rose-200',
  predicted: 'bg-blue-50 text-blue-700 border-blue-200',
};

const SECTOR_ICONS: Record<SectorCategory, typeof Droplets> = {
  water: Droplets,
  electricity: Zap,
  traffic: Navigation,
  waste: Trash2,
};

export function LocationWiseDashboardModal({
  onNavigatePage,
}: LocationWiseDashboardModalProps) {
  const {
    locationDashboardId,
    closeLocationDashboard,
    snapshotById,
    locations,
    simulateIncident,
    removeIncident,
    dispatchedActionIds,
    toggleActionDispatch,
    openLocationDashboard,
  } = useCitySimulation();

  const [quickSeverity, setQuickSeverity] = useState<IncidentSeverity>('high');
  const [quickDuration, setQuickDuration] = useState<number>(6);

  if (!locationDashboardId) return null;
  const snapshot = snapshotById[locationDashboardId];
  if (!snapshot) return null;

  const { location } = snapshot;
  const connectedNeighbors = location.neighbors
    .map((id) => snapshotById[id])
    .filter(Boolean);

  // Build focused local GIS schematic centered cleanly on the locality & neighbors
  const allFocusNodes = [snapshot, ...connectedNeighbors];
  const minLat = Math.min(...allFocusNodes.map((n) => n.location.lat)) - 0.025;
  const maxLat = Math.max(...allFocusNodes.map((n) => n.location.lat)) + 0.025;
  const minLng = Math.min(...allFocusNodes.map((n) => n.location.lng)) - 0.025;
  const maxLng = Math.max(...allFocusNodes.map((n) => n.location.lng)) + 0.025;

  const projectLocal = (lat: number, lng: number) => {
    const x = ((lng - minLng) / Math.max(0.01, maxLng - minLng)) * 340 + 30;
    const y = (1 - (lat - minLat) / Math.max(0.01, maxLat - minLat)) * 180 + 20;
    return { x, y };
  };

  const centerPt = projectLocal(location.lat, location.lng);
  const boundaryPolyPts = buildWardBoundaryPolygon(location.lat, location.lng, 0.014)
    .map((p) => {
      const xy = projectLocal(p.lat, p.lng);
      return `${xy.x.toFixed(1)},${xy.y.toFixed(1)}`;
    })
    .join(' ');

  const statusTone = (status: string) => {
    if (status === 'Critical' || status === 'Outage' || status === 'Heavy' || status === 'Overflow Risk') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (status === 'Watch' || status === 'Stressed' || status === 'Moderate' || status === 'Delayed' || status === 'Elevated') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  const handleSimulateHere = (cat: SectorCategory) => {
    simulateIncident({
      locationId: location.id,
      category: cat,
      severity: quickSeverity,
      durationHours: quickDuration,
    });
  };

  const navigateDept = (page: SectorCategory) => {
    closeLocationDashboard();
    onNavigatePage(page);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Location-Wise Dashboard for ${location.name}`}
    >
      <div className="w-full max-w-6xl rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Header (Section 1: Location Name, Ward, Zone & Overall Risk) */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                <MapPin className="w-3 h-3" />
                {location.wardNumber} · {location.wardName}
              </span>
              <span className="text-[11px] font-mono text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                BBMP Zone: {location.bbmpZone}
              </span>
              {location.isCustom && (
                <span className="text-[11px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                  Custom Registered Ward
                </span>
              )}
              <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border ${statusTone(snapshot.overallStatus)}`}>
                Composite Risk: {snapshot.overallRiskScore}/100 ({snapshot.overallStatus})
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {location.name} — Integrated Location Intelligence
            </h2>
            <p className="text-xs text-slate-500">
              Major Roads: {location.majorRoads.join(' · ')} | Coordinates: {location.lat.toFixed(4)}°N, {location.lng.toFixed(4)}°E
            </p>
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            <select
              aria-label="Switch Bengaluru Location"
              value={location.id}
              onChange={(e) => openLocationDashboard(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.wardNumber})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={closeLocationDashboard}
              aria-label="Close Location Dashboard"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Focused Map + Quick Local Incident Simulator */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Section 1B: Focused Local Ward Map & Spillover Links */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Focused Ward Boundary &amp; Connected Corridors
                </span>
                <span className="text-[10px] font-mono text-slate-500">Real Coordinates Schematic</span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden h-52">
                <svg viewBox="0 0 400 220" className="w-full h-full">
                  <defs>
                    <pattern id={`localGrid-${location.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
                      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="400" height="220" fill={`url(#localGrid-${location.id})`} />

                  {/* Connected Neighbor Arterial Roads */}
                  {connectedNeighbors.map((nb) => {
                    const nbPt = projectLocal(nb.location.lat, nb.location.lng);
                    const strokeColor =
                      nb.overallStatus === 'Critical'
                        ? '#e11d48'
                        : nb.overallStatus === 'Elevated'
                        ? '#d97706'
                        : '#3b82f6';
                    return (
                      <line
                        key={nb.location.id}
                        x1={centerPt.x}
                        y1={centerPt.y}
                        x2={nbPt.x}
                        y2={nbPt.y}
                        stroke={strokeColor}
                        strokeWidth="2.5"
                        strokeDasharray="5 4"
                        strokeOpacity="0.65"
                      />
                    );
                  })}

                  {/* Ward Boundary Hexagon */}
                  <polygon
                    points={boundaryPolyPts}
                    fill="#2563eb"
                    fillOpacity="0.12"
                    stroke="#2563eb"
                    strokeWidth="2"
                  />

                  {/* Neighbor Clickable Hubs */}
                  {connectedNeighbors.map((nb) => {
                    const nbPt = projectLocal(nb.location.lat, nb.location.lng);
                    const fill =
                      nb.overallStatus === 'Critical'
                        ? '#e11d48'
                        : nb.overallStatus === 'Elevated'
                        ? '#d97706'
                        : '#059669';
                    return (
                      <g
                        key={nb.location.id}
                        onClick={() => openLocationDashboard(nb.location.id)}
                        className="cursor-pointer"
                      >
                        <circle cx={nbPt.x} cy={nbPt.y} r="6.5" fill={fill} stroke="#fff" strokeWidth="2" />
                        <text
                          x={nbPt.x}
                          y={nbPt.y - 10}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="600"
                          fill="#334155"
                        >
                          {nb.location.name}
                        </text>
                      </g>
                    );
                  })}

                  {/* Selected Primary Locality */}
                  <circle cx={centerPt.x} cy={centerPt.y} r="10" fill="#2563eb" stroke="#fff" strokeWidth="2.5" />
                  <text
                    x={centerPt.x}
                    y={centerPt.y + 22}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    {location.name} ({location.wardNumber})
                  </text>
                </svg>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-slate-500 block">
                  Connected Neighboring Areas (Spatial Spillover Links):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {connectedNeighbors.map((nb) => (
                    <button
                      key={nb.location.id}
                      type="button"
                      onClick={() => openLocationDashboard(nb.location.id)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      {nb.location.name} ({nb.overallRiskScore})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sections 2-5: Current Sector Conditions (Water, Electricity, Traffic, Waste) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* 2. Water Condition */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Droplets className="w-4 h-4 text-blue-600" /> Water &amp; Drainage
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${statusTone(snapshot.water.status)}`}>
                    {snapshot.water.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Rainfall / Depth</span>
                    <span className="font-mono font-bold text-slate-900">
                      {snapshot.water.rainfallMm} mm · {snapshot.water.waterloggingDepthM} m
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Drain Load</span>
                    <span className="font-mono font-bold text-blue-700">{snapshot.water.drainLoadPct}%</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">{location.infrastructure.waterAsset}</p>
                <button
                  type="button"
                  onClick={() => navigateDept('water')}
                  className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
                >
                  Open Water Console <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {/* 3. Electricity Status */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Zap className="w-4 h-4 text-amber-500" /> Electricity Supply
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${statusTone(snapshot.electricity.status)}`}>
                    {snapshot.electricity.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Feeder Load</span>
                    <span className="font-mono font-bold text-slate-900">
                      {snapshot.electricity.outageActive ? 'OUTAGE' : `${snapshot.electricity.gridLoadPct}%`}
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Signals / Pumps</span>
                    <span className="font-mono font-bold text-slate-800">
                      {snapshot.electricity.affectedSignalsCount} Dark · {snapshot.electricity.pumpsOnBackup} DG
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">{location.infrastructure.electricitySubstation}</p>
                <button
                  type="button"
                  onClick={() => navigateDept('electricity')}
                  className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
                >
                  Open Electricity Console <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {/* 4. Traffic Congestion Status */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Navigation className="w-4 h-4 text-rose-600" /> Traffic &amp; Transit
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${statusTone(snapshot.traffic.status)}`}>
                    {snapshot.traffic.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Congestion / Speed</span>
                    <span className="font-mono font-bold text-slate-900">
                      {snapshot.traffic.congestionPct}% · {snapshot.traffic.avgSpeedKmh} km/h
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Transit / Signals</span>
                    <span className="font-mono font-bold text-blue-700">+{snapshot.traffic.transitDelayMin}m BMTC</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">{location.infrastructure.trafficCorridor}</p>
                <button
                  type="button"
                  onClick={() => navigateDept('traffic')}
                  className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
                >
                  Open Traffic Console <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              {/* 5. Waste Collection Status */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Trash2 className="w-4 h-4 text-emerald-600" /> Waste &amp; Sanitation
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${statusTone(snapshot.waste.status)}`}>
                    {snapshot.waste.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Collection SLA</span>
                    <span className="font-mono font-bold text-slate-900">{snapshot.waste.collectionPct}%</span>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2 border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Overflowing Bins</span>
                    <span className="font-mono font-bold text-amber-700">{snapshot.waste.overflowBins} Bins</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">{location.infrastructure.wasteHub}</p>
                <button
                  type="button"
                  onClick={() => navigateDept('waste')}
                  className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
                >
                  Open Waste Console <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Local Incident Simulator Bar */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <Flame className="w-4 h-4 text-blue-600" />
                <span>Simulate Incident Directly in {location.name}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-100 text-violet-800 border border-violet-200">
                  SIMULATED
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                Updates {location.name}, connected neighboring corridors ({location.neighbors.slice(0, 3).join(', ')}), and all 4 department dashboards.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Quick incident severity"
                value={quickSeverity}
                onChange={(e) => setQuickSeverity(e.target.value as IncidentSeverity)}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-xs font-medium text-slate-800"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High Severity</option>
                <option value="critical">Critical</option>
              </select>
              <select
                aria-label="Quick incident duration"
                value={quickDuration}
                onChange={(e) => setQuickDuration(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-xs font-medium text-slate-800"
              >
                <option value={2}>2h Window</option>
                <option value={6}>6h Window</option>
                <option value={12}>12h Window</option>
                <option value={24}>24h Window</option>
              </select>
              {(
                [
                  { id: 'water', label: '+ Flood / Rain' },
                  { id: 'electricity', label: '+ Grid Outage' },
                  { id: 'traffic', label: '+ Traffic Jam' },
                  { id: 'waste', label: '+ Waste Surge' },
                ] as { id: SectorCategory; label: string }[]
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleSimulateHere(btn.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer shadow-2xs"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sections 6, 7, 8: Active Incidents + Cross-Sector Impacts + AI Predicted Risks */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 6. Active Incidents */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" /> Active Incidents ({snapshot.activeIncidents.length})
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Explicit Provenance</span>
              </div>

              {snapshot.activeIncidents.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No active simulated or reported incidents in {location.name}.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {snapshot.activeIncidents.map((inc) => (
                    <div
                      key={`${inc.id}-${inc.title}`}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border uppercase font-semibold ${
                            PROVENANCE_STYLES[inc.provenance] || PROVENANCE_STYLES.reported
                          }`}
                        >
                          {inc.provenance}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500 font-mono">{inc.createdAt}</span>
                          {inc.provenance === 'simulated' && (
                            <button
                              type="button"
                              onClick={() => removeIncident(inc.id)}
                              className="text-[10px] text-rose-600 hover:underline font-semibold cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="font-semibold text-slate-900">{inc.title}</p>
                      <p className="text-slate-600 leading-relaxed">{inc.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 7. Cross-Sector Impact Analysis */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" /> Cross-Sector Impact Analysis
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Auto-Calculated</span>
              </div>

              {snapshot.crossSectorImpacts.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  All 4 sectors operating within baseline thresholds in {location.name}.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {snapshot.crossSectorImpacts.map((imp, idx) => {
                    const Icon = SECTOR_ICONS[imp.sector];
                    return (
                      <div
                        key={`${imp.sector}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5 text-xs"
                      >
                        <Icon className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold capitalize text-slate-900">{imp.sector} Impact</span>
                            {imp.isSpillover && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                Neighbor Spillover
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 leading-relaxed">{imp.reason}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 8. AI-Predicted Risks */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-600" /> AI-Predicted Risks
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                  Predicted
                </span>
              </div>

              <div className="space-y-2.5">
                {snapshot.predictedRisks.map((risk) => (
                  <div
                    key={risk.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{risk.headline}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-semibold ${
                          risk.riskLevel === 'High'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : risk.riskLevel === 'Elevated'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {risk.riskLevel}
                      </span>
                    </div>
                    <p className="text-slate-600">{risk.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 9: Recommended Municipal Actions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Recommended Actions for {location.name} ({location.wardNumber})
                </h3>
                <p className="text-xs text-slate-500">
                  Essential Services Watch: {location.infrastructure.essentialFacilities.join(' · ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {snapshot.recommendedActions.map((act) => {
                const dispatched = dispatchedActionIds.includes(act.id);
                return (
                  <div
                    key={act.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="uppercase font-bold text-blue-700">{act.sector}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border font-semibold ${
                            act.priority === 'Critical'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {act.priority}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900">{act.title}</h4>
                      <p className="text-[11px] text-slate-600">{act.detail}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleActionDispatch(act.id)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        dispatched
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {dispatched && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{dispatched ? 'Crew Dispatched' : act.actionLabel}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
