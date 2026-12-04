import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Link2,
  Loader2,
  MapPin,
  MessageSquareWarning,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ComplaintSeverity,
  mockSevaSindhuData,
  SevaSindhuComplaint,
} from '../../data/mockSevaSindhuData.ts';
import {
  ComplaintRootCauseBridge,
  findRootCause,
  GBAInfrastructureNode,
  mockGBAData,
} from '../../data/mockGBAData.ts';

function getSeverityBadgeClasses(severity: ComplaintSeverity): string {
  if (severity === 'High') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (severity === 'Medium') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
}

function getGbaStatusBadgeClasses(status: GBAInfrastructureNode['status']): string {
  if (status === 'Critical') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (status === 'Overloaded') {
    return 'bg-orange-50 text-orange-700 border-orange-200';
  }
  if (status === 'Degraded') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
}

export function GBASevaSindhuBridge() {
  const [selectedComplaintId, setSelectedComplaintId] = useState<string>(
    mockSevaSindhuData[0].id
  );
  const [severityFilter, setSeverityFilter] = useState<'All' | ComplaintSeverity>('All');
  const [rightViewMode, setRightViewMode] = useState<'nodes' | 'map'>('nodes');

  // AI Root Cause Analysis state
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [analyzedBridge, setAnalyzedBridge] = useState<ComplaintRootCauseBridge | null>(
    null
  );
  const [dispatchedIds, setDispatchedIds] = useState<string[]>([]);

  // Refs for SVG bridge connector between selected complaint and linked GBA node
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const complaintCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const gbaNodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [connectorCoords, setConnectorCoords] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    width: number;
    height: number;
  } | null>(null);

  const filteredComplaints = useMemo(() => {
    if (severityFilter === 'All') return mockSevaSindhuData;
    return mockSevaSindhuData.filter((item) => item.severity === severityFilter);
  }, [severityFilter]);

  const activeBridge = useMemo(
    () => findRootCause(selectedComplaintId),
    [selectedComplaintId]
  );

  const linkedGbaZoneId = activeBridge?.gbaNode.zone_id ?? null;

  const recalculateConnector = useCallback(() => {
    const container = splitContainerRef.current;
    const leftCard = complaintCardRefs.current[selectedComplaintId];
    const rightCard = linkedGbaZoneId ? gbaNodeRefs.current[linkedGbaZoneId] : null;

    if (!container || !leftCard || !rightCard || rightViewMode !== 'nodes') {
      setConnectorCoords(null);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const leftRect = leftCard.getBoundingClientRect();
    const rightRect = rightCard.getBoundingClientRect();

    // Only draw horizontal split connector when panels sit side-by-side (desktop)
    if (rightRect.left <= leftRect.right) {
      setConnectorCoords(null);
      return;
    }

    setConnectorCoords({
      x1: leftRect.right - containerRect.left,
      y1: leftRect.top + leftRect.height / 2 - containerRect.top,
      x2: rightRect.left - containerRect.left,
      y2: rightRect.top + rightRect.height / 2 - containerRect.top,
      width: containerRect.width,
      height: containerRect.height,
    });
  }, [selectedComplaintId, linkedGbaZoneId, rightViewMode]);

  useEffect(() => {
    recalculateConnector();
    window.addEventListener('resize', recalculateConnector);
    return () => window.removeEventListener('resize', recalculateConnector);
  }, [recalculateConnector, filteredComplaints]);

  const handleSelectComplaint = (complaint: SevaSindhuComplaint) => {
    setSelectedComplaintId(complaint.id);
    // Clear stale AI result if user switches to a different complaint so "Analyze Root Cause with AI" stays intentional
    if (analyzedBridge && analyzedBridge.complaint.id !== complaint.id) {
      setAnalyzedBridge(null);
    }
  };

  const handleAnalyzeWithAi = () => {
    const bridge = findRootCause(selectedComplaintId);
    if (!bridge) return;
    setAiAnalyzing(true);
    setTimeout(() => {
      setAnalyzedBridge(bridge);
      setAiAnalyzing(false);
    }, 550);
  };

  const handleDispatchNotice = (complaintId: string) => {
    setDispatchedIds((prev) =>
      prev.includes(complaintId) ? prev : [...prev, complaintId]
    );
  };

  const highCount = mockSevaSindhuData.filter((c) => c.severity === 'High').length;
  const stressedNodesCount = mockGBAData.filter(
    (n) => n.status === 'Critical' || n.status === 'Overloaded'
  ).length;

  return (
    <section className="py-10 md:py-14 bg-slate-50 min-h-[calc(100vh-5rem)]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        {/* Header Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Citizen-Infrastructure Bridge · Mock GovTech Integration</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900">
                Seva Sindhu ↔ Greater Bengaluru Authority (GBA)
              </h1>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                Correlates citizen-reported symptoms from{' '}
                <strong className="text-slate-900 font-semibold">Seva Sindhu</strong> directly
                to underlying{' '}
                <strong className="text-slate-900 font-semibold">GBA</strong> urban
                infrastructure capacities across Bengaluru so municipal teams resolve root causes,
                not just surface tickets.
              </p>
            </div>

            {/* Live KPI Strip */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Seva Sindhu Queue</p>
                <p className="font-mono text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
                  {mockSevaSindhuData.length}
                </p>
                <p className="text-[11px] text-rose-600 font-medium">{highCount} High Severity</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">GBA Asset Nodes</p>
                <p className="font-mono text-xl font-bold text-blue-700 mt-0.5 tabular-nums">
                  {mockGBAData.length}
                </p>
                <p className="text-[11px] text-orange-600 font-medium">
                  {stressedNodesCount} Over Capacity
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Mapped Link</p>
                <p className="font-mono text-sm font-bold text-emerald-700 mt-1.5 tabular-nums">
                  {activeBridge ? activeBridge.gbaNode.zone_id : '—'}
                </p>
                <p className="text-[11px] text-slate-500">100% Bridged</p>
              </div>
            </div>
          </div>

          {/* Filter & Action Toolbar */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 mr-1">
                Filter Citizen Severity:
              </span>
              {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverityFilter(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    severityFilter === lvl
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {activeBridge && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700">
                  {activeBridge.complaint.id}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                <span className="font-mono px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-semibold">
                  {activeBridge.gbaNode.zone_id}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Split-Screen Bridge Dashboard */}
        <div
          ref={splitContainerRef}
          className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start"
        >
          {/* SVG Connecting Line Overlay (Desktop) */}
          {connectorCoords && (
            <svg
              aria-hidden="true"
              width={connectorCoords.width}
              height={connectorCoords.height}
              className="hidden lg:block pointer-events-none absolute inset-0 z-20 overflow-visible"
            >
              <defs>
                <linearGradient id="bridgeLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#e11d48" />
                  <stop offset="50%" stopColor="#2563eb" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
                <filter id="bridgeGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {(() => {
                const { x1, y1, x2, y2 } = connectorCoords;
                const midX = (x1 + x2) / 2;
                const pathD = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
                return (
                  <g>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#3b82f6"
                      strokeOpacity="0.22"
                      strokeWidth="8"
                      filter="url(#bridgeGlow)"
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke="url(#bridgeLineGrad)"
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                    <circle cx={x1} cy={y1} r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                    <circle cx={x2} cy={y2} r="5.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
                    <circle r="4" fill="#2563eb">
                      <animateMotion dur="1.8s" repeatCount="indefinite" path={pathD} />
                    </circle>
                  </g>
                );
              })()}
            </svg>
          )}

          {/* LEFT PANEL: Seva Sindhu Citizen Complaints (Symptoms) */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                  <MessageSquareWarning className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Seva Sindhu Feed
                  </h2>
                  <p className="text-xs text-slate-500">
                    Citizen Complaints · Reported Urban Symptoms
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
                {filteredComplaints.length} Tickets
              </span>
            </div>

            <div className="space-y-3">
              {filteredComplaints.map((complaint) => {
                const isSelected = complaint.id === selectedComplaintId;
                return (
                  <button
                    key={complaint.id}
                    ref={(el) => {
                      complaintCardRefs.current[complaint.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectComplaint(complaint)}
                    className={`w-full text-left rounded-xl border p-4 transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-blue-700">
                            {complaint.id}
                          </span>
                          <span className="text-[11px] text-slate-400">·</span>
                          <span className="text-[11px] font-medium text-slate-600">
                            {complaint.category}
                          </span>
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                          {complaint.location}
                        </h3>
                      </div>

                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border shrink-0 ${getSeverityBadgeClasses(
                          complaint.severity
                        )}`}
                      >
                        {complaint.severity} Severity
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                      {complaint.description}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        {complaint.ward}
                      </span>
                      <div className="flex items-center gap-3">
                        <span>{complaint.reportedAt}</span>
                        <span className="font-mono text-slate-700 font-medium">
                          ▲ {complaint.upvotes} reports
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT PANEL: GBA Greater Bengaluru Authority Infrastructure (Root Causes) */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    GBA Infrastructure Nodes
                  </h2>
                  <p className="text-xs text-slate-500">
                    Greater Bengaluru Authority · Underlying Root Causes
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setRightViewMode('nodes')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    rightViewMode === 'nodes'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Node Telemetry
                </button>
                <button
                  type="button"
                  onClick={() => setRightViewMode('map')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    rightViewMode === 'map'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Zone Map
                </button>
              </div>
            </div>

            {rightViewMode === 'nodes' ? (
              <div className="space-y-3">
                {mockGBAData.map((node) => {
                  const isLinked = node.zone_id === linkedGbaZoneId;
                  const utilPct = Math.round((node.current_load / node.max_capacity) * 100);
                  const barWidth = Math.min(100, utilPct);
                  const isOverCapacity = utilPct > 100;

                  return (
                    <div
                      key={node.zone_id}
                      ref={(el) => {
                        gbaNodeRefs.current[node.zone_id] = el;
                      }}
                      className={`rounded-xl border p-4 transition-all duration-300 ${
                        isLinked
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/35 shadow-[0_0_26px_rgba(37,99,235,0.22)]'
                          : 'border-slate-200 bg-white opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-blue-700">
                              {node.zone_id}
                            </span>
                            {isLinked && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-blue-600 text-white animate-pulse">
                                <Link2 className="w-2.5 h-2.5" aria-hidden="true" />
                                Linked Root Cause
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                            {node.name}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            {node.type} · {node.zoneLabel}
                          </p>
                        </div>

                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border shrink-0 ${getGbaStatusBadgeClasses(
                            node.status
                          )}`}
                        >
                          {node.status}
                        </span>
                      </div>

                      {/* Capacity Bar */}
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 font-medium">
                            Load vs Safe Capacity
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              isOverCapacity
                                ? 'text-rose-600'
                                : utilPct >= 85
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                            }`}
                          >
                            {node.current_load} / {node.max_capacity} {node.unit} ({utilPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            style={{ width: `${barWidth}%` }}
                            className={`h-full rounded-full transition-all duration-500 ${
                              isOverCapacity || node.status === 'Critical'
                                ? 'bg-gradient-to-r from-rose-500 to-red-600'
                                : node.status === 'Overloaded' || node.status === 'Degraded'
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Activity className="w-3 h-3 text-blue-600" aria-hidden="true" />
                          {node.telemetryUpdatedAt}
                        </span>
                        {isOverCapacity && (
                          <span className="font-semibold text-rose-600">
                            +{utilPct - 100}% over threshold
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Interactive GBA Zone Spatial Schematic */
              <div className="space-y-3">
                <div className="relative w-full h-[410px] rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <svg
                    viewBox="0 0 600 400"
                    className="w-full h-full"
                    role="img"
                    aria-label="Greater Bengaluru Authority zone infrastructure schematic"
                  >
                    <defs>
                      <pattern
                        id="gbaBridgeGrid"
                        width="32"
                        height="32"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 32 0 L 0 0 0 32"
                          fill="none"
                          stroke="rgba(37,99,235,0.08)"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>
                    <rect width="600" height="400" fill="url(#gbaBridgeGrid)" />
                    <ellipse
                      cx="300"
                      cy="200"
                      rx="215"
                      ry="140"
                      fill="none"
                      stroke="rgba(37,99,235,0.22)"
                      strokeWidth="2"
                      strokeDasharray="6 6"
                    />
                    <path
                      d="M 90 200 L 535 200 M 280 40 L 315 365"
                      stroke="rgba(100,116,139,0.2)"
                      strokeWidth="1.5"
                    />
                    {mockGBAData.map((node) => {
                      const minLat = 12.905;
                      const maxLat = 12.995;
                      const minLng = 77.555;
                      const maxLng = 77.77;
                      const x = ((node.lng - minLng) / (maxLng - minLng)) * 500 + 50;
                      const y = 350 - ((node.lat - minLat) / (maxLat - minLat)) * 290;
                      const isLinked = node.zone_id === linkedGbaZoneId;
                      const fill =
                        node.status === 'Critical'
                          ? '#e11d48'
                          : node.status === 'Overloaded' || node.status === 'Degraded'
                          ? '#d97706'
                          : '#059669';

                      return (
                        <g key={node.zone_id}>
                          {isLinked && (
                            <circle
                              cx={x}
                              cy={y}
                              r="22"
                              fill="#2563eb"
                              fillOpacity="0.18"
                              stroke="#2563eb"
                              strokeWidth="2"
                            >
                              <animate
                                attributeName="r"
                                values="16;26;16"
                                dur="1.8s"
                                repeatCount="indefinite"
                              />
                            </circle>
                          )}
                          <circle
                            cx={x}
                            cy={y}
                            r={isLinked ? 10 : 7}
                            fill={isLinked ? '#2563eb' : fill}
                            stroke="#ffffff"
                            strokeWidth="2.5"
                          />
                          <text
                            x={x + 13}
                            y={y + 4}
                            fontSize="10.5"
                            fontWeight={isLinked ? '700' : '500'}
                            fill={isLinked ? '#1d4ed8' : '#334155'}
                          >
                            {node.zone_id}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 border border-slate-200 text-xs text-slate-700 shadow-xs">
                    GBA Geo-Grid · Linked node pulsing in blue
                  </div>
                </div>

                {activeBridge && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-blue-700">
                        {activeBridge.gbaNode.zone_id} · {activeBridge.gbaNode.status}
                      </p>
                      <p className="font-semibold text-sm text-slate-900">
                        {activeBridge.gbaNode.name}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-rose-600 tabular-nums">
                      {activeBridge.gbaNode.current_load} / {activeBridge.gbaNode.max_capacity}{' '}
                      {activeBridge.gbaNode.unit} ({activeBridge.utilizationPct}%)
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* AI "Aha!" Moment Action Bar + Output Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                <Cpu className="w-4 h-4" aria-hidden="true" />
                <span>Automated Cross-System Diagnosis</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Bridge Citizen Symptom to GBA Infrastructure Root Cause
              </h2>
              {activeBridge && (
                <p className="text-xs sm:text-sm text-slate-600">
                  Selected pair:{' '}
                  <strong className="text-slate-900">{activeBridge.complaint.location}</strong>{' '}
                  linked with{' '}
                  <strong className="text-blue-700">{activeBridge.gbaNode.name}</strong>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleAnalyzeWithAi}
              disabled={!activeBridge || aiAnalyzing}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {aiAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Correlating Systems...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Analyze Root Cause with AI</span>
                </>
              )}
            </button>
          </div>

          {analyzedBridge ? (
            <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-slate-900 via-[#0f1f40] to-slate-900 text-slate-100 p-6 md:p-7 space-y-5 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-300">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                      UrbanSync AI Root-Cause Synthesis · {analyzedBridge.bridgeTag}
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Cross-Department Diagnostic Report
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                    {analyzedBridge.aiAnalysis.confidencePct}% Correlation Confidence
                  </span>
                  <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-white/10 text-slate-200">
                    SLA: {analyzedBridge.aiAnalysis.slaWindow}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Symptom */}
                <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-300 uppercase tracking-wide">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Symptom Detected (Seva Sindhu)</span>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    {analyzedBridge.aiAnalysis.symptom}
                  </p>
                </div>

                {/* 2. Root Cause */}
                <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 uppercase tracking-wide">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Root Cause (GBA Node)</span>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    {analyzedBridge.aiAnalysis.rootCause}
                  </p>
                </div>

                {/* 3. Recommendation */}
                <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/30 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 uppercase tracking-wide">
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Recommended Municipal Action</span>
                  </div>
                  <p className="text-sm text-white leading-relaxed font-medium">
                    {analyzedBridge.aiAnalysis.recommendation}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/10">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Contributing Telemetry Signals
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {analyzedBridge.aiAnalysis.contributingFactors.map((factor) => (
                      <li
                        key={factor}
                        className="text-xs px-2.5 py-1 rounded-md bg-white/10 text-slate-200"
                      >
                        • {factor}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="shrink-0">
                  {dispatchedIds.includes(analyzedBridge.complaint.id) ? (
                    <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      GBA Notice &amp; Work Order Logged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDispatchNotice(analyzedBridge.complaint.id)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Dispatch to {analyzedBridge.aiAnalysis.leadAgency}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs sm:text-sm text-slate-600">
              Select any Seva Sindhu complaint on the left to highlight its linked GBA
              infrastructure root cause on the right, then click{' '}
              <strong className="text-slate-900">Analyze Root Cause with AI</strong> to generate
              the municipal action plan.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default GBASevaSindhuBridge;
