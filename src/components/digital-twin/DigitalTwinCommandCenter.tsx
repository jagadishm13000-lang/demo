import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Compass,
  Cpu,
  Droplets,
  Eye,
  HeartHandshake,
  Layers,
  LayoutGrid,
  Navigation,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Trees,
  TrendingUp,
  UserCheck,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import {
  AiInsight,
  ApiIntegration,
  CityAlert,
  InfrastructureNode,
  TelemetryPoint,
} from '../../types/city.ts';
import {
  Bengaluru3DMap,
  SelectedMapFeature,
  TwinPlaceSuggestion,
  TwinSearchedPlace,
  TwinTrackedLocation,
} from './Bengaluru3DMap.tsx';
import {
  AQI_FORECAST,
  AQI_POLLUTANTS,
  AiRecommendationItem,
  BENGALURU_LOCATIONS,
  CommandSectionId,
  INITIAL_AI_RECOMMENDATIONS,
  INITIAL_TICKER_NOTIFICATIONS,
  MapLayerId,
  METRO_ACCESSIBILITY_ZONES,
  MODE_SHARE_DATA,
  SIDEBAR_DOMAINS,
  TickerNotification,
  TRAFFIC_HOURLY_SERIES,
} from './digitalTwinData.ts';

interface DigitalTwinCommandCenterProps {
  id?: string;
  mapsApiKey: string;
  quotaExceeded: boolean;
  nodes: InfrastructureNode[];
  alerts: CityAlert[];
  telemetry: TelemetryPoint[];
  insights: AiInsight[];
  integrations: ApiIntegration[];
  onRefreshOverview?: () => Promise<void>;
}

interface LiveWeatherAqiData {
  fetchedAtIst: string;
  fetchedAtIso: string;
  source: 'Open-Meteo Live' | 'IST Baseline Fallback';
  latencyMs: number;
  weather: {
    tempC: number;
    condition: string;
    weatherCode: number;
    windSpeedKmh: number;
    windDirLabel: string;
    humidityPct: number;
    precipitationMm: number;
  };
  airQuality: {
    aqi: number;
    category: 'Good' | 'Moderate' | 'Unhealthy';
    pollutants: { name: string; value: string; unit: string; status: string }[];
    forecast: { period: string; aqi: number; category: string; color: string }[];
  };
}

interface CopilotMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  meta?: string;
}

interface RecommendationDecision {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  decidedAt?: string;
  reviewer?: string;
}

const SIDEBAR_ICONS: Record<CommandSectionId, typeof LayoutGrid> = {
  overview: LayoutGrid,
  mobility: Navigation,
  public_transport: Bus,
  infrastructure: Layers,
  environment: Trees,
  buildings: Building2,
  energy: Zap,
  water: Droplets,
  safety: Shield,
  economy: TrendingUp,
  citizen: HeartHandshake,
  ai_insights: Cpu,
};

const SUGGESTED_COPILOT_PROMPTS = [
  'Why is Silk Board slowing ORR East?',
  'Impact of Koramangala water pressure drop?',
  'Where is Metro accessibility lowest?',
];

export function DigitalTwinCommandCenter({
  id = 'problem',
  mapsApiKey,
  quotaExceeded,
  nodes,
  alerts,
  integrations,
  onRefreshOverview,
}: DigitalTwinCommandCenterProps) {
  const {
    locationSnapshots,
    incidents,
    openLocationDashboard,
    rainfallLevel,
    trafficBottleneckActive,
    activeCascadeAlerts,
    hasActiveSimulation,
  } = useCitySimulation();
  const [istClock, setIstClock] = useState<{ date: string; time: string }>({
    date: '',
    time: '',
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<CommandSectionId>('overview');
  const [activeLayers, setActiveLayers] = useState<Record<MapLayerId, boolean>>({
    traffic: true,
    public_transport: true,
    infrastructure: true,
    environment: false,
    safety: true,
    buildings: true,
  });
  const [focusLocationId, setFocusLocationId] = useState<string | null>('mg-road');
  const [selectedFeature, setSelectedFeature] = useState<SelectedMapFeature | null>(null);
  const [is3D, setIs3D] = useState(true);
  const [isNightMode, setIsNightMode] = useState(false);
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);

  // Header Controls & Popovers & Live Places / GPS
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [placeSuggestions, setPlaceSuggestions] = useState<TwinPlaceSuggestion[]>([]);
  const [searchedPlace, setSearchedPlace] = useState<TwinSearchedPlace | null>(null);
  const [userLocation, setUserLocation] = useState<TwinTrackedLocation | null>(null);
  const [isTrackingLocation, setIsTrackingLocation] = useState(false);
  const [headerPopover, setHeaderPopover] = useState<'notifications' | 'settings' | 'profile' | null>(null);
  const [simulatedPulseOn, setSimulatedPulseOn] = useState(true);
  const [liveCongestionJitter, setLiveCongestionJitter] = useState(0);
  const [liveTelemetry, setLiveTelemetry] = useState<LiveWeatherAqiData | null>(null);
  const [latencyHistory, setLatencyHistory] = useState<number[]>([22, 19, 25, 18, 21, 17, 20, 18]);
  const [isSyncingLive, setIsSyncingLive] = useState(false);

  // Copilot Chat State
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: 'Bengaluru Twin synced. Monitoring all Bengaluru wards, live Open-Meteo weather/AQI, Namma Metro corridors, and BESCOM/BWSSB telemetry.',
      meta: 'Advisory Only · Live Telemetry Grounded',
    },
  ]);

  // Agentic Recommendations & Human Review State
  const [activeRecIndex, setActiveRecIndex] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, RecommendationDecision>>({});
  const [recDetailsOpen, setRecDetailsOpen] = useState<AiRecommendationItem | null>(null);
  const [allRecsModalOpen, setAllRecsModalOpen] = useState(false);

  // Modals for Alerts & Ticker Details & Metro Zone Hover
  const [allAlertsModalOpen, setAllAlertsModalOpen] = useState(false);
  const [selectedTicker, setSelectedTicker] = useState<TickerNotification | null>(null);
  const [selectedMetroZone, setSelectedMetroZone] = useState(METRO_ACCESSIBILITY_ZONES[0]);

  const fetchLiveTelemetry = useCallback(async (force = false) => {
    setIsSyncingLive(true);
    const t0 = performance.now();
    try {
      const res = await fetch(`/api/digital-twin/live-telemetry${force ? '?force=true' : ''}`);
      if (res.ok) {
        const data = (await res.json()) as LiveWeatherAqiData;
        const measured = Math.max(6, Math.round(performance.now() - t0));
        setLiveTelemetry(data);
        setLatencyHistory((prev) => [...prev.slice(-9), measured]);
      }
    } catch {
      // Keep previous telemetry if transient network error
    } finally {
      setIsSyncingLive(false);
    }
  }, []);

  const handleManualSyncAll = useCallback(async () => {
    await Promise.all([
      fetchLiveTelemetry(true),
      onRefreshOverview ? onRefreshOverview() : Promise.resolve(),
    ]);
  }, [fetchLiveTelemetry, onRefreshOverview]);

  // Dynamic IST Clock (updates every second)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setIstClock({
        date: now.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Kolkata',
        }),
        time:
          now.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Kolkata',
          }) + ' IST',
      });
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Poll live Bengaluru weather & AQI telemetry every 45 seconds
  useEffect(() => {
    void fetchLiveTelemetry(false);
    const timer = setInterval(() => {
      void fetchLiveTelemetry(false);
    }, 45000);
    return () => clearInterval(timer);
  }, [fetchLiveTelemetry]);

  // Load persisted recommendation review decisions
  useEffect(() => {
    fetch('/api/digital-twin/decisions')
      .then((r) => r.json())
      .then((d) => {
        if (d?.decisions) setDecisions(d.decisions);
      })
      .catch(() => {});
  }, []);

  // Gentle realistic jitter for live stream heartbeat when enabled
  useEffect(() => {
    if (!simulatedPulseOn) return;
    const interval = setInterval(() => {
      setLiveCongestionJitter((prev) => (prev === 0 ? 1 : prev === 1 ? -1 : 0));
    }, 4500);
    return () => clearInterval(interval);
  }, [simulatedPulseOn]);

  const currentDomain = useMemo(
    () => SIDEBAR_DOMAINS.find((d) => d.id === activeSection) ?? SIDEBAR_DOMAINS[0],
    [activeSection]
  );

  const handleSelectDomain = (domainId: CommandSectionId) => {
    setActiveSection(domainId);
    const spec = SIDEBAR_DOMAINS.find((d) => d.id === domainId);
    if (!spec) return;
    setActiveLayers({
      traffic: spec.defaultLayers.includes('traffic'),
      public_transport: spec.defaultLayers.includes('public_transport'),
      infrastructure: spec.defaultLayers.includes('infrastructure'),
      environment: spec.defaultLayers.includes('environment'),
      safety: spec.defaultLayers.includes('safety'),
      buildings: spec.defaultLayers.includes('buildings'),
    });
    setFocusLocationId(spec.focusLocationId);
  };

  const handleToggleLayer = (layer: MapLayerId) => {
    setActiveLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  // Search matching across ALL 36+ Bengaluru Wards & Custom Added Locations
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const mapped = locationSnapshots.map((s) => ({
      id: s.location.id,
      shortName: s.location.name,
      zone: `${s.location.wardNumber} · ${s.location.bbmpZone} (${s.location.majorRoads[0] || ''})`,
      status:
        s.overallStatus === 'Critical'
          ? 'Critical'
          : s.overallStatus === 'Elevated'
          ? 'Heavy'
          : s.traffic.status === 'Moderate'
          ? 'Moderate'
          : 'Nominal',
      lat: s.location.lat,
      lng: s.location.lng,
      congestionPct: s.traffic.congestionPct,
    }));

    if (!q) return mapped.slice(0, 7);
    return mapped
      .filter(
        (l) =>
          l.shortName.toLowerCase().includes(q) ||
          l.zone.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q)
      )
      .slice(0, 9);
  }, [searchQuery, locationSnapshots]);

  const handleSelectSearchLocation = (locId: string) => {
    const snap = locationSnapshots.find((s) => s.location.id === locId);
    if (snap) {
      setFocusLocationId(snap.location.id);
      setSearchOpen(false);
      setSearchQuery(snap.location.name);
      const pinStatus =
        snap.overallStatus === 'Critical'
          ? 'Critical'
          : snap.overallStatus === 'Elevated'
          ? 'Heavy'
          : snap.traffic.status === 'Moderate'
          ? 'Moderate'
          : 'Nominal';
      setSelectedFeature({
        kind: 'location',
        id: snap.location.id,
        locationId: snap.location.id,
        title: `${snap.location.name} (${snap.location.wardNumber})`,
        zone: `${snap.location.bbmpZone} Zone · ${snap.location.majorRoads[0] || snap.location.wardName}`,
        category: 'BENGALURU WARD',
        status: pinStatus,
        metricLabel: 'Traffic · Water · Power',
        metricValue: `${snap.traffic.congestionPct}% (${snap.traffic.avgSpeedKmh} km/h) · ${snap.water.status} · ${snap.electricity.gridLoadPct}%`,
        secondary: `Waste: ${snap.waste.status} (${snap.waste.collectionPct}%) · Active Incidents: ${snap.activeIncidents.length} · Risk ${snap.overallRiskScore}/100`,
        timestamp: liveTelemetry?.fetchedAtIst ? `Live Sync · ${liveTelemetry.fetchedAtIst}` : 'Live Ward Telemetry',
        lat: snap.location.lat,
        lng: snap.location.lng,
        isDemo: hasActiveSimulation,
      });
      return;
    }

    const loc = BENGALURU_LOCATIONS.find((l) => l.id === locId);
    if (!loc) return;
    setFocusLocationId(loc.id);
    setSearchOpen(false);
    setSearchQuery(loc.shortName);
    setSelectedFeature({
      kind: 'location',
      id: loc.id,
      title: loc.name,
      zone: loc.zone,
      category: loc.category.replace('_', ' ').toUpperCase(),
      status: loc.status,
      metricLabel: loc.primaryMetricLabel,
      metricValue: loc.primaryMetricValue,
      secondary: loc.secondaryMetric,
      timestamp: liveTelemetry?.fetchedAtIst ? `Live Sync · ${liveTelemetry.fetchedAtIst}` : loc.timestamp,
      lat: loc.lat,
      lng: loc.lng,
      isDemo: true,
    });
  };

  const handleTrackMyLocation = () => {
    if (!navigator.geolocation || isTrackingLocation) return;
    setIsTrackingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const updatedAt = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata',
        });
        const tracked: TwinTrackedLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          updatedAt: `${updatedAt} IST`,
        };
        setUserLocation(tracked);
        setSelectedFeature({
          kind: 'user',
          id: 'user-gps',
          title: 'Your Tracked Location',
          zone: 'Browser GPS Coordinates',
          category: 'LIVE GPS',
          status: 'Nominal',
          metricLabel: 'GPS Accuracy',
          metricValue: pos.coords.accuracy ? `±${Math.round(pos.coords.accuracy)} m` : 'Active',
          secondary: 'Google Maps live traffic enabled around your coordinates.',
          timestamp: tracked.updatedAt,
          lat: tracked.lat,
          lng: tracked.lng,
          isDemo: false,
        });
        setIsTrackingLocation(false);
      },
      () => {
        setIsTrackingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePlacesSuggestions = useCallback((items: TwinPlaceSuggestion[]) => {
    setPlaceSuggestions((prev) =>
      prev.length === 0 && items.length === 0 ? prev : items
    );
  }, []);

  const handlePlaceResolved = useCallback((place: TwinSearchedPlace) => {
    setSearchedPlace(place);
    setSearchQuery(place.name);
    setSearchOpen(false);
    setSelectedFeature({
      kind: 'place',
      id: `place-${place.lat}-${place.lng}`,
      title: place.name,
      zone: place.address,
      category: 'GOOGLE PLACES',
      status: 'Nominal',
      metricLabel: 'Live Map Pin',
      metricValue: 'Google Traffic Overlay',
      secondary: place.address,
      timestamp: 'Live Place Search',
      lat: place.lat,
      lng: place.lng,
      isDemo: false,
    });
  }, []);

  // Real Gemini Copilot Call
  const sendCopilotPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || copilotLoading) return;

    setCopilotError(null);
    setCopilotInput('');
    setCopilotMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
    ]);
    setCopilotLoading(true);

    try {
      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          activeSection: currentDomain.label,
          selectedLocation: selectedFeature?.title || 'Citywide Bengaluru',
          nodes: nodes.slice(0, 20),
          alerts: alerts.slice(0, 8),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Copilot failed to respond.');
      }

      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          meta: `Advisory · Layer: ${data.recommendedLayer} · Zone: ${data.focusZone}`,
        },
      ]);

      // Automatically fly to referenced Bengaluru zone if matched
      const matched = BENGALURU_LOCATIONS.find((l) =>
        data.focusZone.toLowerCase().includes(l.shortName.toLowerCase())
      );
      if (matched) {
        setFocusLocationId(matched.id);
      }
    } catch (err: unknown) {
      setCopilotError(
        err instanceof Error ? err.message : 'Unable to reach UrbanSync Copilot.'
      );
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleCopilotSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendCopilotPrompt(copilotInput);
  };

  // Human-in-the-loop Recommendation Approve / Reject
  const handleDecision = async (recId: string, status: 'approved' | 'rejected') => {
    const optimistic: RecommendationDecision = {
      id: recId,
      status,
      decidedAt: istClock.time,
      reviewer: 'Command Operator',
    };
    setDecisions((prev) => ({ ...prev, [recId]: optimistic }));
    try {
      const res = await fetch(`/api/digital-twin/recommendations/${recId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok && data?.decision) {
        setDecisions((prev) => ({ ...prev, [recId]: data.decision }));
      }
    } catch {
      // Keep optimistic decision in UI session if offline
    }
  };

  // Live citywide metrics derived from ALL 36+ locationSnapshots + PostgreSQL + Open-Meteo
  const liveCityStats = useMemo(() => {
    const totalWards = locationSnapshots.length || 1;
    const avgWardCongestion = Math.round(
      locationSnapshots.reduce((sum, s) => sum + s.traffic.congestionPct, 0) / totalWards
    );
    const avgWardSpeed =
      Math.round(
        (locationSnapshots.reduce((sum, s) => sum + s.traffic.avgSpeedKmh, 0) / totalWards) * 10
      ) / 10;
    const avgTransitDelay =
      Math.round(
        (locationSnapshots.reduce((sum, s) => sum + s.traffic.transitDelayMin, 0) / totalWards) * 10
      ) / 10;
    const avgGridLoad = Math.round(
      locationSnapshots.reduce((sum, s) => sum + s.electricity.gridLoadPct, 0) / totalWards
    );
    const avgRain =
      Math.round(
        (locationSnapshots.reduce((sum, s) => sum + s.water.rainfallMm, 0) / totalWards) * 10
      ) / 10;
    const outagesCount = locationSnapshots.filter((s) => s.electricity.outageActive).length;
    const waterAlertsCount = locationSnapshots.filter((s) => s.water.status !== 'Normal').length;
    const congestedWards = locationSnapshots.filter((s) => s.traffic.congestionPct >= 70).length;
    const hotspotsCount = locationSnapshots.filter(
      (s) => s.traffic.congestionPct >= 85 || s.overallStatus === 'Critical'
    ).length;

    const lowCount = locationSnapshots.filter((s) => s.traffic.congestionPct < 50).length;
    const modCount = locationSnapshots.filter(
      (s) => s.traffic.congestionPct >= 50 && s.traffic.congestionPct < 70
    ).length;
    const heavyCount = locationSnapshots.filter(
      (s) => s.traffic.congestionPct >= 70 && s.traffic.congestionPct < 85
    ).length;
    const severeCount = locationSnapshots.filter((s) => s.traffic.congestionPct >= 85).length;

    const toPct = (c: number) => Math.round((c / totalWards) * 100);
    const lowPct = toPct(lowCount);
    const modPct = toPct(modCount);
    const heavyPct = toPct(heavyCount);
    const severePct = Math.max(0, 100 - (lowPct + modPct + heavyPct));

    const congestionVal = Math.min(98, Math.max(15, avgWardCongestion + liveCongestionJitter));
    const transitOnTime = Math.max(62, Math.min(98, Math.round(96 - avgTransitDelay * 0.9)));

    return {
      totalWards,
      congestionVal,
      avgWardSpeed,
      avgTransitDelay,
      transitOnTime,
      avgGridLoad,
      avgRain,
      outagesCount,
      waterAlertsCount,
      congestedWards,
      hotspotsCount,
      lowPct,
      modPct,
      heavyPct,
      severePct,
    };
  }, [locationSnapshots, liveCongestionJitter]);

  const weatherRainActive = (liveTelemetry?.weather.precipitationMm ?? 0) > 0.2;
  const aqiBase = liveTelemetry?.airQuality.aqi ?? 42;
  const aqiValue = Math.min(
    220,
    aqiBase + (trafficBottleneckActive ? 8 : 0) + (liveCongestionJitter === 1 ? 1 : 0)
  );
  const aqiCategoryLabel = aqiValue <= 50 ? 'GOOD' : aqiValue <= 100 ? 'MODERATE' : 'ELEVATED';
  const aqiPollutantsLive = liveTelemetry?.airQuality.pollutants ?? AQI_POLLUTANTS;
  const aqiForecastLive = liveTelemetry?.airQuality.forecast ?? AQI_FORECAST;

  // Live Hourly Traffic Series reacting dynamically to current IST congestion & simulation state
  const liveHourlyTrafficSeries = useMemo(() => {
    const scale = Math.max(0.65, liveCityStats.congestionVal / 64);
    return TRAFFIC_HOURLY_SERIES.map((pt, idx) => ({
      ...pt,
      congestion: Math.min(
        98,
        Math.round(pt.congestion * scale + (idx === TRAFFIC_HOURLY_SERIES.length - 2 ? liveCongestionJitter : 0))
      ),
    }));
  }, [liveCityStats.congestionVal, liveCongestionJitter]);

  // Live latency sparkline points (normalized to viewBox 0..120 x 0..20)
  const latencySparklinePoints = useMemo(() => {
    const arr = latencyHistory.length > 1 ? latencyHistory : [18, 22];
    const maxV = Math.max(40, ...arr);
    const minV = Math.min(4, ...arr);
    const span = Math.max(1, maxV - minV);
    return arr
      .map((val, idx) => {
        const x = Math.round((idx / (arr.length - 1)) * 120);
        const y = Math.round(17 - ((val - minV) / span) * 13);
        return `${x},${y}`;
      })
      .join(' ');
  }, [latencyHistory]);

  const latestLatencyMs = latencyHistory[latencyHistory.length - 1] ?? 18;

  // Merged Live Notification Ticker (Cascades + Open-Meteo Weather/AQI + PostgreSQL Alerts + Baseline)
  const tickerItems = useMemo<TickerNotification[]>(() => {
    const simCascadeItems: TickerNotification[] = activeCascadeAlerts.map((c) => ({
      id: `cas-${c.id}`,
      time: istClock.time ? istClock.time.slice(0, 5) + ' IST' : 'LIVE',
      category:
        c.sourceSector === 'electricity'
          ? 'Power'
          : c.sourceSector === 'water'
          ? 'Water'
          : c.sourceSector === 'traffic'
          ? 'Traffic'
          : 'Infrastructure',
      severity: c.severity === 'critical' ? 'critical' : 'warning',
      message: c.title,
      locationId: c.locationId,
      details: c.summary,
      source: 'Simulated Telemetry',
    }));

    const liveWeatherItems: TickerNotification[] = liveTelemetry
      ? [
          {
            id: 'live-open-meteo',
            time: liveTelemetry.fetchedAtIst.slice(0, 5) + ' IST',
            category: 'Environment',
            severity: aqiValue > 100 || weatherRainActive ? 'warning' : 'nominal',
            message: `${liveTelemetry.source}: Bengaluru ${liveTelemetry.weather.tempC}°C (${liveTelemetry.weather.condition}), Wind ${liveTelemetry.weather.windSpeedKmh} km/h ${liveTelemetry.weather.windDirLabel}, AQI ${aqiValue}.`,
            locationId: 'mg-road',
            details: `Humidity ${liveTelemetry.weather.humidityPct}%, Precipitation ${liveTelemetry.weather.precipitationMm} mm. Monitoring ${liveCityStats.totalWards} Bengaluru wards at ${liveCityStats.congestionVal}% mean congestion.`,
            source: 'PostgreSQL Live DB',
          },
        ]
      : [];

    const dbItems: TickerNotification[] = alerts.slice(0, 5).map((a) => ({
      id: `db-${a.id}`,
      time: a.detectedAt.split(' ')[0] || 'Live DB',
      category:
        a.category === 'electricity'
          ? 'Power'
          : a.category === 'water'
          ? 'Water'
          : a.category === 'traffic'
          ? 'Traffic'
          : 'Infrastructure',
      severity: a.priority === 'critical' ? 'critical' : a.priority === 'moderate' ? 'warning' : 'info',
      message: `${a.title} (${a.location})`,
      locationId:
        locationSnapshots.find((l) =>
          a.location.toLowerCase().includes(l.location.name.toLowerCase())
        )?.location.id || 'silk-board',
      details: `${a.description} Suggested: ${a.suggestedResponse}`,
      source: 'PostgreSQL Live DB',
    }));

    return [...simCascadeItems, ...liveWeatherItems, ...dbItems, ...INITIAL_TICKER_NOTIFICATIONS];
  }, [
    activeCascadeAlerts,
    liveTelemetry,
    alerts,
    istClock.time,
    aqiValue,
    weatherRainActive,
    liveCityStats.totalWards,
    liveCityStats.congestionVal,
    locationSnapshots,
  ]);

  const activeRec =
    INITIAL_AI_RECOMMENDATIONS[activeRecIndex] ?? INITIAL_AI_RECOMMENDATIONS[0];
  const activeDecision = decisions[activeRec.id]?.status || 'pending';

  const congestionValue = liveCityStats.congestionVal;

  // Categorized incident counters merged dynamically across PostgreSQL alerts + CitySimulation incidents
  const alertCounts = useMemo(() => {
    const counts = {
      traffic: 0,
      infrastructure: 0,
      water: 0,
      electricity: 0,
      weather: weatherRainActive || rainfallLevel !== 'normal' ? 1 : 0,
    };
    alerts.forEach((a) => {
      if (a.status === 'resolved') return;
      if (a.category === 'traffic') counts.traffic += 1;
      else if (a.category === 'water') counts.water += 1;
      else if (a.category === 'electricity') counts.electricity += 1;
      else counts.infrastructure += 1;
    });
    incidents.forEach((inc) => {
      if (inc.category === 'traffic') counts.traffic += 1;
      else if (inc.category === 'water') counts.water += 1;
      else if (inc.category === 'electricity') counts.electricity += 1;
      else counts.infrastructure += 1;
    });
    return counts;
  }, [alerts, incidents, weatherRainActive, rainfallLevel]);

  const connectedIntegrations = integrations.filter((i) => i.status === 'connected').length;

  // Dynamic Domain KPIs replacing static domain spec numbers with live values where applicable
  const activeDomainKpis = useMemo(() => {
    if (activeSection === 'overview') {
      return [
        { label: 'Active Wards', value: `${liveCityStats.totalWards} Wards`, delta: 'Live Sync' },
        { label: 'City Congestion', value: `${congestionValue}%`, delta: `${liveCityStats.avgWardSpeed} km/h` },
        { label: 'Mean AQI', value: `${aqiValue} (${aqiCategoryLabel})`, delta: liveTelemetry?.source || 'Live' },
      ];
    }
    if (activeSection === 'mobility') {
      return [
        { label: 'Congested Wards', value: `${liveCityStats.congestedWards}`, delta: `${liveCityStats.hotspotsCount} Hotspots` },
        { label: 'Arterial Avg Speed', value: `${liveCityStats.avgWardSpeed} km/h`, delta: `${congestionValue}% Load` },
        { label: 'Active Incidents', value: `${alertCounts.traffic}`, delta: 'Live Feed' },
      ];
    }
    if (activeSection === 'water') {
      return [
        { label: 'Mean Rain', value: `${liveCityStats.avgRain} mm/hr`, delta: `${liveTelemetry?.weather.precipitationMm ?? 0} mm Live` },
        { label: 'Water Watch Wards', value: `${liveCityStats.waterAlertsCount}`, delta: 'Cross-Sector' },
        { label: 'Active Alerts', value: `${alertCounts.water}`, delta: 'DB + Sim' },
      ];
    }
    if (activeSection === 'energy') {
      return [
        { label: 'Mean Grid Load', value: `${liveCityStats.avgGridLoad}%`, delta: `${liveCityStats.outagesCount} Outages` },
        { label: 'Power Alerts', value: `${alertCounts.electricity}`, delta: 'Live Sync' },
        { label: 'Temp', value: `${liveTelemetry?.weather.tempC ?? 24}°C`, delta: 'Cooling Load' },
      ];
    }
    if (activeSection === 'environment') {
      return [
        { label: 'Bengaluru AQI', value: `${aqiValue}`, delta: aqiCategoryLabel },
        { label: 'PM2.5', value: `${aqiPollutantsLive[0]?.value || '18.4'} µg/m³`, delta: liveTelemetry?.source || 'Live' },
        { label: 'Wind', value: `${liveTelemetry?.weather.windSpeedKmh ?? 14} km/h ${liveTelemetry?.weather.windDirLabel ?? 'ENE'}`, delta: 'Dispersion' },
      ];
    }
    return currentDomain.kpis.slice(0, 3);
  }, [
    activeSection,
    currentDomain.kpis,
    liveCityStats,
    congestionValue,
    aqiValue,
    aqiCategoryLabel,
    liveTelemetry,
    alertCounts,
    aqiPollutantsLive,
  ]);

  return (
    <section
      id={id}
      aria-label="UrbanSync AI Bengaluru 3D Digital Twin Command Center"
      className="relative w-full min-h-screen lg:h-screen pt-16 md:pt-20 bg-slate-50 text-slate-900 border-t border-slate-200 overflow-hidden flex flex-col scroll-mt-16 md:scroll-mt-20"
    >
      {/* A. COMPACT TOP HEADER */}
      <header className="relative z-30 shrink-0 h-13 md:h-14 px-3 md:px-5 border-b border-slate-200 bg-white/95 backdrop-blur-xl flex items-center justify-between gap-3">
        {/* Header Left: Logo + Title + Tagline */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
            <Compass className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display text-xs md:text-sm font-extrabold tracking-wider text-slate-900 whitespace-nowrap">
                URBANSYNC AI
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap hidden sm:inline">
                BENGALURU DIGITAL TWIN
              </span>
            </div>
            <p className="text-[10px] text-slate-600 truncate">
              Urban Mobility &amp; Smart City Intelligence ·{' '}
              <span className="text-blue-600 font-medium">&ldquo;One City. Connected Intelligence.&rdquo;</span>
            </p>
          </div>
        </div>

        {/* Header Center: Live IST Date/Time + Live Bengaluru Weather (Open-Meteo) */}
        <div className="hidden xl:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-slate-600">{istClock.date || 'Bengaluru'}</span>
            <span className="text-slate-300">|</span>
            <span className="text-blue-600 font-semibold">{istClock.time || '--:--:-- IST'}</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2 text-slate-700">
            <CloudSun className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
            <span className="font-mono font-semibold text-slate-900">
              {liveTelemetry ? `${liveTelemetry.weather.tempC}°C` : '24.0°C'}
            </span>
            <span className="text-slate-600">
              {liveTelemetry ? liveTelemetry.weather.condition : 'Syncing...'}
            </span>
            <span className="text-slate-500 font-mono">
              {liveTelemetry
                ? `${liveTelemetry.weather.windSpeedKmh} km/h ${liveTelemetry.weather.windDirLabel}`
                : '14 km/h ENE'}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border font-medium ${
                liveTelemetry?.source === 'Open-Meteo Live'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {liveTelemetry?.source === 'Open-Meteo Live' ? 'Live Weather' : 'Live Sync'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleManualSyncAll()}
            disabled={isSyncingLive}
            title="Refresh live Bengaluru weather, AQI & database telemetry"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[10px] font-mono text-blue-700 cursor-pointer transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncingLive ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Sync</span>
          </button>
        </div>

        {/* Header Right: Search Location + Notifications + Settings + Operator Profile */}
        <div className="relative flex items-center gap-1.5 md:gap-2 shrink-0">
          {/* Search Bengaluru Location (All 36+ Wards + Custom Locations + Google Places) */}
          <div className="relative">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus-within:bg-white focus-within:border-blue-600 w-36 sm:w-48 md:w-56 transition-colors">
              <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search any ward / road..."
                aria-label="Search Bengaluru digital twin location"
                className="bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear location search"
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {searchOpen && (
              <div className="absolute right-0 mt-1.5 w-80 max-h-80 overflow-y-auto cmd-scroll rounded-xl border border-slate-200 bg-white shadow-xl p-1.5 z-50">
                <div className="flex items-center justify-between px-2 py-1 text-[10px] font-mono text-slate-500">
                  <span>Bengaluru Wards ({locationSnapshots.length})</span>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {searchResults.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectSearchLocation(loc.id)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 flex items-center justify-between gap-2 text-xs text-slate-900 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{loc.shortName}</p>
                      <p className="text-[10px] text-slate-500 truncate">{loc.zone}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono text-slate-500">
                        {loc.congestionPct}%
                      </span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                          loc.status === 'Critical'
                            ? 'text-rose-700 bg-rose-50 border-rose-200'
                            : loc.status === 'Heavy' || loc.status === 'Moderate'
                            ? 'text-amber-700 bg-amber-50 border-amber-200'
                            : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        {loc.status}
                      </span>
                    </div>
                  </button>
                ))}

                {placeSuggestions.length > 0 && (
                  <>
                    <div className="mt-1.5 pt-1.5 border-t border-slate-200 px-2 py-1 text-[10px] font-mono text-blue-600 font-semibold">
                      Google Maps Places
                    </div>
                    {placeSuggestions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => void s.onSelect()}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-xs text-slate-900 cursor-pointer"
                      >
                        <p className="font-medium truncate">{s.primaryText}</p>
                        {s.secondaryText && (
                          <p className="text-[10px] text-slate-500 truncate">{s.secondaryText}</p>
                        )}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setHeaderPopover((p) => (p === 'notifications' ? null : 'notifications'))
            }
            aria-label="Toggle command notifications"
            className="relative p-2 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/50 text-slate-700 cursor-pointer transition-colors"
          >
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-[9px] font-mono font-bold text-white flex items-center justify-center">
              {tickerItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setHeaderPopover((p) => (p === 'settings' ? null : 'settings'))}
            aria-label="Command center display settings"
            className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/50 text-slate-700 cursor-pointer transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setHeaderPopover((p) => (p === 'profile' ? null : 'profile'))}
            aria-label="Command operator profile"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-xs text-blue-800 cursor-pointer transition-colors"
          >
            <UserCheck className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span className="hidden md:inline font-medium">Operator</span>
          </button>

          {/* Header Dropdown Popovers */}
          {headerPopover === 'notifications' && (
            <div className="absolute right-0 top-11 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-50 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-semibold text-slate-900">Recent Command Alerts</span>
                <button
                  type="button"
                  onClick={() => {
                    setHeaderPopover(null);
                    setAllAlertsModalOpen(true);
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Open Alert Center
                </button>
              </div>
              <div className="max-h-56 overflow-y-auto cmd-scroll space-y-1.5">
                {tickerItems.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setHeaderPopover(null);
                      setSelectedTicker(item);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-blue-600 font-semibold">{item.category}</span>
                      <span className="text-slate-500">{item.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-800 mt-0.5 line-clamp-2">{item.message}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {headerPopover === 'settings' && (
            <div className="absolute right-0 top-11 w-72 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl z-50 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-semibold text-slate-900">Twin Simulation Controls</span>
                <button
                  type="button"
                  onClick={() => setHeaderPopover(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-slate-700">Simulated Telemetry Pulse</span>
                <input
                  type="checkbox"
                  checked={simulatedPulseOn}
                  onChange={(e) => setSimulatedPulseOn(e.target.checked)}
                  className="accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-slate-700">3D Building Perspective</span>
                <input
                  type="checkbox"
                  checked={is3D}
                  onChange={() => setIs3D((v) => !v)}
                  className="accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-slate-700">Dark Map Basemap</span>
                <input
                  type="checkbox"
                  checked={isNightMode}
                  onChange={() => setIsNightMode((v) => !v)}
                  className="accent-blue-600"
                />
              </label>
              <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                Data Mode: PostgreSQL live records + Bengaluru simulated digital twin layers.
              </p>
            </div>
          )}

          {headerPopover === 'profile' && (
            <div className="absolute right-0 top-11 w-64 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl z-50 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">Bengaluru ICCC Operator</span>
                <button
                  type="button"
                  onClick={() => setHeaderPopover(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-[11px] text-slate-600">
                Role: Human-in-the-Loop Reviewer · Demonstration Command Access
              </p>
              <p className="text-[10px] font-mono text-blue-700 font-medium">
                Connected DB Nodes: {nodes.length} · Alerts: {alerts.length}
              </p>
            </div>
          )}
        </div>
      </header>

      {/* MAIN COMMAND WORKSPACE (Sidebar + 3D Map + Floating Side Panels + Bottom Strip) */}
      <div className="relative flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* B. COLLAPSIBLE LEFT SIDEBAR NAVIGATION (12 Domain Items) */}
        <aside
          aria-label="Digital Twin Domain Navigation"
          className={`relative z-20 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white/95 backdrop-blur-xl transition-all duration-250 flex lg:flex-col justify-between ${
            sidebarCollapsed ? 'lg:w-14' : 'lg:w-48'
          }`}
        >
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto cmd-scroll p-1.5 gap-0.5 flex-1">
            {SIDEBAR_DOMAINS.map((item) => {
              const Icon = SIDEBAR_ICONS[item.id];
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectDomain(item.id)}
                  title={item.label}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[11px] font-medium transition-all shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center gap-1.5 m-1.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-600 cursor-pointer transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </aside>

        {/* CENTER COMMAND STAGE (Map Canvas + Floating Analytics + Bottom Strip) */}
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0">
          {/* Central 3D Map Container */}
          <div className="relative flex-1 min-h-[420px] lg:min-h-0">
            <Bengaluru3DMap
              apiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              activeLayers={activeLayers}
              onToggleLayer={handleToggleLayer}
              focusLocationId={focusLocationId}
              nodes={nodes}
              alerts={alerts}
              locationSnapshots={locationSnapshots}
              liveCongestionOffset={liveCongestionJitter}
              liveUpdatedLabel={liveTelemetry?.fetchedAtIst}
              onOpenLocationDashboard={openLocationDashboard}
              is3D={is3D}
              onToggle3D={() => setIs3D((v) => !v)}
              isNightMode={isNightMode}
              onToggleNightMode={() => setIsNightMode((v) => !v)}
              isFullscreen={isMapFullscreen}
              onToggleFullscreen={() => setIsMapFullscreen((v) => !v)}
              onSelectFeature={setSelectedFeature}
              selectedFeature={selectedFeature}
              onAskCopilotAbout={(locName) => {
                setIsMapFullscreen(false);
                void sendCopilotPrompt(`What is the current operational status and cascade risk around ${locName}?`);
              }}
              placesQuery={searchQuery}
              placesSearchActive={searchOpen}
              onPlacesSuggestions={handlePlacesSuggestions}
              onPlaceResolved={handlePlaceResolved}
              searchedPlace={searchedPlace}
              userLocation={userLocation}
              onTrackMyLocation={handleTrackMyLocation}
              isTrackingLocation={isTrackingLocation}
            />

            {/* Active Domain Context Pill (when not Overview & not Fullscreen) */}
            {!isMapFullscreen && activeSection !== 'overview' && (
              <div className="hidden md:flex absolute top-14 left-1/2 -translate-x-1/2 z-10 items-center gap-3 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl shadow-lg max-w-xl">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase text-blue-700 font-semibold">
                    {currentDomain.label} Mode · Live {liveCityStats.totalWards} Wards Synced
                  </span>
                  <div className="flex items-center gap-3 mt-0.5">
                    {activeDomainKpis.map((k) => (
                      <div key={k.label} className="text-[11px] flex items-center gap-1">
                        <span className="text-slate-500">{k.label}:</span>
                        <span className="font-mono font-semibold text-slate-900">{k.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* D. LEFT FLOATING ANALYTICS PANELS (Hidden only during Fullscreen Map Mode) */}
            {!isMapFullscreen && (
              <div className="lg:absolute lg:top-3 lg:bottom-3 lg:left-3 z-20 lg:w-[272px] xl:w-[292px] lg:overflow-y-auto cmd-scroll grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-col gap-2.5 p-2.5 lg:p-0 bg-slate-100 lg:bg-transparent pointer-events-auto">
                {/* Upper Left: TRAFFIC OVERVIEW (Live Ward Telemetry + Google Maps Live Traffic) */}
                <div
                  onClick={() => handleSelectDomain('mobility')}
                  className="rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl p-3 space-y-2 shadow-lg hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-[11px] font-mono font-bold tracking-wider text-slate-900 uppercase">
                        Traffic Overview
                      </h3>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                      {mapsApiKey && !quotaExceeded ? 'LIVE GMAPS' : 'LIVE WARDS'}
                    </span>
                  </div>

                  {/* Gauge + Congestion Category Breakdown */}
                  <div className="flex items-center gap-3">
                    <div className="relative w-16 h-16 shrink-0">
                      <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="rgba(148,163,184,0.28)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke={congestionValue >= 75 ? '#dc2626' : '#ea580c'}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={`${(congestionValue / 100) * 163.3} 163.3`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {congestionValue}%
                        </span>
                        <span className="text-[9px] text-orange-600 font-semibold mt-0.5">
                          {congestionValue >= 80 ? 'Severe' : congestionValue >= 65 ? 'Heavy' : 'Mod'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 flex-1 text-[10px]">
                      <div className="px-1.5 py-1 rounded bg-emerald-50 border border-emerald-200">
                        <span className="text-slate-600 block">Low</span>
                        <span className="font-mono font-semibold text-emerald-700">
                          {liveCityStats.lowPct}%
                        </span>
                      </div>
                      <div className="px-1.5 py-1 rounded bg-amber-50 border border-amber-200">
                        <span className="text-slate-600 block">Mod</span>
                        <span className="font-mono font-semibold text-amber-700">
                          {liveCityStats.modPct}%
                        </span>
                      </div>
                      <div className="px-1.5 py-1 rounded bg-orange-50 border border-orange-200">
                        <span className="text-slate-600 block">Heavy</span>
                        <span className="font-mono font-semibold text-orange-700">
                          {liveCityStats.heavyPct}%
                        </span>
                      </div>
                      <div className="px-1.5 py-1 rounded bg-rose-50 border border-rose-200">
                        <span className="text-slate-600 block">Severe</span>
                        <span className="font-mono font-semibold text-rose-700">
                          {liveCityStats.severePct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mini Traffic Flow Recharts Area (scales dynamically with live ward congestion) */}
                  <div className="h-16 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={liveHourlyTrafficSeries} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
                        <defs>
                          <linearGradient id="twinTrafficFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0.03} />
                          </linearGradient>
                        </defs>
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            fontSize: '10px',
                            color: '#0f172a',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="congestion"
                          stroke="#2563eb"
                          strokeWidth={1.8}
                          fill="url(#twinTrafficFill)"
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-slate-200 text-center text-[10px]">
                    <div>
                      <span className="font-mono font-bold text-slate-900 block">
                        {liveCityStats.congestedWards}
                      </span>
                      <span className="text-slate-500 text-[9px]">Congested</span>
                    </div>
                    <div>
                      <span className="font-mono font-bold text-rose-600 block">
                        {liveCityStats.hotspotsCount}
                      </span>
                      <span className="text-slate-500 text-[9px]">Hotspots</span>
                    </div>
                    <div>
                      <span className="font-mono font-bold text-blue-600 block">
                        {liveCityStats.avgWardSpeed}
                      </span>
                      <span className="text-slate-500 text-[9px]">km/h Avg</span>
                    </div>
                    <div>
                      <span className="font-mono font-bold text-amber-600 block">
                        {alertCounts.traffic}
                      </span>
                      <span className="text-slate-500 text-[9px]">Incidents</span>
                    </div>
                  </div>
                </div>

                {/* Lower Left: URBANSYNC AI COPILOT */}
                <div className="flex-1 min-h-[210px] rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl p-3 flex flex-col justify-between gap-2 shadow-lg">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <h3 className="text-[11px] font-mono font-bold tracking-wider text-slate-900 uppercase">
                        UrbanSync AI Copilot
                      </h3>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                      Active · Demo
                    </span>
                  </div>

                  {/* Quick Alert Pills */}
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: 'Silk Board 91%', id: 'silk-board' },
                      { label: 'ORR East', id: 'marathahalli' },
                      { label: 'Water 1.8bar', id: 'koramangala' },
                      { label: 'E-City Grid', id: 'electronic-city' },
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => handleSelectSearchLocation(chip.id)}
                        className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-200 cursor-pointer transition-colors"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Chat Transcript */}
                  <div className="flex-1 min-h-0 max-h-36 lg:max-h-none overflow-y-auto cmd-scroll space-y-1.5 pr-1">
                    {copilotMessages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-2 rounded-lg text-[11px] leading-snug ${
                          m.role === 'user'
                            ? 'bg-blue-600 text-white ml-4'
                            : 'bg-slate-50 border border-slate-200 text-slate-800 mr-2'
                        }`}
                      >
                        <p>{m.text}</p>
                        {m.meta && (
                          <p
                            className={`text-[9px] font-mono mt-1 ${
                              m.role === 'user' ? 'text-blue-100' : 'text-blue-700'
                            }`}
                          >
                            {m.meta}
                          </p>
                        )}
                      </div>
                    ))}
                    {copilotLoading && (
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] font-mono text-blue-700">
                        Synthesizing Bengaluru telemetry...
                      </div>
                    )}
                    {copilotError && (
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[10px] text-rose-700">
                        {copilotError}
                      </div>
                    )}
                  </div>

                  {/* Suggested Questions */}
                  <div className="flex flex-wrap gap-1">
                    {SUGGESTED_COPILOT_PROMPTS.slice(0, 2).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendCopilotPrompt(q)}
                        className="text-[9.5px] text-left px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 truncate max-w-full cursor-pointer transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <form onSubmit={handleCopilotSubmit} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={copilotInput}
                        onChange={(e) => setCopilotInput(e.target.value)}
                        placeholder="Ask Copilot about Bengaluru..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={copilotLoading || !copilotInput.trim()}
                        aria-label="Send prompt to UrbanSync Copilot"
                        className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40 cursor-pointer transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={() => setAllRecsModalOpen(true)}
                      className="w-full text-center text-[10px] font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View All Recommendations ({INITIAL_AI_RECOMMENDATIONS.length}) →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* E. RIGHT FLOATING INTELLIGENCE PANELS */}
            {!isMapFullscreen && (
              <div className="lg:absolute lg:top-3 lg:bottom-3 lg:right-3 z-20 lg:w-[272px] xl:w-[292px] lg:overflow-y-auto cmd-scroll grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-col gap-2.5 p-2.5 lg:p-0 bg-slate-100 lg:bg-transparent pointer-events-auto">
                {/* Upper Right: AIR QUALITY (LIVE OPEN-METEO + TRAFFIC COUPLING) */}
                <div
                  onClick={() => handleSelectDomain('environment')}
                  className="rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl p-3 space-y-2 shadow-lg hover:border-blue-300 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Wind className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <h3 className="text-[11px] font-mono font-bold tracking-wider text-slate-900 uppercase">
                        Air Quality
                      </h3>
                    </div>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-medium ${
                        aqiValue <= 50
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : aqiValue <= 100
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {aqiCategoryLabel} · {liveTelemetry?.source === 'Open-Meteo Live' ? 'LIVE' : 'SYNC'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative w-14 h-14 shrink-0">
                      <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="rgba(148,163,184,0.28)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke={aqiValue <= 50 ? '#059669' : aqiValue <= 100 ? '#d97706' : '#dc2626'}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={`${Math.min(163.3, (aqiValue / 150) * 163.3)} 163.3`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                          {aqiValue}
                        </span>
                        <span className="text-[8.5px] text-emerald-700 font-semibold mt-0.5">
                          AQI
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1 flex-1 text-[9.5px]">
                      {aqiPollutantsLive.map((p) => (
                        <div
                          key={p.name}
                          className="px-1.5 py-1 rounded bg-slate-50 border border-slate-200"
                        >
                          <span className="text-slate-500 block">{p.name}</span>
                          <span className="font-mono font-semibold text-slate-900">{p.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4 Forecast Mini Cards */}
                  <div className="grid grid-cols-4 gap-1 pt-1.5 border-t border-slate-200">
                    {aqiForecastLive.map((f) => (
                      <div
                        key={f.period}
                        className="rounded-md bg-slate-50 border border-slate-200 p-1 text-center"
                      >
                        <span className="text-[9px] text-slate-500 block">{f.period}</span>
                        <span
                          className="font-mono text-xs font-bold block"
                          style={{ color: f.color }}
                        >
                          {f.aqi}
                        </span>
                        <span className="text-[8.5px] text-slate-600">{f.category}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Middle Right: AGENTIC AI INSIGHTS (Human-Review Only) */}
                <div className="flex-1 min-h-[210px] rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl p-3 flex flex-col justify-between gap-2 shadow-lg">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                        <h3 className="text-[11px] font-mono font-bold tracking-wider text-slate-900 uppercase">
                          Agentic AI Insights
                        </h3>
                      </div>
                      <div className="flex items-center gap-1">
                        {INITIAL_AI_RECOMMENDATIONS.map((r, idx) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setActiveRecIndex(idx)}
                            className={`w-4 h-4 rounded text-[9px] font-mono cursor-pointer transition-colors ${
                              idx === activeRecIndex
                                ? 'bg-blue-600 text-white font-bold'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 font-medium">
                        Human Review Only
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border font-medium ${
                          activeDecision === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : activeDecision === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {activeDecision === 'approved'
                          ? 'Approved'
                          : activeDecision === 'rejected'
                          ? 'Rejected'
                          : `Pending · ${activeRec.confidence}% Conf`}
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-900 leading-snug">
                        {activeRec.title}
                      </p>
                      <p className="text-[10.5px] text-slate-700 leading-snug">
                        <span className="text-blue-700 font-semibold">Action: </span>
                        {activeRec.recommendedAction}
                      </p>
                      <p className="text-[10px] text-slate-600 leading-snug line-clamp-2">
                        <span className="text-slate-700 font-semibold">Reasoning: </span>
                        {activeRec.reasoning}
                      </p>
                    </div>

                    {/* Predicted Impact (3 Metrics) */}
                    <div className="grid grid-cols-3 gap-1 text-center">
                      <div className="p-1.5 rounded bg-emerald-50 border border-emerald-200">
                        <span className="text-[8.5px] text-slate-600 block">Congestion</span>
                        <span className="font-mono text-[10px] font-bold text-emerald-700">
                          {activeRec.impacts.congestionDelta}
                        </span>
                      </div>
                      <div className="p-1.5 rounded bg-sky-50 border border-sky-200">
                        <span className="text-[8.5px] text-slate-600 block">Transit</span>
                        <span className="font-mono text-[10px] font-bold text-sky-700">
                          {activeRec.impacts.transitDelta}
                        </span>
                      </div>
                      <div className="p-1.5 rounded bg-blue-50 border border-blue-200">
                        <span className="text-[8.5px] text-slate-600 block">Emissions</span>
                        <span className="font-mono text-[10px] font-bold text-blue-700">
                          {activeRec.impacts.emissionsDelta}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Approve / Reject / View Details Actions */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeRec.id, 'approved')}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer ${
                          activeDecision === 'approved'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(activeRec.id, 'rejected')}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer ${
                          activeDecision === 'rejected'
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        }`}
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecDetailsOpen(activeRec)}
                        className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10.5px] font-medium text-slate-800 border border-slate-200 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllRecsModalOpen(true)}
                      className="w-full text-center text-[10px] font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      View All AI Recommendations →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* F. BOTTOM CITY ANALYTICS PANELS (7 Cards Across · Live Synced) */}
          {!isMapFullscreen && (
            <div className="relative z-20 shrink-0 border-t border-slate-200 bg-white/95 backdrop-blur-xl px-2.5 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2">
                {/* 1. DATA STATUS (Real Latency Sparkline + Ward Count) */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">DATA STATUS</span>
                    <span className="text-emerald-700 font-semibold">
                      {liveTelemetry ? 'LIVE SYNC' : '99.6% UP'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[9.5px] my-1">
                    <div>
                      <span className="text-slate-500 block">Connected DB</span>
                      <span className="font-mono text-blue-700 font-semibold">
                        {nodes.length} Nodes · {connectedIntegrations} Live
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Live Stream</span>
                      <span className="font-mono text-emerald-700 font-semibold">
                        {latestLatencyMs}ms · {liveCityStats.totalWards} Wards
                      </span>
                    </div>
                  </div>
                  <svg viewBox="0 0 120 20" className="w-full h-4">
                    <polyline
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="1.6"
                      points={latencySparklinePoints}
                    />
                  </svg>
                </div>

                {/* 2. MOBILITY MODE SHARE (Donut Chart) */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">MODE SHARE</span>
                    <span className="text-slate-500">Live Est.</span>
                  </div>
                  <div className="flex items-center gap-1.5 h-16">
                    <div className="w-16 h-16 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={MODE_SHARE_DATA}
                            dataKey="value"
                            innerRadius={16}
                            outerRadius={27}
                            paddingAngle={2}
                            isAnimationActive={false}
                          >
                            {MODE_SHARE_DATA.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex-1 space-y-0.5 text-[9px] leading-tight">
                      {MODE_SHARE_DATA.slice(0, 4).map((m) => (
                        <div key={m.name} className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1 text-slate-600 truncate">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: m.color }}
                            />
                            {m.name.split(' ')[0]}
                          </span>
                          <span className="font-mono font-semibold text-slate-900">{m.value}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. PUBLIC TRANSPORT (Synced with Live Ward Delays) */}
                <div
                  onClick={() => handleSelectDomain('public_transport')}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 p-2 flex flex-col justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">PUBLIC TRANSIT</span>
                    <span
                      className={`font-semibold ${
                        liveCityStats.transitOnTime >= 85 ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {liveCityStats.transitOnTime}% On-Time
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] mt-1">
                    <div>
                      <span className="text-slate-500">Metro Pax:</span>{' '}
                      <span className="font-mono text-violet-700 font-semibold">7.4L</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Avg Delay:</span>{' '}
                      <span className="font-mono text-amber-700 font-semibold">
                        +{liveCityStats.avgTransitDelay}m
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Stations:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">69 Active</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Fleet Avail:</span>{' '}
                      <span className="font-mono text-blue-700 font-semibold">94.2%</span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-500 mt-1">
                    6,420 BMTC routes · Live Delay Sync
                  </p>
                </div>

                {/* 4. ACCESSIBILITY TO METRO (Interactive Zone Heatmap) */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">METRO ACCESS</span>
                    <span className="text-blue-700 font-semibold truncate max-w-[90px]">
                      {selectedMetroZone.zone}: {selectedMetroZone.coverage}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 my-1">
                    {METRO_ACCESSIBILITY_ZONES.map((z) => (
                      <button
                        key={z.zone}
                        type="button"
                        onMouseEnter={() => setSelectedMetroZone(z)}
                        onClick={() => setSelectedMetroZone(z)}
                        title={`${z.zone} · ${z.access} (${z.distance})`}
                        className={`h-4 rounded-sm cursor-pointer transition-transform hover:scale-105 ${
                          z.access === 'High'
                            ? 'bg-emerald-500'
                            : z.access === 'Moderate'
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                        } ${selectedMetroZone.zone === z.zone ? 'ring-2 ring-slate-900' : ''}`}
                      />
                    ))}
                  </div>
                  <p className="text-[9px] text-slate-600 truncate">
                    {selectedMetroZone.access} ({selectedMetroZone.distance}) ·{' '}
                    {selectedMetroZone.stations} stns
                  </p>
                </div>

                {/* 5. KEY STATISTICS (Live Speed & Ward Count) */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">KEY STATISTICS</span>
                    <BarChart3 className="w-3 h-3 text-blue-600" aria-hidden="true" />
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] mt-1">
                    <div>
                      <span className="text-slate-500">Wards:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {liveCityStats.totalWards} Live
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Metro:</span>{' '}
                      <span className="font-mono text-blue-700 font-semibold">84.6 km</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Rain:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {liveCityStats.avgRain} mm
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Avg Spd:</span>{' '}
                      <span className="font-mono text-amber-700 font-semibold">
                        {liveCityStats.avgWardSpeed} km/h
                      </span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-500 mt-1">
                    Synced: {liveTelemetry?.fetchedAtIst || istClock.time || 'Live IST'}
                  </p>
                </div>

                {/* 6. SUSTAINABILITY & GRID LOAD */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">GRID &amp; CLIMATE</span>
                    <span className="text-emerald-700 font-semibold">34.8% RE</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] mt-1">
                    <div>
                      <span className="text-slate-500">Grid:</span>{' '}
                      <span className="font-mono text-amber-700 font-semibold">
                        {liveCityStats.avgGridLoad}% Load
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Outage:</span>{' '}
                      <span className="font-mono text-rose-700 font-semibold">
                        {liveCityStats.outagesCount} Zones
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Water:</span>{' '}
                      <span className="font-mono text-blue-700 font-semibold">1,440MLD</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Humid:</span>{' '}
                      <span className="font-mono text-emerald-700 font-semibold">
                        {liveTelemetry?.weather.humidityPct ?? 62}%
                      </span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-500 mt-1">
                    {liveCityStats.waterAlertsCount} water-watch wards active
                  </p>
                </div>

                {/* 7. INCIDENTS & ALERTS (Live DB + Citywide Simulator Merged) */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-slate-900">ALERTS</span>
                    <button
                      type="button"
                      onClick={() => setAllAlertsModalOpen(true)}
                      className="text-blue-600 hover:underline font-medium cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-center text-[9.5px] my-1">
                    <div className="rounded bg-rose-50 border border-rose-200 py-0.5">
                      <span className="font-mono font-bold text-rose-700">{alertCounts.traffic}</span>{' '}
                      <span className="text-slate-600">Trf</span>
                    </div>
                    <div className="rounded bg-amber-50 border border-amber-200 py-0.5">
                      <span className="font-mono font-bold text-amber-700">
                        {alertCounts.electricity}
                      </span>{' '}
                      <span className="text-slate-600">Pwr</span>
                    </div>
                    <div className="rounded bg-blue-50 border border-blue-200 py-0.5">
                      <span className="font-mono font-bold text-blue-700">{alertCounts.water}</span>{' '}
                      <span className="text-slate-600">Wtr</span>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-500 truncate">
                    Infra/Wst: {alertCounts.infrastructure} · Weather: {alertCounts.weather}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* G. BOTTOM LIVE NOTIFICATION TICKER */}
          <div className="relative z-20 shrink-0 h-8 border-t border-slate-200 bg-white flex items-center overflow-hidden">
            <div className="shrink-0 h-full px-3 bg-blue-50 border-r border-slate-200 flex items-center gap-1.5 text-[10px] font-mono font-semibold text-blue-700">
              <Activity className="w-3 h-3 animate-pulse" aria-hidden="true" />
              <span>LIVE FEED</span>
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="animate-ticker items-center gap-6 px-4">
                {[...tickerItems, ...tickerItems].map((item, i) => (
                  <button
                    key={`${item.id}-${i}`}
                    type="button"
                    onClick={() => setSelectedTicker(item)}
                    className="inline-flex items-center gap-2 text-[11px] text-slate-700 hover:text-blue-600 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        item.severity === 'critical'
                          ? 'bg-rose-500'
                          : item.severity === 'warning'
                          ? 'bg-amber-500'
                          : item.severity === 'nominal'
                          ? 'bg-emerald-500'
                          : 'bg-blue-500'
                      }`}
                    />
                    <span className="font-mono text-[10px] text-slate-500">{item.time}</span>
                    <span className="font-mono text-[10px] font-semibold text-blue-600">[{item.category}]</span>
                    <span>{item.message}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Single Recommendation Details */}
      {recDetailsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono text-blue-600 font-semibold uppercase">
                  {recDetailsOpen.domain} · Human Review Advisory
                </p>
                <h4 className="font-display text-lg font-bold text-slate-900 mt-1">
                  {recDetailsOpen.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setRecDetailsOpen(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-slate-700">
              <p>
                <strong className="text-blue-700">Recommended Action:</strong>{' '}
                {recDetailsOpen.recommendedAction}
              </p>
              <p>
                <strong className="text-slate-900">Reasoning:</strong> {recDetailsOpen.reasoning}
              </p>
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Note: Demonstration advisory only. No municipal traffic signal, power switch, or water valve is actuated automatically without operator dispatch.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  handleSelectSearchLocation(recDetailsOpen.targetLocationId);
                  setRecDetailsOpen(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100 cursor-pointer transition-colors"
              >
                Locate on 3D Map
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleDecision(recDetailsOpen.id, 'approved');
                    setRecDetailsOpen(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Approve Plan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleDecision(recDetailsOpen.id, 'rejected');
                    setRecDetailsOpen(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: All AI Recommendations */}
      {allRecsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900">
                  Agentic AI Recommendations Queue
                </h4>
                <p className="text-xs text-slate-500">
                  Human-in-the-loop review · Grounded in Bengaluru demonstration telemetry
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAllRecsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto cmd-scroll space-y-3 py-4">
              {INITIAL_AI_RECOMMENDATIONS.map((rec) => {
                const status = decisions[rec.id]?.status || 'pending';
                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-blue-700 font-semibold">{rec.domain}</span>
                      <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">
                        Status: {status}
                      </span>
                    </div>
                    <h5 className="font-semibold text-slate-900">{rec.title}</h5>
                    <p className="text-xs text-slate-700">{rec.recommendedAction}</p>
                    <p className="text-xs text-slate-500">{rec.reasoning}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <div className="flex gap-2 text-[11px] font-mono font-medium">
                        <span className="text-emerald-700">{rec.impacts.congestionDelta}</span>
                        <span className="text-sky-700">{rec.impacts.transitDelta}</span>
                        <span className="text-blue-700">{rec.impacts.emissionsDelta}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDecision(rec.id, 'approved')}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDecision(rec.id, 'rejected')}
                          className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: View All Alerts */}
      {allAlertsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    Bengaluru Incidents &amp; Alerts Console
                  </h4>
                  <p className="text-xs text-slate-500">
                    Combines PostgreSQL database alerts ({alerts.length}) + simulated digital twin alerts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAllAlertsModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto cmd-scroll space-y-2.5 py-4">
              {tickerItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                        {item.category}
                      </span>
                      <span className="text-slate-500">{item.time}</span>
                      <span className="text-slate-500">· {item.source}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{item.message}</p>
                    <p className="text-xs text-slate-600">{item.details}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectSearchLocation(item.locationId);
                      setAllAlertsModalOpen(false);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100 cursor-pointer transition-colors"
                  >
                    Fly to Zone
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Ticker Item Detail */}
      {selectedTicker && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-blue-600 font-semibold">
                  {selectedTicker.category} · {selectedTicker.time} · {selectedTicker.source}
                </span>
                <h4 className="font-display text-base font-bold text-slate-900 mt-1">
                  {selectedTicker.message}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicker(null)}
                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{selectedTicker.details}</p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  handleSelectSearchLocation(selectedTicker.locationId);
                  setSelectedTicker(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Focus 3D Map Zone
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
