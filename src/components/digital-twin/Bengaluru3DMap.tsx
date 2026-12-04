import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Activity,
  Box,
  Car,
  Compass,
  Crosshair,
  Layers,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Satellite,
  ShieldAlert,
  Sparkles,
  Sun,
  TrainFront,
  Wind,
  X,
} from 'lucide-react';
import { LocationUrbanSnapshot } from '../../data/bengaluruCityLocations.ts';
import { CityAlert, InfrastructureNode } from '../../types/city.ts';
import {
  BENGALURU_LOCATIONS,
  BengaluruLocation,
  MapLayerId,
  METRO_LINES,
  TRAFFIC_SEGMENTS,
  TrafficCorridorSegment,
} from './digitalTwinData.ts';

export interface SelectedMapFeature {
  kind: 'location' | 'segment' | 'node' | 'alert' | 'place' | 'user';
  id: string;
  locationId?: string;
  title: string;
  zone: string;
  category: string;
  status: string;
  metricLabel: string;
  metricValue: string;
  secondary: string;
  timestamp: string;
  lat: number;
  lng: number;
  isDemo: boolean;
}

export interface TwinPlaceSuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  onSelect: () => Promise<void>;
}

export interface TwinSearchedPlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface TwinTrackedLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

type GoogleMapStyleType = 'roadmap' | 'hybrid' | 'satellite';

interface CameraCommand {
  type: 'focus' | 'zoom' | 'reset';
  lat?: number;
  lng?: number;
  zoom?: number;
  zoomDelta?: number;
  ts: number;
}

interface Bengaluru3DMapProps {
  apiKey: string;
  quotaExceeded: boolean;
  activeLayers: Record<MapLayerId, boolean>;
  onToggleLayer: (layer: MapLayerId) => void;
  focusLocationId: string | null;
  nodes: InfrastructureNode[];
  alerts: CityAlert[];
  locationSnapshots?: LocationUrbanSnapshot[];
  liveCongestionOffset?: number;
  liveUpdatedLabel?: string;
  onOpenLocationDashboard?: (locationId: string) => void;
  is3D: boolean;
  onToggle3D: () => void;
  isNightMode: boolean;
  onToggleNightMode: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectFeature: (feature: SelectedMapFeature | null) => void;
  selectedFeature: SelectedMapFeature | null;
  onAskCopilotAbout: (locationName: string) => void;
  placesQuery?: string;
  placesSearchActive?: boolean;
  onPlacesSuggestions?: (items: TwinPlaceSuggestion[]) => void;
  onPlaceResolved?: (place: TwinSearchedPlace) => void;
  searchedPlace?: TwinSearchedPlace | null;
  userLocation?: TwinTrackedLocation | null;
  onTrackMyLocation?: () => void;
  isTrackingLocation?: boolean;
}

const BENGALURU_CENTER = { lat: 12.962, lng: 77.618 };

const LAYER_CONTROLS: { id: MapLayerId; label: string; icon: typeof Car; color: string }[] = [
  { id: 'traffic', label: 'Traffic', icon: Car, color: '#22c55e' },
  { id: 'public_transport', label: 'Transit', icon: TrainFront, color: '#a855f7' },
  { id: 'infrastructure', label: 'Infra', icon: Activity, color: '#38bdf8' },
  { id: 'environment', label: 'AQI', icon: Wind, color: '#10b981' },
  { id: 'safety', label: 'Safety', icon: ShieldAlert, color: '#fb7185' },
  { id: 'buildings', label: '3D View', icon: Box, color: '#60a5fa' },
];

type AdvancedMarkerInstance = NonNullable<ReturnType<typeof useAdvancedMarkerRef>[1]>;

interface PlaceInstanceLike {
  fetchFields: (opts: { fields: string[] }) => Promise<unknown>;
  displayName?: string;
  formattedAddress?: string;
  location?: { lat: () => number; lng: () => number };
}

interface PlacePredictionLike {
  placeId?: string;
  text?: { text?: string };
  mainText?: { text?: string };
  secondaryText?: { text?: string };
  toPlace: () => PlaceInstanceLike;
}

interface AutocompleteSuggestionLike {
  placePrediction?: PlacePredictionLike;
}

interface PlacesLibraryLike {
  AutocompleteSessionToken: new () => unknown;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (request: {
      input: string;
      sessionToken?: unknown;
      includedRegionCodes?: string[];
      locationBias?: { center: { lat: number; lng: number }; radius: number };
    }) => Promise<{ suggestions: AutocompleteSuggestionLike[] }>;
  };
}

function checkQuotaError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function congestionColor(level: TrafficCorridorSegment['congestionLevel']): string {
  if (level === 'severe') return '#991b1b';
  if (level === 'heavy') return '#ef4444';
  if (level === 'moderate') return '#f59e0b';
  return '#22c55e';
}

function categoryColor(cat: MapLayerId): string {
  switch (cat) {
    case 'traffic':
      return '#f59e0b';
    case 'public_transport':
      return '#a855f7';
    case 'infrastructure':
      return '#38bdf8';
    case 'environment':
      return '#10b981';
    case 'safety':
      return '#fb7185';
    case 'buildings':
      return '#60a5fa';
  }
}

function getMarkerPinColors(status: string, category: MapLayerId) {
  const normalized = status.toLowerCase();
  if (normalized === 'critical' || normalized === 'severe') {
    return { bg: '#ef4444', border: '#fecaca', glyph: '#ffffff' };
  }
  if (normalized === 'heavy') {
    return { bg: '#f97316', border: '#fed7aa', glyph: '#0f172a' };
  }
  if (normalized === 'moderate') {
    return { bg: '#f59e0b', border: '#fde68a', glyph: '#0f172a' };
  }
  const catCol = categoryColor(category);
  return { bg: catCol, border: '#e0f2fe', glyph: '#0f172a' };
}

function PlacesAutocompleteBridge({
  query,
  active,
  onSuggestions,
  onPlaceResolved,
}: {
  query: string;
  active: boolean;
  onSuggestions?: (items: TwinPlaceSuggestion[]) => void;
  onPlaceResolved?: (place: TwinSearchedPlace) => void;
}) {
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryLike | null;
  const sessionTokenRef = useRef<unknown>(null);
  const onSuggestionsRef = useRef(onSuggestions);
  const onPlaceResolvedRef = useRef(onPlaceResolved);
  const hasSuggestionsRef = useRef(false);

  onSuggestionsRef.current = onSuggestions;
  onPlaceResolvedRef.current = onPlaceResolved;

  const clearSuggestions = useCallback(() => {
    if (hasSuggestionsRef.current) {
      hasSuggestionsRef.current = false;
      onSuggestionsRef.current?.([]);
    }
  }, []);

  useEffect(() => {
    if (!active || !placesLib) {
      clearSuggestions();
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      clearSuggestions();
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const res =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
            includedRegionCodes: ['in'],
            locationBias: {
              center: BENGALURU_CENTER,
              radius: 42000,
            },
          });

        if (cancelled) return;

        const mapped: TwinPlaceSuggestion[] = (res.suggestions || [])
          .filter((s) => Boolean(s.placePrediction))
          .slice(0, 5)
          .map((s, index) => {
            const pred = s.placePrediction!;
            const primaryText =
              pred.mainText?.text || pred.text?.text || 'Bengaluru Place';
            const secondaryText = pred.secondaryText?.text || '';

            return {
              id: pred.placeId || `${primaryText}-${index}`,
              primaryText,
              secondaryText,
              onSelect: async () => {
                try {
                  const place = pred.toPlace();
                  await place.fetchFields({
                    fields: ['displayName', 'formattedAddress', 'location'],
                  });
                  const loc = place.location;
                  if (loc) {
                    onPlaceResolvedRef.current?.({
                      name: place.displayName || primaryText,
                      address:
                        place.formattedAddress ||
                        secondaryText ||
                        'Bengaluru, Karnataka',
                      lat: loc.lat(),
                      lng: loc.lng(),
                    });
                  }
                } catch (err) {
                  checkQuotaError(err);
                } finally {
                  sessionTokenRef.current = null;
                  clearSuggestions();
                }
              },
            };
          });

        hasSuggestionsRef.current = mapped.length > 0;
        onSuggestionsRef.current?.(mapped);
      } catch (err) {
        if (!cancelled) {
          checkQuotaError(err);
          clearSuggestions();
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, query, placesLib, clearSuggestions]);

  return null;
}

interface MapLayerInstanceLike {
  setMap: (map: ReturnType<typeof useMap>) => void;
}

interface MapsLibraryLike {
  TrafficLayer: new (opts?: { autoRefresh?: boolean }) => MapLayerInstanceLike;
  TransitLayer: new () => MapLayerInstanceLike;
}

/**
 * Native Google Maps Live Traffic & Transit Layers (exact Google Maps road overlays).
 */
function GoogleTrafficAndTransitController({
  showTraffic,
  showTransit,
}: {
  showTraffic: boolean;
  showTransit: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps') as unknown as MapsLibraryLike | null;
  const trafficLayerRef = useRef<MapLayerInstanceLike | null>(null);
  const transitLayerRef = useRef<MapLayerInstanceLike | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;

    if (!trafficLayerRef.current) {
      trafficLayerRef.current = new mapsLib.TrafficLayer({ autoRefresh: true });
    }
    trafficLayerRef.current.setMap(showTraffic ? map : null);

    return () => {
      trafficLayerRef.current?.setMap(null);
    };
  }, [map, mapsLib, showTraffic]);

  useEffect(() => {
    if (!map || !mapsLib) return;

    if (!transitLayerRef.current) {
      transitLayerRef.current = new mapsLib.TransitLayer();
    }
    transitLayerRef.current.setMap(showTransit ? map : null);

    return () => {
      transitLayerRef.current?.setMap(null);
    };
  }, [map, mapsLib, showTransit]);

  return null;
}

/**
 * Syncs Google Map camera controls (focus, zoom buttons, reset, 3D tilt, mapTypeId).
 */
function GoogleMapCameraController({
  cameraCommand,
  is3D,
  mapTypeId,
}: {
  cameraCommand: CameraCommand | null;
  is3D: boolean;
  mapTypeId: GoogleMapStyleType;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapTypeId);
  }, [map, mapTypeId]);

  useEffect(() => {
    if (!map) return;
    map.setTilt(is3D ? 45 : 0);
    map.setHeading(is3D ? -15 : 0);
  }, [map, is3D]);

  useEffect(() => {
    if (!map || !cameraCommand) return;

    if (cameraCommand.type === 'focus' && cameraCommand.lat && cameraCommand.lng) {
      map.panTo({ lat: cameraCommand.lat, lng: cameraCommand.lng });
      if (cameraCommand.zoom) {
        map.setZoom(cameraCommand.zoom);
      }
      map.setTilt(is3D ? 45 : 0);
    } else if (cameraCommand.type === 'reset') {
      map.panTo(BENGALURU_CENTER);
      map.setZoom(11.8);
      map.setTilt(is3D ? 45 : 0);
      map.setHeading(is3D ? -15 : 0);
    } else if (cameraCommand.type === 'zoom' && cameraCommand.zoomDelta) {
      const currentZoom = map.getZoom() ?? 11.8;
      map.setZoom(Math.max(10, Math.min(18, currentZoom + cameraCommand.zoomDelta)));
    }
  }, [map, cameraCommand, is3D]);

  return null;
}

function TwinAdvancedMarker({
  id,
  lat,
  lng,
  title,
  status,
  category,
  isSelected,
  zIndex,
  onClickMarker,
}: {
  id: string;
  lat: number;
  lng: number;
  title: string;
  status: string;
  category: MapLayerId;
  isSelected: boolean;
  zIndex: number;
  onClickMarker: (id: string, marker: AdvancedMarkerInstance) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = getMarkerPinColors(status, category);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat, lng }}
      zIndex={isSelected ? 1200 : zIndex}
      title={title}
      onClick={() => {
        if (marker) {
          onClickMarker(id, marker);
        }
      }}
    >
      <Pin
        background={isSelected ? '#2563eb' : colors.bg}
        borderColor={isSelected ? '#ffffff' : colors.border}
        glyphColor={isSelected ? '#ffffff' : colors.glyph}
        scale={isSelected ? 1.22 : 0.94}
      />
    </AdvancedMarker>
  );
}

interface UnifiedMapPoint {
  feature: SelectedMapFeature;
  layerCategory: MapLayerId;
  priorityZ: number;
}

function GoogleMapCanvas({
  activeLayers,
  is3D,
  isNightMode,
  mapTypeId,
  cameraCommand,
  points,
  selectedFeature,
  onSelectFeature,
  searchedPlace,
  userLocation,
  onFallbackNeeded,
}: {
  activeLayers: Record<MapLayerId, boolean>;
  is3D: boolean;
  isNightMode: boolean;
  mapTypeId: GoogleMapStyleType;
  cameraCommand: CameraCommand | null;
  points: UnifiedMapPoint[];
  selectedFeature: SelectedMapFeature | null;
  onSelectFeature: (feature: SelectedMapFeature | null) => void;
  searchedPlace?: TwinSearchedPlace | null;
  userLocation?: TwinTrackedLocation | null;
  onFallbackNeeded: () => void;
}) {
  const status = useApiLoadingStatus();
  const [activeMarker, setActiveMarker] = useState<AdvancedMarkerInstance | null>(null);
  const lastCameraRef = useRef<{ center: { lat: number; lng: number }; zoom: number }>({
    center: BENGALURU_CENTER,
    zoom: 11.8,
  });

  useEffect(() => {
    if (
      status === APILoadingStatus.FAILED ||
      status === APILoadingStatus.AUTH_FAILURE
    ) {
      onFallbackNeeded();
    }
  }, [status, onFallbackNeeded]);

  const handleMarkerClick = useCallback(
    (id: string, marker: AdvancedMarkerInstance) => {
      const match = points.find((p) => p.feature.id === id);
      if (!match) return;
      onSelectFeature(match.feature);
      setActiveMarker(marker);
    },
    [points, onSelectFeature]
  );

  return (
    <div className="absolute inset-0 w-full h-full">
      <GoogleMap
        key={isNightMode ? 'gmap-dark' : 'gmap-light'}
        mapId="DEMO_MAP_ID"
        defaultCenter={lastCameraRef.current.center}
        defaultZoom={lastCameraRef.current.zoom}
        colorScheme={isNightMode ? 'DARK' : 'LIGHT'}
        mapTypeId={mapTypeId}
        tilt={is3D ? 45 : 0}
        heading={is3D ? -15 : 0}
        gestureHandling="cooperative"
        disableDefaultUI={false}
        zoomControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        streetViewControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onCameraChanged={(ev) => {
          lastCameraRef.current = {
            center: ev.detail.center,
            zoom: ev.detail.zoom,
          };
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Native Google Maps Traffic & Transit Layers */}
        <GoogleTrafficAndTransitController
          showTraffic={activeLayers.traffic}
          showTransit={activeLayers.public_transport}
        />

        {/* Camera & MapType & 3D Perspective Controller */}
        <GoogleMapCameraController
          cameraCommand={cameraCommand}
          is3D={is3D}
          mapTypeId={mapTypeId}
        />

        {/* AdvancedMarkers for Bengaluru Hubs, Live DB Nodes & Alerts */}
        {points.map((pt) => (
          <TwinAdvancedMarker
            key={pt.feature.id}
            id={pt.feature.id}
            lat={pt.feature.lat}
            lng={pt.feature.lng}
            title={`${pt.feature.title} (${pt.feature.status})`}
            status={pt.feature.status}
            category={pt.layerCategory}
            isSelected={selectedFeature?.id === pt.feature.id}
            zIndex={pt.priorityZ}
            onClickMarker={handleMarkerClick}
          />
        ))}

        {/* Google Places Searched Pin */}
        {searchedPlace && (
          <AdvancedMarker
            position={{ lat: searchedPlace.lat, lng: searchedPlace.lng }}
            zIndex={1300}
            title={searchedPlace.name}
            onClick={() =>
              onSelectFeature({
                kind: 'place',
                id: `place-${searchedPlace.lat}-${searchedPlace.lng}`,
                title: searchedPlace.name,
                zone: searchedPlace.address,
                category: 'GOOGLE PLACES',
                status: 'Nominal',
                metricLabel: 'Live Map Pin',
                metricValue: 'Google Maps Traffic Active',
                secondary: searchedPlace.address,
                timestamp: 'Live Search',
                lat: searchedPlace.lat,
                lng: searchedPlace.lng,
                isDemo: false,
              })
            }
          >
            <Pin
              background="#8b5cf6"
              borderColor="#ede9fe"
              glyphColor="#ffffff"
              scale={1.15}
            />
          </AdvancedMarker>
        )}

        {/* Tracked User GPS Location */}
        {userLocation && (
          <AdvancedMarker
            position={{ lat: userLocation.lat, lng: userLocation.lng }}
            zIndex={1350}
            title="Your Tracked Location"
            onClick={() =>
              onSelectFeature({
                kind: 'user',
                id: 'user-gps',
                title: 'Your Live GPS Location',
                zone: 'Bengaluru Metropolitan Area',
                category: 'LIVE LOCATION',
                status: 'Nominal',
                metricLabel: 'GPS Accuracy',
                metricValue: userLocation.accuracy
                  ? `±${Math.round(userLocation.accuracy)} m`
                  : 'Browser Geolocation',
                secondary: `Updated at ${userLocation.updatedAt}`,
                timestamp: userLocation.updatedAt,
                lat: userLocation.lat,
                lng: userLocation.lng,
                isDemo: false,
              })
            }
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute w-8 h-8 rounded-full bg-cyan-400/35 animate-ping" />
              <span className="relative w-4 h-4 rounded-full bg-cyan-400 border-2 border-white shadow-lg shadow-cyan-500/60" />
            </div>
          </AdvancedMarker>
        )}

        {/* Lightweight Native InfoWindow when clicking a pin directly */}
        {selectedFeature && activeMarker && selectedFeature.kind !== 'segment' && (
          <InfoWindow
            anchor={activeMarker}
            pixelOffset={[0, -6]}
            onCloseClick={() => {
              setActiveMarker(null);
            }}
          >
            <div className="min-w-[190px] max-w-[240px] p-0.5 text-slate-900">
              <p className="text-[10px] font-mono uppercase text-slate-500">
                {selectedFeature.category} · {selectedFeature.status}
              </p>
              <p className="font-semibold text-xs text-slate-900 mt-0.5">
                {selectedFeature.title}
              </p>
              <p className="text-[11px] font-medium text-sky-700 mt-1">
                {selectedFeature.metricLabel}: {selectedFeature.metricValue}
              </p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function Bengaluru3DMap({
  apiKey,
  quotaExceeded,
  activeLayers,
  onToggleLayer,
  focusLocationId,
  nodes,
  alerts,
  locationSnapshots = [],
  liveCongestionOffset = 0,
  liveUpdatedLabel,
  onOpenLocationDashboard,
  is3D,
  onToggle3D,
  isNightMode,
  onToggleNightMode,
  isFullscreen,
  onToggleFullscreen,
  onSelectFeature,
  selectedFeature,
  onAskCopilotAbout,
  placesQuery = '',
  placesSearchActive = false,
  onPlacesSuggestions,
  onPlaceResolved,
  searchedPlace,
  userLocation,
  onTrackMyLocation,
  isTrackingLocation = false,
}: Bengaluru3DMapProps) {
  const [useFallbackEngine, setUseFallbackEngine] = useState(false);
  const [mapTypeId, setMapTypeId] = useState<GoogleMapStyleType>('roadmap');
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);
  const [dashOffsetPhase, setDashOffsetPhase] = useState(0);

  // Fallback isometric camera state (used only if Google Maps key/quota unavailable)
  const [isoZoom, setIsoZoom] = useState(1.06);
  const [isoYaw, setIsoYaw] = useState(-14);
  const [isoTilt, setIsoTilt] = useState(54);
  const [isoPan, setIsoPan] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const showGoogleMaps = Boolean(apiKey) && !quotaExceeded && !useFallbackEngine;

  const handleFallback = useCallback(() => {
    setUseFallbackEngine(true);
  }, []);

  const snapshotMap = useMemo(() => {
    const map = new Map<string, LocationUrbanSnapshot>();
    locationSnapshots.forEach((s) => map.set(s.location.id, s));
    return map;
  }, [locationSnapshots]);

  // Live Traffic Corridor Segments reacting dynamically to citywide ward snapshots + live offset
  const liveTrafficSegments = useMemo<TrafficCorridorSegment[]>(() => {
    const segmentTargets: Record<string, string[]> = {
      'seg-orr-silk-bellandur': ['silk-board', 'bellandur'],
      'seg-orr-bellandur-krpuram': ['bellandur', 'marathahalli', 'kr-puram'],
      'seg-hosur-ecity': ['silk-board', 'electronic-city'],
      'seg-mg-indiranagar-whitefield': ['mg-road', 'indiranagar', 'whitefield'],
      'seg-hebbal-airport': ['majestic', 'hebbal', 'yelahanka', 'devanahalli'],
      'seg-hebbal-manyata-krpuram': ['hebbal', 'nagawara', 'kr-puram'],
      'seg-cbd-koramangala-jayanagar': ['mg-road', 'koramangala', 'jayanagar'],
    };

    return TRAFFIC_SEGMENTS.map((seg) => {
      const targetIds = segmentTargets[seg.id] || [];
      const linkedSnaps = targetIds
        .map((tid) => snapshotMap.get(tid))
        .filter((s): s is LocationUrbanSnapshot => Boolean(s));

      if (linkedSnaps.length === 0) {
        const pct = Math.min(98, Math.max(18, seg.congestionPercent + liveCongestionOffset));
        const lvl: TrafficCorridorSegment['congestionLevel'] =
          pct >= 88 ? 'severe' : pct >= 72 ? 'heavy' : pct >= 50 ? 'moderate' : 'low';
        return {
          ...seg,
          congestionPercent: pct,
          congestionLevel: lvl,
          timestamp: liveUpdatedLabel ? `Live · ${liveUpdatedLabel}` : seg.timestamp,
        };
      }

      const maxSimDelta = Math.max(
        0,
        ...linkedSnaps.map((s) => s.traffic.congestionPct - s.location.baseline.trafficIndexPct)
      );
      const meanWardTraffic = Math.round(
        linkedSnaps.reduce((sum, s) => sum + s.traffic.congestionPct, 0) / linkedSnaps.length
      );
      const livePct = Math.min(
        98,
        Math.max(18, Math.round(meanWardTraffic * 0.55 + seg.congestionPercent * 0.45 + maxSimDelta * 0.4 + liveCongestionOffset))
      );
      const meanSpeed = Math.max(
        8,
        Math.round(linkedSnaps.reduce((sum, s) => sum + s.traffic.avgSpeedKmh, 0) / linkedSnaps.length)
      );
      const liveLevel: TrafficCorridorSegment['congestionLevel'] =
        livePct >= 88 ? 'severe' : livePct >= 72 ? 'heavy' : livePct >= 50 ? 'moderate' : 'low';
      const hasWaterImpact = linkedSnaps.some((s) => s.water.status !== 'Normal');
      const hasOutageImpact = linkedSnaps.some((s) => s.electricity.outageActive);

      return {
        ...seg,
        congestionPercent: livePct,
        avgSpeedKmh: meanSpeed,
        delayMin: Math.max(2, Math.round((livePct / 100) * 24)),
        congestionLevel: liveLevel,
        statusLabel: hasOutageImpact
          ? 'Signal Grid Watch · Corridor Slowdown'
          : hasWaterImpact
          ? 'Surface Runoff Impact · Speed Reduced'
          : seg.statusLabel,
        timestamp: liveUpdatedLabel ? `Live Sync · ${liveUpdatedLabel}` : 'Live Ward Feed',
      };
    });
  }, [snapshotMap, liveCongestionOffset, liveUpdatedLabel]);

  // Combined visible points across ALL 36+ Bengaluru Wards (live snapshots), Legacy Hubs, PostgreSQL Nodes & Active Alerts
  const visibleMapPoints = useMemo<UnifiedMapPoint[]>(() => {
    const items: UnifiedMapPoint[] = [];
    const seenIds = new Set<string>();

    // 1. All Bengaluru Wards & Custom Added Locations (from CitySimulationContext)
    locationSnapshots.forEach((snap) => {
      const loc = snap.location;
      seenIds.add(loc.id);

      let dominantCategory: MapLayerId = 'buildings';
      if (snap.water.status !== 'Normal' || snap.electricity.outageActive) {
        dominantCategory = 'infrastructure';
      } else if (snap.traffic.congestionPct >= 66) {
        dominantCategory = 'traffic';
      } else if (snap.waste.status !== 'Nominal') {
        dominantCategory = 'environment';
      }

      const enabled =
        activeLayers[dominantCategory] ||
        (activeLayers.traffic && snap.traffic.congestionPct >= 45) ||
        (activeLayers.infrastructure && (snap.water.status !== 'Normal' || snap.electricity.gridLoadPct >= 75)) ||
        (activeLayers.safety && snap.overallStatus !== 'Nominal') ||
        (activeLayers.environment && snap.waste.overflowBins > 2) ||
        activeLayers.buildings;

      if (!enabled) return;

      const pinStatus =
        snap.overallStatus === 'Critical'
          ? 'Critical'
          : snap.overallStatus === 'Elevated'
          ? 'Heavy'
          : snap.traffic.status === 'Moderate'
          ? 'Moderate'
          : 'Nominal';

      const hasSim = snap.activeIncidents.some((inc) => inc.provenance === 'simulated');

      items.push({
        layerCategory: dominantCategory,
        priorityZ:
          pinStatus === 'Critical'
            ? 560
            : pinStatus === 'Heavy'
            ? 400
            : pinStatus === 'Moderate'
            ? 280
            : 210,
        feature: {
          kind: 'location',
          id: loc.id,
          locationId: loc.id,
          title: `${loc.name} (${loc.wardNumber})`,
          zone: `${loc.bbmpZone} Zone · ${loc.majorRoads[0] || loc.wardName}`,
          category: hasSim ? 'LIVE CASCADE' : 'BENGALURU WARD',
          status: pinStatus,
          metricLabel: 'Traffic · Water · Power',
          metricValue: `${snap.traffic.congestionPct}% (${snap.traffic.avgSpeedKmh} km/h) · ${snap.water.status} · ${snap.electricity.gridLoadPct}%`,
          secondary: `Waste: ${snap.waste.status} (${snap.waste.collectionPct}%) · Active Incidents: ${snap.activeIncidents.length} · Risk ${snap.overallRiskScore}/100`,
          timestamp: liveUpdatedLabel
            ? `${hasSim ? 'Sim + Live' : 'Live Sync'} · ${liveUpdatedLabel}`
            : hasSim
            ? 'Simulated Cascade Active'
            : 'Live Ward Telemetry',
          lat: loc.lat,
          lng: loc.lng,
          isDemo: hasSim,
        },
      });
    });

    // 2. Remaining special command hubs in BENGALURU_LOCATIONS not duplicated in locationSnapshots
    BENGALURU_LOCATIONS.forEach((loc) => {
      if (seenIds.has(loc.id)) return;
      const enabled =
        activeLayers[loc.category] ||
        (activeLayers.safety && loc.status === 'Critical') ||
        (activeLayers.infrastructure && loc.energyLoadMw > 150) ||
        (activeLayers.traffic && loc.trafficLoad >= 68);
      if (!enabled) return;

      const adjustedTraffic = Math.min(98, Math.max(15, loc.trafficLoad + liveCongestionOffset));
      items.push({
        layerCategory: loc.category,
        priorityZ: loc.status === 'Critical' ? 500 : loc.status === 'Heavy' ? 350 : 200,
        feature: {
          kind: 'location',
          id: loc.id,
          title: loc.name,
          zone: loc.zone,
          category: loc.category.replace('_', ' ').toUpperCase(),
          status: loc.status,
          metricLabel: loc.primaryMetricLabel,
          metricValue:
            loc.category === 'traffic'
              ? `${adjustedTraffic}% Load · ${Math.max(10, Math.round(48 - adjustedTraffic * 0.36))} km/h`
              : loc.primaryMetricValue,
          secondary: loc.secondaryMetric,
          timestamp: liveUpdatedLabel ? `Live Sync · ${liveUpdatedLabel}` : loc.timestamp,
          lat: loc.lat,
          lng: loc.lng,
          isDemo: true,
        },
      });
    });

    // 3. Live PostgreSQL Infrastructure Nodes
    nodes.forEach((n) => {
      const mappedCat: MapLayerId =
        n.sector === 'electricity' || n.sector === 'water'
          ? 'infrastructure'
          : n.sector === 'traffic'
          ? 'traffic'
          : 'environment';
      if (!activeLayers[mappedCat] && !activeLayers.infrastructure) return;

      items.push({
        layerCategory: mappedCat,
        priorityZ: n.status === 'critical' ? 620 : 300,
        feature: {
          kind: 'node',
          id: `db-node-${n.id}`,
          title: n.name,
          zone: n.zone,
          category: `${n.sector.toUpperCase()} DB NODE`,
          status: n.status,
          metricLabel: n.metricLabel,
          metricValue: n.metricValue,
          secondary: `${n.loadPercent}% Load · PostgreSQL Live Record`,
          timestamp: liveUpdatedLabel ? `Postgres · ${liveUpdatedLabel}` : 'PostgreSQL Live Record',
          lat: n.lat,
          lng: n.lng,
          isDemo: false,
        },
      });
    });

    // 4. Live PostgreSQL Active City Alerts
    if (activeLayers.safety) {
      alerts
        .filter((a) => a.status !== 'resolved')
        .forEach((a) => {
          items.push({
            layerCategory: 'safety',
            priorityZ: a.priority === 'critical' ? 760 : 460,
            feature: {
              kind: 'alert',
              id: `db-alert-${a.id}`,
              title: a.title,
              zone: a.location,
              category: 'ACTIVE DB ALERT',
              status: a.priority.toUpperCase(),
              metricLabel: 'Affected Systems',
              metricValue: a.affectedSystems,
              secondary: a.suggestedResponse,
              timestamp: a.detectedAt,
              lat: a.lat,
              lng: a.lng,
              isDemo: false,
            },
          });
        });
    }

    return items;
  }, [activeLayers, locationSnapshots, nodes, alerts, liveCongestionOffset, liveUpdatedLabel]);

  // Keep open feature detail card synced dynamically with live state!
  const resolvedSelectedFeature = useMemo<SelectedMapFeature | null>(() => {
    if (!selectedFeature) return null;
    if (selectedFeature.kind === 'segment') {
      const seg = liveTrafficSegments.find((s) => s.id === selectedFeature.id);
      if (seg) {
        return {
          ...selectedFeature,
          status: seg.congestionLevel.toUpperCase(),
          metricValue: `${seg.avgSpeedKmh} km/h · ${seg.congestionPercent}% Load`,
          secondary: `${seg.vehiclesPerHour} veh/hr · +${seg.delayMin} min delay (${seg.statusLabel})`,
          timestamp: seg.timestamp,
        };
      }
      return selectedFeature;
    }
    const liveMatch = visibleMapPoints.find(
      (p) =>
        p.feature.id === selectedFeature.id ||
        (selectedFeature.locationId && p.feature.locationId === selectedFeature.locationId)
    );
    return liveMatch ? liveMatch.feature : selectedFeature;
  }, [selectedFeature, visibleMapPoints, liveTrafficSegments]);

  // Pan & zoom Google Map smoothly whenever focusLocationId changes
  useEffect(() => {
    if (!focusLocationId) return;
    const snap = snapshotMap.get(focusLocationId);
    const legacy = BENGALURU_LOCATIONS.find((l) => l.id === focusLocationId);
    const lat = snap?.location.lat ?? legacy?.lat;
    const lng = snap?.location.lng ?? legacy?.lng;
    if (lat === undefined || lng === undefined) return;

    if (showGoogleMaps) {
      setCameraCommand({
        type: 'focus',
        lat,
        lng,
        zoom: 13.6,
        ts: Date.now(),
      });
    } else {
      setIsoZoom(1.32);
      setIsoPan({ x: (77.618 - lng) * 1450, y: (lat - 12.962) * 1450 });
    }
  }, [focusLocationId, showGoogleMaps, snapshotMap]);

  // Center Google Maps on searchedPlace or newly tracked userLocation
  useEffect(() => {
    if (!searchedPlace) return;
    if (showGoogleMaps) {
      setCameraCommand({
        type: 'focus',
        lat: searchedPlace.lat,
        lng: searchedPlace.lng,
        zoom: 14.5,
        ts: Date.now(),
      });
    } else {
      setIsoZoom(1.4);
      setIsoPan({ x: (77.618 - searchedPlace.lng) * 1450, y: (searchedPlace.lat - 12.962) * 1450 });
    }
  }, [searchedPlace, showGoogleMaps]);

  useEffect(() => {
    if (!userLocation) return;
    if (showGoogleMaps) {
      setCameraCommand({
        type: 'focus',
        lat: userLocation.lat,
        lng: userLocation.lng,
        zoom: 14.5,
        ts: Date.now(),
      });
    } else {
      setIsoZoom(1.4);
      setIsoPan({ x: (77.618 - userLocation.lng) * 1450, y: (userLocation.lat - 12.962) * 1450 });
    }
  }, [userLocation, showGoogleMaps]);

  // Animate pulse phase in fallback SVG engine
  useEffect(() => {
    if (showGoogleMaps) return;
    const id = setInterval(() => setDashOffsetPhase((p) => (p + 2) % 100), 70);
    return () => clearInterval(id);
  }, [showGoogleMaps]);

  const handleResetCamera = () => {
    if (showGoogleMaps) {
      setCameraCommand({ type: 'reset', ts: Date.now() });
    } else {
      setIsoZoom(1.06);
      setIsoYaw(-14);
      setIsoTilt(is3D ? 54 : 0);
      setIsoPan({ x: 0, y: 0 });
    }
  };

  const handleZoom = (delta: number) => {
    if (showGoogleMaps) {
      setCameraCommand({
        type: 'zoom',
        zoomDelta: delta > 0 ? 1 : -1,
        ts: Date.now(),
      });
    } else {
      setIsoZoom((z) => Math.max(0.75, Math.min(1.9, z + delta * 0.18)));
    }
  };

  const projectPoint = (lng: number, lat: number): { x: number; y: number } => {
    const x = 600 + (lng - 77.618) * 3200;
    const y = 360 - (lat - 12.962) * 3200;
    return { x, y };
  };

  const selectLocationItem = (loc: BengaluruLocation) => {
    const liveMatch = visibleMapPoints.find((p) => p.feature.id === loc.id);
    if (liveMatch) {
      onSelectFeature(liveMatch.feature);
    } else {
      onSelectFeature({
        kind: 'location',
        id: loc.id,
        title: loc.name,
        zone: loc.zone,
        category: loc.category.replace('_', ' ').toUpperCase(),
        status: loc.status,
        metricLabel: loc.primaryMetricLabel,
        metricValue: loc.primaryMetricValue,
        secondary: loc.secondaryMetric,
        timestamp: loc.timestamp,
        lat: loc.lat,
        lng: loc.lng,
        isDemo: true,
      });
    }
    if (showGoogleMaps) {
      setCameraCommand({
        type: 'focus',
        lat: loc.lat,
        lng: loc.lng,
        zoom: 13.8,
        ts: Date.now(),
      });
    }
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        isNightMode ? 'bg-slate-900' : 'bg-slate-100'
      }`}
    >
      {/* PRIMARY ENGINE: Original Google Maps + Live TrafficLayer + TransitLayer + 3D Tilt */}
      {showGoogleMaps && (
        <APIProvider
          apiKey={apiKey}
          libraries={['marker', 'places', 'maps']}
          language="en"
          region="IN"
        >
          <PlacesAutocompleteBridge
            query={placesQuery}
            active={placesSearchActive}
            onSuggestions={onPlacesSuggestions}
            onPlaceResolved={onPlaceResolved}
          />
          <GoogleMapCanvas
            activeLayers={activeLayers}
            is3D={is3D}
            isNightMode={isNightMode}
            mapTypeId={mapTypeId}
            cameraCommand={cameraCommand}
            points={visibleMapPoints}
            selectedFeature={resolvedSelectedFeature}
            onSelectFeature={onSelectFeature}
            searchedPlace={searchedPlace}
            userLocation={userLocation}
            onFallbackNeeded={handleFallback}
          />
        </APIProvider>
      )}

      {/* FALLBACK ENGINE (rendered ONLY when Maps quota exceeded / offline / API load fails) */}
      {!showGoogleMaps && (
        <div
          onMouseDown={(e) => {
            dragStateRef.current = { active: true, x: e.clientX, y: e.clientY };
          }}
          onMouseMove={(e) => {
            if (!dragStateRef.current.active) return;
            const dx = e.clientX - dragStateRef.current.x;
            const dy = e.clientY - dragStateRef.current.y;
            dragStateRef.current = { active: true, x: e.clientX, y: e.clientY };
            setIsoPan((p) => ({ x: p.x + dx, y: p.y + dy }));
          }}
          onMouseUp={() => {
            dragStateRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragStateRef.current.active = false;
          }}
          className={`absolute inset-0 cursor-grab active:cursor-grabbing overflow-hidden ${
            isNightMode
              ? 'bg-[radial-gradient(ellipse_at_center,_#0b1b3d_0%,_#050a18_60%,_#02050d_100%)]'
              : 'bg-[radial-gradient(ellipse_at_center,_#f1f5f9_0%,_#cbd5e1_70%,_#94a3b8_100%)]'
          }`}
          style={{ perspective: '1300px' }}
        >
          <div
            className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(${isoPan.x}px, ${isoPan.y}px, 0) scale(${isoZoom}) rotateX(${
                is3D ? isoTilt : 0
              }deg) rotateZ(${is3D ? isoYaw : 0}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            <svg
              viewBox="0 0 1200 720"
              className="w-[1200px] h-[720px] max-w-none overflow-visible"
              aria-label="Interactive Bengaluru Digital Twin Fallback Map"
            >
              <defs>
                <pattern id="blrTwinGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke={isNightMode ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.09)'}
                    strokeWidth="1"
                  />
                </pattern>
                <filter id="twinGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect
                x="-200"
                y="-150"
                width="1600"
                height="1020"
                fill="url(#blrTwinGrid)"
                stroke={isNightMode ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.15)'}
              />

              {activeLayers.traffic &&
                liveTrafficSegments.map((seg) => {
                  const d = seg.coords
                    .map((c, idx) => {
                      const p = projectPoint(c[0], c[1]);
                      return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                    })
                    .join(' ');
                  const col = congestionColor(seg.congestionLevel);
                  return (
                    <g
                      key={seg.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectFeature({
                          kind: 'segment',
                          id: seg.id,
                          title: seg.name,
                          zone: seg.corridor,
                          category: 'TRAFFIC CORRIDOR',
                          status: seg.congestionLevel.toUpperCase(),
                          metricLabel: 'Corridor Flow',
                          metricValue: `${seg.avgSpeedKmh} km/h · ${seg.congestionPercent}% Load`,
                          secondary: `${seg.vehiclesPerHour} veh/hr · +${seg.delayMin} min delay`,
                          timestamp: seg.timestamp,
                          lat: seg.coords[0][1],
                          lng: seg.coords[0][0],
                          isDemo: true,
                        });
                      }}
                      className="cursor-pointer"
                    >
                      <path
                        d={d}
                        fill="none"
                        stroke={col}
                        strokeWidth="8"
                        strokeOpacity="0.28"
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={col}
                        strokeWidth="4"
                        strokeLinecap="round"
                        filter="url(#twinGlow)"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.4"
                        strokeOpacity="0.6"
                        strokeDasharray="6 14"
                        strokeDashoffset={-dashOffsetPhase}
                      />
                    </g>
                  );
                })}

              {activeLayers.public_transport &&
                METRO_LINES.map((line) => {
                  const d = line.coords
                    .map((c, idx) => {
                      const p = projectPoint(c[0], c[1]);
                      return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <path
                      key={line.id}
                      d={d}
                      fill="none"
                      stroke={line.color}
                      strokeWidth="3.2"
                      strokeDasharray="7 5"
                      strokeOpacity="0.92"
                      strokeLinecap="round"
                    />
                  );
                })}

              {visibleMapPoints.map((pt, idx) => {
                const pos = projectPoint(pt.feature.lng, pt.feature.lat);
                const isSelected = resolvedSelectedFeature?.id === pt.feature.id;
                const colors = getMarkerPinColors(pt.feature.status, pt.layerCategory);
                const isAlertOrCritical =
                  pt.feature.kind === 'alert' ||
                  pt.feature.status === 'Critical' ||
                  pt.feature.status === 'CRITICAL' ||
                  isSelected;
                const showLabel = isAlertOrCritical || idx % 3 === 0;
                const shortLabel = pt.feature.title.replace(/\s*\(Ward.*?\)/, '');

                return (
                  <g
                    key={pt.feature.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectFeature(pt.feature);
                    }}
                    className="cursor-pointer"
                  >
                    {isAlertOrCritical && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={isSelected ? 13 : 10}
                        fill={colors.bg}
                        fillOpacity="0.22"
                      />
                    )}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={isSelected ? 8 : pt.feature.kind === 'alert' ? 6.5 : 5}
                      fill={isSelected ? '#2563eb' : colors.bg}
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                    {showLabel && (
                      <text
                        x={pos.x + 9}
                        y={pos.y + 3.5}
                        fontSize={isSelected ? '11' : '9.5'}
                        fontWeight={isSelected ? '700' : '600'}
                        fill={isNightMode ? '#f8fafc' : '#0f172a'}
                      >
                        {shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}

              {searchedPlace && (() => {
                const pos = projectPoint(searchedPlace.lng, searchedPlace.lat);
                return (
                  <g
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectFeature({
                        kind: 'place',
                        id: `place-${searchedPlace.lat}-${searchedPlace.lng}`,
                        title: searchedPlace.name,
                        zone: searchedPlace.address,
                        category: 'SEARCHED PLACE',
                        status: 'Nominal',
                        metricLabel: 'Live Map Pin',
                        metricValue: 'Pinned on Twin',
                        secondary: searchedPlace.address,
                        timestamp: 'Live Search',
                        lat: searchedPlace.lat,
                        lng: searchedPlace.lng,
                        isDemo: false,
                      });
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={pos.x} cy={pos.y} r="7.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />
                    <text x={pos.x + 10} y={pos.y + 4} fontSize="10.5" fontWeight="700" fill="#5b21b6">
                      {searchedPlace.name}
                    </text>
                  </g>
                );
              })()}

              {userLocation && (() => {
                const pos = projectPoint(userLocation.lng, userLocation.lat);
                return (
                  <g className="cursor-pointer">
                    <circle cx={pos.x} cy={pos.y} r="12" fill="#06b6d4" fillOpacity="0.28" />
                    <circle cx={pos.x} cy={pos.y} r="6" fill="#06b6d4" stroke="#ffffff" strokeWidth="2" />
                    <text x={pos.x + 10} y={pos.y + 4} fontSize="10" fontWeight="700" fill="#0e7490">
                      My GPS
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      )}

      {/* Subtle Edge Framing */}
      <div
        className={`absolute inset-0 pointer-events-none ${
          isNightMode
            ? 'bg-[radial-gradient(circle_at_50%_45%,transparent_48%,rgba(15,23,42,0.38)_100%)]'
            : 'bg-[radial-gradient(circle_at_50%_45%,transparent_58%,rgba(15,23,42,0.06)_100%)]'
        }`}
      />

      {/* Top-Center Floating Map Control Strip */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur-xl shadow-lg max-w-[94%]">
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-blue-700 font-semibold pr-1.5 border-r border-slate-200">
          <Layers className="w-3 h-3" aria-hidden="true" />
          Layers
        </span>

        {LAYER_CONTROLS.map((layer) => {
          const Icon = layer.icon;
          const active = activeLayers[layer.id];
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => onToggleLayer(layer.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-xs'
                  : 'bg-slate-100 text-slate-600 border border-transparent hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3 h-3" style={{ color: active ? layer.color : undefined }} aria-hidden="true" />
              <span>{layer.label}</span>
            </button>
          );
        })}

        <div className="h-4 w-px bg-slate-200 mx-0.5 hidden md:block" />

        {/* Google Map Type Selector: Vector Map / Hybrid / Satellite */}
        {showGoogleMaps && (
          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setMapTypeId('roadmap')}
              title="Google Maps Vector Street View"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                mapTypeId === 'roadmap'
                  ? 'bg-blue-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Map</span>
            </button>
            <button
              type="button"
              onClick={() => setMapTypeId('hybrid')}
              title="Google Satellite + Roads + Live Traffic"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                mapTypeId === 'hybrid'
                  ? 'bg-blue-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Satellite className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Hybrid</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1">
          {onTrackMyLocation && (
            <button
              type="button"
              onClick={onTrackMyLocation}
              title="Center on my GPS location"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                userLocation
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <LocateFixed
                className={`w-3.5 h-3.5 ${isTrackingLocation ? 'animate-spin text-blue-600' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden xl:inline">{isTrackingLocation ? 'Locating' : 'My GPS'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleZoom(1)}
            title="Zoom in"
            className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            title="Zoom out"
            className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset Bengaluru camera"
            className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggle3D}
            title="Toggle 2D / 3D Tilt View"
            className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
              is3D
                ? 'bg-blue-600 text-white border border-blue-600'
                : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
            }`}
          >
            {is3D ? '3D' : '2D'}
          </button>
          <button
            type="button"
            onClick={onToggleNightMode}
            title="Toggle Day / Night Map Mode"
            className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            {isNightMode ? (
              <Moon className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title="Fullscreen Map View"
            className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Authentic Google Maps Style Live Traffic Legend Pill */}
      <div className="hidden md:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-10 items-center gap-2.5 px-3 py-1 rounded-full border border-slate-200/90 bg-white/95 backdrop-blur-md text-[10px] text-slate-700 pointer-events-none shadow-md">
        <span className="inline-flex items-center gap-1 font-mono text-blue-700 font-medium">
          <Compass className="w-3 h-3" aria-hidden="true" />
          12.9716°N, 77.5946°E
        </span>
        <span className="text-slate-300">|</span>
        <span className="font-semibold text-slate-900">Live Traffic:</span>
        <span className="text-emerald-700 font-medium">Fast</span>
        <span className="inline-flex items-center h-2 w-20 rounded-full overflow-hidden border border-slate-300">
          <span className="flex-1 h-full bg-[#22c55e]" />
          <span className="flex-1 h-full bg-[#f59e0b]" />
          <span className="flex-1 h-full bg-[#ef4444]" />
          <span className="flex-1 h-full bg-[#991b1b]" />
        </span>
        <span className="text-rose-700 font-medium">Slow</span>
        <span className="text-slate-300">|</span>
        <span className="text-blue-700 font-medium">
          {showGoogleMaps ? 'Google Maps Live Traffic & Transit' : 'Schematic Fallback'}
        </span>
      </div>

      {/* Floating Selected Marker / Traffic Corridor Detail Card */}
      {resolvedSelectedFeature && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-30 w-[min(390px,92%)] rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl p-3.5 shadow-xl space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {resolvedSelectedFeature.category}
                </span>
                <span
                  className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                    resolvedSelectedFeature.status === 'Critical' ||
                    resolvedSelectedFeature.status === 'SEVERE' ||
                    resolvedSelectedFeature.status === 'CRITICAL'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : resolvedSelectedFeature.status === 'Heavy' ||
                        resolvedSelectedFeature.status === 'Moderate' ||
                        resolvedSelectedFeature.status === 'HEAVY' ||
                        resolvedSelectedFeature.status === 'MODERATE'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {resolvedSelectedFeature.status}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {resolvedSelectedFeature.isDemo ? 'Live + Sim' : 'Live Sync'}
                </span>
              </div>
              <h4 className="font-display text-sm font-semibold text-slate-900 mt-1 truncate">
                {resolvedSelectedFeature.title}
              </h4>
              <p className="text-[11px] text-slate-600 truncate">{resolvedSelectedFeature.zone}</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectFeature(null)}
              aria-label="Close detail card"
              className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200 text-xs">
            <div>
              <p className="text-[10px] text-slate-500">{resolvedSelectedFeature.metricLabel}</p>
              <p className="font-mono font-semibold text-blue-700 tabular-nums">
                {resolvedSelectedFeature.metricValue}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Coordinates &amp; Sync</p>
              <p className="font-mono text-[11px] text-slate-700 tabular-nums">
                {resolvedSelectedFeature.lat.toFixed(3)}°N, {resolvedSelectedFeature.lng.toFixed(3)}°E
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 leading-snug">{resolvedSelectedFeature.secondary}</p>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200">
            <span className="text-[10px] font-mono text-slate-500 truncate">
              {resolvedSelectedFeature.timestamp}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {resolvedSelectedFeature.locationId && onOpenLocationDashboard && (
                <button
                  type="button"
                  onClick={() => onOpenLocationDashboard(resolvedSelectedFeature.locationId!)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[10.5px] font-semibold text-blue-700 transition-colors cursor-pointer"
                >
                  Ward View
                </button>
              )}
              <button
                type="button"
                onClick={() => onAskCopilotAbout(resolvedSelectedFeature.title)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-[11px] font-semibold text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Ask Copilot</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Location Jump Pill List (Top Left inside Map area when Fullscreen) */}
      {isFullscreen && (
        <div className="absolute top-14 left-3 z-20 hidden sm:flex flex-col gap-1 p-2 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-xl shadow-lg max-h-72 overflow-y-auto cmd-scroll">
          <p className="text-[10px] font-mono uppercase tracking-wider text-blue-700 font-semibold px-1 mb-0.5">
            Bengaluru Zones ({locationSnapshots.length > 0 ? locationSnapshots.length : BENGALURU_LOCATIONS.length})
          </p>
          {locationSnapshots.length > 0
            ? locationSnapshots.map((snap) => (
                <button
                  key={snap.location.id}
                  type="button"
                  onClick={() => {
                    const livePt = visibleMapPoints.find((p) => p.feature.id === snap.location.id);
                    if (livePt) onSelectFeature(livePt.feature);
                    if (showGoogleMaps) {
                      setCameraCommand({
                        type: 'focus',
                        lat: snap.location.lat,
                        lng: snap.location.lng,
                        zoom: 13.8,
                        ts: Date.now(),
                      });
                    }
                  }}
                  className="flex items-center justify-between gap-2 text-left px-2 py-1 rounded hover:bg-slate-100 text-[11px] text-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Crosshair className="w-3 h-3 text-blue-600 shrink-0" aria-hidden="true" />
                    <span className="truncate">{snap.location.name}</span>
                  </span>
                  <span className="text-[9.5px] font-mono text-slate-500">
                    {snap.traffic.congestionPct}%
                  </span>
                </button>
              ))
            : BENGALURU_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => selectLocationItem(loc)}
                  className="flex items-center gap-1.5 text-left px-2 py-1 rounded hover:bg-slate-100 text-[11px] text-slate-800 cursor-pointer"
                >
                  <Crosshair className="w-3 h-3 text-blue-600 shrink-0" aria-hidden="true" />
                  <span className="truncate">{loc.shortName}</span>
                </button>
              ))}
        </div>
      )}
    </div>
  );
}
