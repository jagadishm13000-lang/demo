import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Pause,
  Play,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CityAlert,
  InfrastructureNode,
  SectorKey,
  TelemetryPoint,
} from '../types/city.ts';
import {
  BengaluruMap,
  MapFocusPoint,
  PlaceSuggestionItem,
  SearchedPlaceResult,
  TrackedLocation,
} from './BengaluruMap.tsx';
import { useCitySimulation } from '../context/CitySimulationContext.tsx';
import { LocationUrbanSnapshot } from '../data/bengaluruCityLocations.ts';

type SearchScope = 'all' | 'nodes' | 'places';
type StatusFilter = 'all' | 'critical' | 'moderate' | 'nominal';
type SortMode = 'load' | 'name' | 'nearest';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface CityDashboardSectionProps {
  mapsApiKey: string;
  quotaExceeded: boolean;
  nodes: InfrastructureNode[];
  alerts: CityAlert[];
  telemetry: TelemetryPoint[];
  selectedSector: SectorKey;
  onSectorChange: (sector: SectorKey) => void;
  onJumpToAlerts: () => void;
}

const SECTOR_TABS: { key: SectorKey; label: string }[] = [
  { key: 'all', label: 'All Systems' },
  { key: 'traffic', label: 'Traffic' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'water', label: 'Water' },
  { key: 'infrastructure', label: 'Infrastructure' },
];

export function CityDashboardSection({
  mapsApiKey,
  quotaExceeded,
  nodes,
  alerts,
  telemetry,
  selectedSector,
  onSectorChange,
  onJumpToAlerts,
}: CityDashboardSectionProps) {
  const { locationSnapshots, openLocationDashboard } = useCitySimulation();
  const [pulseEnabled, setPulseEnabled] = useState(true);
  const [tick, setTick] = useState(0);

  // Search bar & options state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('load');
  const [showSearchOptions, setShowSearchOptions] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showAllWards, setShowAllWards] = useState(true);
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);

  // Google Places autocomplete bridge state
  const [placeSuggestions, setPlaceSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [searchedPlace, setSearchedPlace] = useState<SearchedPlaceResult | null>(null);
  const [focusPoint, setFocusPoint] = useState<MapFocusPoint | null>(null);

  // Explicit user-consent geolocation tracking state
  const [trackingActive, setTrackingActive] = useState(false);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<TrackedLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!pulseEnabled) return;
    const timer = setInterval(() => {
      setTick((t) => (t + 1) % 100);
    }, 2600);
    return () => clearInterval(timer);
  }, [pulseEnabled]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTrackingActive(false);
    setTrackingLoading(false);
    setSortMode((prev) => (prev === 'nearest' ? 'load' : prev));
  }, []);

  const handleToggleTracking = useCallback(() => {
    if (trackingActive) {
      stopTracking();
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      return;
    }

    setLocationError(null);
    setTrackingLoading(true);
    setTrackingActive(true);

    let firstFix = true;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLoc: TrackedLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          updatedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        };
        setUserLocation(nextLoc);
        setTrackingLoading(false);
        if (firstFix) {
          firstFix = false;
          setFocusPoint({
            lat: nextLoc.lat,
            lng: nextLoc.lng,
            zoom: 13.5,
            ts: Date.now(),
          });
        }
      },
      (err) => {
        setTrackingLoading(false);
        setTrackingActive(false);
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'Location permission denied. Enable browser location access to track your position on the map.'
          );
        } else {
          setLocationError('Unable to acquire GPS coordinates right now.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 12000,
      }
    );
  }, [trackingActive, stopTracking]);

  const animatedNodes = useMemo(() => {
    if (!pulseEnabled || tick === 0) return nodes;
    return nodes.map((n, idx) => {
      const wave = Math.round(Math.sin((tick + idx) * 1.1) * 3);
      return {
        ...n,
        loadPercent: Math.min(98, Math.max(25, n.loadPercent + wave)),
      };
    });
  }, [nodes, pulseEnabled, tick]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = animatedNodes.filter((n) => {
      const sectorOk = selectedSector === 'all' || n.sector === selectedSector;
      const statusOk = statusFilter === 'all' || n.status === statusFilter;
      const queryOk =
        searchScope === 'places' ||
        !q ||
        n.name.toLowerCase().includes(q) ||
        n.zone.toLowerCase().includes(q) ||
        n.code.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q);
      return sectorOk && statusOk && queryOk;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'nearest' && userLocation) {
        return (
          haversineKm(userLocation.lat, userLocation.lng, a.lat, a.lng) -
          haversineKm(userLocation.lat, userLocation.lng, b.lat, b.lng)
        );
      }
      if (sortMode === 'name') {
        return a.name.localeCompare(b.name);
      }
      return b.loadPercent - a.loadPercent;
    });
  }, [
    animatedNodes,
    selectedSector,
    statusFilter,
    searchScope,
    searchQuery,
    sortMode,
    userLocation,
  ]);

  const nodeSuggestions = useMemo(() => {
    if (searchScope === 'places') return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return animatedNodes
      .filter(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.zone.toLowerCase().includes(q) ||
          n.code.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [animatedNodes, searchQuery, searchScope]);

  const filteredWards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locationSnapshots.filter((w) => {
      const statusOk =
        statusFilter === 'all' ||
        (statusFilter === 'critical' && w.overallStatus === 'Critical') ||
        (statusFilter === 'moderate' && w.overallStatus === 'Elevated') ||
        (statusFilter === 'nominal' && w.overallStatus === 'Nominal');
      const queryOk =
        searchScope === 'places' ||
        !q ||
        w.location.name.toLowerCase().includes(q) ||
        w.location.wardNumber.toLowerCase().includes(q) ||
        w.location.bbmpZone.toLowerCase().includes(q) ||
        w.location.majorRoads.some((r) => r.toLowerCase().includes(q));
      return statusOk && queryOk;
    });
  }, [locationSnapshots, searchQuery, statusFilter, searchScope]);

  const wardSuggestions = useMemo(() => {
    if (searchScope === 'places') return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return filteredWards.slice(0, 6);
  }, [filteredWards, searchQuery, searchScope]);

  const nearestWardInfo = useMemo(() => {
    const refPoint = userLocation ?? searchedPlace;
    if (!refPoint || !locationSnapshots.length) return null;
    let best = locationSnapshots[0];
    let bestDist = haversineKm(
      refPoint.lat,
      refPoint.lng,
      best.location.lat,
      best.location.lng
    );
    for (const w of locationSnapshots) {
      const d = haversineKm(
        refPoint.lat,
        refPoint.lng,
        w.location.lat,
        w.location.lng
      );
      if (d < bestDist) {
        best = w;
        bestDist = d;
      }
    }
    return { ward: best, distanceKm: bestDist };
  }, [userLocation, searchedPlace, locationSnapshots]);

  const nearestNodeInfo = useMemo(() => {
    const refPoint = userLocation ?? searchedPlace;
    if (!refPoint || !animatedNodes.length) return null;
    let best = animatedNodes[0];
    let bestDist = haversineKm(refPoint.lat, refPoint.lng, best.lat, best.lng);
    for (const n of animatedNodes) {
      const d = haversineKm(refPoint.lat, refPoint.lng, n.lat, n.lng);
      if (d < bestDist) {
        best = n;
        bestDist = d;
      }
    }
    return { node: best, distanceKm: bestDist };
  }, [userLocation, searchedPlace, animatedNodes]);

  const [selectedNodeCode, setSelectedNodeCode] = useState<string | null>(null);

  const selectedNode = useMemo(() => {
    const found = filteredNodes.find((n) => n.code === selectedNodeCode);
    return found ?? filteredNodes[0] ?? null;
  }, [filteredNodes, selectedNodeCode]);

  const selectedWard = useMemo(() => {
    if (!selectedWardId) return null;
    return (
      filteredWards.find((w) => w.location.id === selectedWardId) ??
      locationSnapshots.find((w) => w.location.id === selectedWardId) ??
      null
    );
  }, [filteredWards, locationSnapshots, selectedWardId]);

  const selectAndFocusNode = useCallback((node: InfrastructureNode) => {
    setSelectedNodeCode(node.code);
    setFocusPoint({
      lat: node.lat,
      lng: node.lng,
      zoom: 13.5,
      ts: Date.now(),
    });
  }, []);

  const selectAndFocusWard = useCallback((ward: LocationUrbanSnapshot) => {
    setSelectedWardId(ward.location.id);
    setShowAllWards(true);
    setFocusPoint({
      lat: ward.location.lat,
      lng: ward.location.lng,
      zoom: 13.5,
      ts: Date.now(),
    });
  }, []);

  const handlePlaceResolved = useCallback((place: SearchedPlaceResult) => {
    setSearchedPlace(place);
    setSearchFocused(false);
    setFocusPoint({
      lat: place.lat,
      lng: place.lng,
      zoom: 14,
      ts: Date.now(),
    });
  }, []);

  const trafficSeries = useMemo(
    () => telemetry.filter((t) => t.sector === 'traffic'),
    [telemetry]
  );
  const energySeries = useMemo(
    () => telemetry.filter((t) => t.sector === 'electricity'),
    [telemetry]
  );
  const waterSeries = useMemo(
    () => telemetry.filter((t) => t.sector === 'water'),
    [telemetry]
  );
  const infraSeries = useMemo(
    () => telemetry.filter((t) => t.sector === 'infrastructure'),
    [telemetry]
  );

  const criticalAlerts = alerts.filter(
    (a) => a.priority === 'critical' && a.status !== 'resolved'
  );
  const moderateAlerts = alerts.filter(
    (a) => a.priority === 'moderate' && a.status !== 'resolved'
  );
  const resolvedAlerts = alerts.filter((a) => a.status === 'resolved');

  const avgBySector = (sec: InfrastructureNode['sector']) => {
    const list = animatedNodes.filter((n) => n.sector === sec);
    if (!list.length) return 0;
    return Math.round(
      list.reduce((sum, item) => sum + item.loadPercent, 0) / list.length
    );
  };

  const healthBreakdown = [
    {
      label: 'Traffic Corridor Efficiency',
      score: Math.max(20, 100 - avgBySector('traffic') + 42),
    },
    {
      label: 'Electricity Grid Stability',
      score: Math.max(30, 100 - Math.max(0, avgBySector('electricity') - 65)),
    },
    { label: 'Water Trunk Continuity', score: 78 },
    { label: 'Civic Infrastructure Readiness', score: 84 },
  ];

  const overallHealth = Math.round(
    healthBreakdown.reduce((s, item) => s + item.score, 0) /
      healthBreakdown.length
  );

  return (
    <section
      id="dashboard"
      className="relative py-20 md:py-28 bg-slate-50 border-t border-slate-200 overflow-hidden"
    >
      <div
        className="absolute top-20 right-0 w-[520px] h-[520px] rounded-full bg-blue-500/8 blur-[150px] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-10">
        {/* Header & Interactive Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              City Intelligence Dashboard · Interactive Demonstration
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              Bengaluru Unified Command View
            </h2>
            <p className="text-sm md:text-base text-slate-600">
              Interactive operational workspace populated with sample Bengaluru infrastructure telemetry. Click map pins, switch layers, or toggle live demonstration simulation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <button
              type="button"
              onClick={() => setPulseEnabled((p) => !p)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {pulseEnabled ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{pulseEnabled ? 'Pause Demo Stream' : 'Play Demo Stream'}</span>
            </button>

            <div
              role="tablist"
              aria-label="Filter Bengaluru infrastructure layers"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-slate-200 shadow-xs"
            >
              {SECTOR_TABS.map((tab) => {
                const active = selectedSector === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSectorChange(tab.key)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* B. City Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            {
              label: 'Traffic Load (Demo)',
              value: `${avgBySector('traffic')}%`,
              detail: 'Elevated peak on ORR',
              tone: 'text-amber-600',
              border: 'border-amber-200',
            },
            {
              label: 'Grid Utilization (Demo)',
              value: `${avgBySector('electricity')}%`,
              detail: '3,920 MW peak draw',
              tone: 'text-blue-600',
              border: 'border-blue-200',
            },
            {
              label: 'Water Supply (Demo)',
              value: '1,245 MLD',
              detail: '1 pressure drop alert',
              tone: 'text-emerald-600',
              border: 'border-emerald-200',
            },
            {
              label: 'Active Incidents',
              value: `${alerts.filter((a) => a.status !== 'resolved').length}`,
              detail: `${criticalAlerts.length} Critical · ${moderateAlerts.length} Moderate`,
              tone: 'text-rose-600',
              border: 'border-rose-200',
            },
            {
              label: 'City Health Index',
              value: `${overallHealth}/100`,
              detail: 'Composite sample score',
              tone: 'text-slate-900',
              border: 'border-slate-200',
            },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.18 }}
              className={`rounded-xl border ${stat.border} bg-white p-4 md:p-5 space-y-1.5 shadow-xs`}
            >
              <p className="text-xs text-slate-600 font-medium">{stat.label}</p>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${stat.tone}`}
              >
                {stat.value}
              </p>
              <p className="text-xs text-slate-500">{stat.detail}</p>
            </motion.div>
          ))}
        </div>

        {/* Search Bar Options & Track My Location Bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Input + Autocomplete Suggestions */}
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchFocused(false);
                }}
                placeholder={
                  searchScope === 'places'
                    ? 'Search Bengaluru places, roads, or landmarks (Google Places)...'
                    : 'Search Bengaluru nodes, corridors, or places...'
                }
                aria-label="Search Bengaluru infrastructure nodes or places"
                className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPlaceSuggestions([]);
                    setSearchedPlace(null);
                  }}
                  aria-label="Clear search query"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Autocomplete Dropdown */}
              {searchFocused &&
                searchQuery.trim().length >= 1 &&
                (wardSuggestions.length > 0 ||
                  nodeSuggestions.length > 0 ||
                  placeSuggestions.length > 0 ||
                  placesLoading) && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden divide-y divide-slate-200 max-h-80 overflow-y-auto">
                    {wardSuggestions.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                          Bengaluru Wards ({locationSnapshots.length} Localities)
                        </p>
                        {wardSuggestions.map((ward) => (
                          <button
                            key={ward.location.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectAndFocusWard(ward);
                              setSearchQuery(ward.location.name);
                              setSearchFocused(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-3 text-xs cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                {ward.location.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {ward.location.wardNumber} · {ward.location.bbmpZone} Zone
                              </p>
                            </div>
                            <span
                              className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                                ward.overallStatus === 'Critical'
                                  ? 'text-rose-600'
                                  : ward.overallStatus === 'Elevated'
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {ward.overallRiskScore}/100
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {nodeSuggestions.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-700">
                          Infrastructure Nodes
                        </p>
                        {nodeSuggestions.map((node) => (
                          <button
                            key={node.code}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectAndFocusNode(node);
                              setSearchQuery(node.name);
                              setSearchFocused(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-3 text-xs cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                {node.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {node.zone} · {node.sector}
                              </p>
                            </div>
                            <span className="font-mono text-blue-700 font-semibold shrink-0 tabular-nums">
                              {node.loadPercent}%
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {(placeSuggestions.length > 0 || placesLoading) && (
                      <div className="p-1.5">
                        <div className="px-2.5 py-1 flex items-center justify-between">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-700">
                            Bengaluru Places (Google Maps)
                          </span>
                          {placesLoading && (
                            <Loader2 className="w-3 h-3 text-violet-600 animate-spin" />
                          )}
                        </div>
                        {placeSuggestions.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setSearchQuery(item.primaryText);
                              void item.onSelect();
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center gap-2.5 text-xs cursor-pointer"
                          >
                            <MapPin
                              className="w-3.5 h-3.5 text-violet-600 shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 truncate">
                                {item.primaryText}
                              </p>
                              {item.secondaryText && (
                                <p className="text-[11px] text-slate-500 truncate">
                                  {item.secondaryText}
                                </p>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* All Wards Toggle + Search Options Toggle + Track My Location Action */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowAllWards((v) => !v)}
                aria-pressed={showAllWards}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showAllWards
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All {locationSnapshots.length} Bengaluru Wards</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSearchOptions((s) => !s)}
                aria-expanded={showSearchOptions}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showSearchOptions ||
                  searchScope !== 'all' ||
                  statusFilter !== 'all' ||
                  sortMode !== 'load'
                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Search Options</span>
              </button>

              <button
                type="button"
                onClick={handleToggleTracking}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  trackingActive
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                    : 'border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700'
                }`}
              >
                {trackingLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : trackingActive ? (
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {trackingLoading
                    ? 'Locating...'
                    : trackingActive
                    ? 'Stop Tracking'
                    : 'Track My Location'}
                </span>
              </button>
            </div>
          </div>

          {/* Collapsible Search Bar Options Row */}
          {showSearchOptions && (
            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1.5">
                <span className="text-slate-600 font-medium block">Search Scope</span>
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                  {(
                    [
                      { key: 'all', label: 'Nodes + Places' },
                      { key: 'nodes', label: 'Nodes Only' },
                      { key: 'places', label: 'Google Places' },
                    ] as { key: SearchScope; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSearchScope(opt.key)}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        searchScope === opt.key
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-slate-600 font-medium block">Health Status Filter</span>
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'critical', label: 'Critical' },
                      { key: 'moderate', label: 'Moderate' },
                      { key: 'nominal', label: 'Nominal' },
                    ] as { key: StatusFilter; label: string }[]
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setStatusFilter(st.key)}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        statusFilter === st.key
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-slate-600 font-medium block">Sort Nodes By</span>
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                  {(
                    [
                      { key: 'load', label: 'Highest Load' },
                      { key: 'name', label: 'Name A–Z' },
                      { key: 'nearest', label: 'Nearest to Me', disabled: !userLocation },
                    ] as { key: SortMode; label: string; disabled?: boolean }[]
                  ).map((sm) => (
                    <button
                      key={sm.key}
                      type="button"
                      disabled={sm.disabled}
                      onClick={() => setSortMode(sm.key)}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        sm.disabled
                          ? 'text-slate-400 cursor-not-allowed'
                          : sortMode === sm.key
                          ? 'bg-blue-600 text-white cursor-pointer'
                          : 'text-slate-600 hover:text-slate-900 cursor-pointer'
                      }`}
                    >
                      {sm.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Location & Searched Place Live Status Strip */}
          {(locationError || userLocation || searchedPlace) && (
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              {locationError && (
                <p className="text-rose-600">{locationError}</p>
              )}

              {userLocation && (
                <div className="flex flex-wrap items-center gap-3 text-slate-700">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Live GPS Lock</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {userLocation.lat.toFixed(4)}° N, {userLocation.lng.toFixed(4)}° E
                    {userLocation.accuracy ? ` (±${userLocation.accuracy}m)` : ''}
                  </span>
                  {nearestWardInfo && (
                    <button
                      type="button"
                      onClick={() => selectAndFocusWard(nearestWardInfo.ward)}
                      className="text-emerald-700 hover:text-emerald-900 font-medium underline underline-offset-2 cursor-pointer"
                    >
                      Nearest ward: {nearestWardInfo.ward.location.name} (
                      {nearestWardInfo.distanceKm.toFixed(1)} km)
                    </button>
                  )}
                  {nearestNodeInfo && (
                    <button
                      type="button"
                      onClick={() => selectAndFocusNode(nearestNodeInfo.node)}
                      className="text-blue-600 hover:text-blue-800 underline underline-offset-2 cursor-pointer"
                    >
                      Nearest node: {nearestNodeInfo.node.name} (
                      {nearestNodeInfo.distanceKm.toFixed(1)} km)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setFocusPoint({
                        lat: userLocation.lat,
                        lng: userLocation.lng,
                        zoom: 14,
                        ts: Date.now(),
                      })
                    }
                    className="px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 cursor-pointer"
                  >
                    Center on Me
                  </button>
                </div>
              )}

              {searchedPlace && (
                <div className="flex flex-wrap items-center gap-2 text-violet-700">
                  <MapPin className="w-3.5 h-3.5 text-violet-600" aria-hidden="true" />
                  <span className="font-semibold">{searchedPlace.name}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 truncate max-w-xs">
                    {searchedPlace.address}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchedPlace(null)}
                    aria-label="Clear searched place pin"
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zone Quick-Jump Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600 mr-1">
            Inspect Bengaluru Zone:
          </span>
          {filteredNodes.slice(0, 6).map((n) => {
            const isSel = selectedNode?.code === n.code;
            return (
              <button
                key={n.code}
                type="button"
                onClick={() => selectAndFocusNode(n)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                  isSel
                    ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:text-slate-900'
                }`}
              >
                {n.zone.split('·')[0].trim()}
              </button>
            );
          })}
        </div>

        {/* A. Interactive Map + Marker Detail Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8">
            <BengaluruMap
              apiKey={mapsApiKey}
              nodes={filteredNodes}
              selectedNode={selectedNode}
              onSelectNode={selectAndFocusNode}
              quotaExceeded={quotaExceeded}
              userLocation={userLocation}
              searchedPlace={searchedPlace}
              focusPoint={focusPoint}
              placesQuery={searchQuery}
              placesSearchActive={searchScope !== 'nodes' && searchFocused}
              onPlacesSuggestions={setPlaceSuggestions}
              onPlaceResolved={handlePlaceResolved}
              onPlacesLoadingChange={setPlacesLoading}
              wardLocations={filteredWards}
              showAllWards={showAllWards}
              selectedWard={selectedWard}
              onSelectWard={selectAndFocusWard}
              onInspectWardDashboard={openLocationDashboard}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
            {selectedWard && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-emerald-700">
                      {selectedWard.location.wardNumber} · {selectedWard.location.bbmpZone} Zone
                    </p>
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      {selectedWard.location.name}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => openLocationDashboard(selectedWard.location.id)}
                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                  >
                    Inspect Ward →
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                  <div className="bg-white rounded px-2 py-1 border border-emerald-100">
                    <span className="block text-[10px] text-slate-500">Water</span>
                    <span className="font-semibold text-slate-800">{selectedWard.water.status}</span>
                  </div>
                  <div className="bg-white rounded px-2 py-1 border border-emerald-100">
                    <span className="block text-[10px] text-slate-500">Grid</span>
                    <span className="font-semibold text-slate-800">{selectedWard.electricity.gridLoadPct}%</span>
                  </div>
                  <div className="bg-white rounded px-2 py-1 border border-emerald-100">
                    <span className="block text-[10px] text-slate-500">Speed</span>
                    <span className="font-semibold text-slate-800">{selectedWard.traffic.avgSpeedKmh} km/h</span>
                  </div>
                  <div className="bg-white rounded px-2 py-1 border border-emerald-100">
                    <span className="block text-[10px] text-slate-500">Waste</span>
                    <span className="font-semibold text-slate-800">{selectedWard.waste.collectionPct}%</span>
                  </div>
                </div>
              </div>
            )}
            {selectedNode ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-mono text-xs text-blue-600 font-semibold tabular-nums">
                      {selectedNode.code} · {selectedNode.sector.toUpperCase()}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-slate-900 mt-1">
                      {selectedNode.name}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 ${
                      selectedNode.status === 'critical'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : selectedNode.status === 'moderate'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {selectedNode.status === 'critical'
                      ? 'Critical'
                      : selectedNode.status === 'moderate'
                      ? 'Moderate'
                      : 'Nominal'}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>{selectedNode.zone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {selectedNode.lat.toFixed(4)}, {selectedNode.lng.toFixed(4)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-200">
                    <div>
                      <p className="text-xs text-slate-500">{selectedNode.metricLabel}</p>
                      <p className="font-mono text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {selectedNode.metricValue}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Capacity Utilization</p>
                      <p className="font-mono text-sm font-semibold text-blue-600 mt-0.5 tabular-nums">
                        {selectedNode.loadPercent}%
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500"
                        animate={{ width: `${selectedNode.loadPercent}%` }}
                        transition={{ duration: 0.45 }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedNode.description}
                  </p>
                </div>

                {/* Quick Node Switcher */}
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-medium text-slate-700">
                    Filtered Bengaluru Nodes ({filteredNodes.length})
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {filteredNodes.map((n) => (
                      <button
                        key={n.code}
                        type="button"
                        onClick={() => selectAndFocusNode(n)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selectedNode.code === n.code
                            ? 'bg-blue-50 text-blue-900 border border-blue-300 font-medium'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-transparent'
                        }`}
                      >
                        <span className="truncate">{n.name}</span>
                        <span className="font-mono text-[11px] text-blue-700 tabular-nums shrink-0">
                          {n.loadPercent}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                No infrastructure nodes match the selected filter.
              </p>
            )}

            <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3">
              Demonstration coordinates &amp; telemetry. Not live municipal sensor feeds.
            </p>
          </div>
        </div>

        {/* C. Data Visualization Grid (4 Charts) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Traffic Corridor Load Trends
                </h3>
                <p className="text-xs text-slate-600">
                  Observed vs baseline congestion index (% · Demo)
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-amber-600 tabular-nums">
                Peak 91%
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficSeries}>
                  <defs>
                    <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d97706" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      color: '#0f172a',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="primaryValue"
                    name="Current Load %"
                    stroke="#d97706"
                    strokeWidth={2.5}
                    fill="url(#trafficFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="baselineValue"
                    name="Typical Baseline %"
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Electricity Grid Demand
                </h3>
                <p className="text-xs text-slate-600">
                  Metropolitan feeder demand curve (MW · Demo)
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-sky-600 tabular-nums">
                3,920 MW Peak
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={energySeries}>
                  <defs>
                    <linearGradient id="energyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0284c7" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      color: '#0f172a',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="primaryValue"
                    name="Observed MW"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    fill="url(#energyFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="baselineValue"
                    name="Baseline MW"
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Water Trunk Distribution
                </h3>
                <p className="text-xs text-slate-600">
                  Daily supply vs target capacity (MLD · Demo)
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                1,245 MLD Current
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[1000, 1550]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      color: '#0f172a',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="primaryValue"
                    name="Delivered MLD"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="baselineValue"
                    name="Target MLD"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Infrastructure Incident Velocity
                </h3>
                <p className="text-xs text-slate-600">
                  Reported vs resolved municipal tickets (Weekly · Demo)
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-violet-600 tabular-nums">
                78% Resolution
              </span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={infraSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                  <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#cbd5e1',
                      borderRadius: '8px',
                      color: '#0f172a',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="primaryValue"
                    name="Reported Tickets"
                    fill="#7c3aed"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="baselineValue"
                    name="Resolved Tickets"
                    fill="#059669"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* D. Alerts Summary & E. City Health Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Alerts &amp; Notifications Digest
                </h3>
                <p className="text-xs text-slate-600">
                  Recent sample incidents across Bengaluru corridors
                </p>
              </div>
              <button
                type="button"
                onClick={onJumpToAlerts}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
              >
                Open Alert Center
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 border-y border-slate-200 py-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {criticalAlerts.length}
                  </p>
                  <p className="text-xs text-slate-600">Critical Alerts</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {moderateAlerts.length}
                  </p>
                  <p className="text-xs text-slate-600">Moderate Advisories</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {resolvedAlerts.length}
                  </p>
                  <p className="text-xs text-slate-600">Resolved Issues</p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {alerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-200 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {alert.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {alert.location} · {alert.detectedAt}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      alert.status === 'resolved'
                        ? 'text-emerald-700'
                        : alert.priority === 'critical'
                        ? 'text-rose-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {alert.status === 'resolved'
                      ? 'Resolved'
                      : alert.priority === 'critical'
                      ? 'Critical'
                      : 'Moderate'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  City Health Overview
                </h3>
                <p className="text-xs text-slate-600">
                  Subsystem balance (Demonstration Dataset)
                </p>
              </div>
              <span className="font-mono text-2xl font-bold text-blue-600 tabular-nums">
                {overallHealth}%
              </span>
            </div>

            <div className="space-y-4">
              {healthBreakdown.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">{item.label}</span>
                    <span className="font-mono text-blue-700 font-semibold tabular-nums">
                      {item.score}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500"
                      animate={{ width: `${item.score}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
