import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  buildWardBoundaryPolygon,
  LocationUrbanSnapshot,
  SectorCategory,
} from '../../data/bengaluruCityLocations.ts';
import { SeverityLevel } from '../../data/bengaluruDepartmentsData.ts';

type MapDepartmentMode = 'all' | SectorCategory;

interface TrafficLayerInstance {
  setMap: (map: unknown) => void;
}

interface PolygonInstance {
  setMap: (map: unknown) => void;
}

interface TrackedGpsPoint {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

interface SearchedGooglePlace {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface GooglePlaceSuggestionItem {
  id: string;
  primaryText: string;
  secondaryText: string;
  onSelect: () => Promise<void>;
}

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

interface PlacesLibraryLike {
  AutocompleteSessionToken: new () => unknown;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (request: {
      input: string;
      sessionToken?: unknown;
      includedRegionCodes?: string[];
      locationBias?: { center: { lat: number; lng: number }; radius: number };
    }) => Promise<{ suggestions: { placePrediction?: PlacePredictionLike }[] }>;
  };
}

interface DepartmentBengaluruMapProps {
  department: MapDepartmentMode;
  apiKey: string;
  quotaExceeded: boolean;
  snapshots: LocationUrbanSnapshot[];
  selectedLocationId: string | null;
  legendLabels: { low: string; medium: string; high: string };
  showLiveTrafficLayer?: boolean;
  onSelectLocation: (locationId: string) => void;
  onOpenLocationDashboard: (locationId: string) => void;
}

const BENGALURU_CENTER = { lat: 12.9716, lng: 77.615 };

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

function getSnapshotSeverity(snap: LocationUrbanSnapshot, dept: MapDepartmentMode): SeverityLevel {
  if (dept === 'water') {
    return snap.water.status === 'Critical' ? 'high' : snap.water.status === 'Watch' ? 'medium' : 'low';
  }
  if (dept === 'electricity') {
    return snap.electricity.status === 'Outage'
      ? 'high'
      : snap.electricity.status === 'Stressed'
      ? 'medium'
      : 'low';
  }
  if (dept === 'traffic') {
    return snap.traffic.status === 'Heavy' ? 'high' : snap.traffic.status === 'Moderate' ? 'medium' : 'low';
  }
  if (dept === 'waste') {
    return snap.waste.status === 'Overflow Risk'
      ? 'high'
      : snap.waste.status === 'Delayed'
      ? 'medium'
      : 'low';
  }
  return snap.overallStatus === 'Critical'
    ? 'high'
    : snap.overallStatus === 'Elevated'
    ? 'medium'
    : 'low';
}

function severityPinColors(severity: SeverityLevel) {
  if (severity === 'high') {
    return {
      bg: '#e11d48',
      border: '#fff1f2',
      glyph: '#ffffff',
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      ring: '#f43f5e',
    };
  }
  if (severity === 'medium') {
    return {
      bg: '#d97706',
      border: '#fffbeb',
      glyph: '#ffffff',
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      ring: '#f59e0b',
    };
  }
  return {
    bg: '#059669',
    border: '#ecfdf5',
    glyph: '#ffffff',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    ring: '#10b981',
  };
}

function PlacesAutocompleteBridge({
  query,
  active,
  onSuggestions,
  onPlaceResolved,
  onLoadingChange,
}: {
  query: string;
  active: boolean;
  onSuggestions: (items: GooglePlaceSuggestionItem[]) => void;
  onPlaceResolved: (place: SearchedGooglePlace) => void;
  onLoadingChange: (loading: boolean) => void;
}) {
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryLike | null;
  const sessionTokenRef = useRef<unknown>(null);
  const onSuggestionsRef = useRef(onSuggestions);
  const onPlaceResolvedRef = useRef(onPlaceResolved);
  const onLoadingChangeRef = useRef(onLoadingChange);

  onSuggestionsRef.current = onSuggestions;
  onPlaceResolvedRef.current = onPlaceResolved;
  onLoadingChangeRef.current = onLoadingChange;

  useEffect(() => {
    const trimmed = query.trim();
    if (!active || !placesLib || trimmed.length < 2) {
      onSuggestionsRef.current([]);
      onLoadingChangeRef.current(false);
      return;
    }

    let cancelled = false;
    onLoadingChangeRef.current(true);

    const timer = setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const res = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
          locationBias: {
            center: BENGALURU_CENTER,
            radius: 42000,
          },
        });

        if (cancelled) return;

        const mapped: GooglePlaceSuggestionItem[] = (res.suggestions || [])
          .filter((s) => Boolean(s.placePrediction))
          .slice(0, 6)
          .map((s, idx) => {
            const pred = s.placePrediction!;
            const primaryText = pred.mainText?.text || pred.text?.text || 'Bengaluru Place';
            const secondaryText = pred.secondaryText?.text || 'Bengaluru, Karnataka';

            return {
              id: pred.placeId || `${primaryText}-${idx}`,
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
                    onPlaceResolvedRef.current({
                      name: place.displayName || primaryText,
                      address: place.formattedAddress || secondaryText,
                      lat: loc.lat(),
                      lng: loc.lng(),
                    });
                  }
                } catch (err) {
                  const msg = err instanceof Error ? err.message : String(err);
                  if (
                    msg.includes('RESOURCE_EXHAUSTED') ||
                    msg.includes('OVER_QUERY_LIMIT') ||
                    msg.includes('429')
                  ) {
                    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
                  }
                } finally {
                  sessionTokenRef.current = null;
                  onSuggestionsRef.current([]);
                }
              },
            };
          });

        onSuggestionsRef.current(mapped);
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err);
          if (
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('429')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          onSuggestionsRef.current([]);
        }
      } finally {
        if (!cancelled) {
          onLoadingChangeRef.current(false);
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, query, placesLib]);

  return null;
}

type AdvancedMarkerInstance = NonNullable<ReturnType<typeof useAdvancedMarkerRef>[1]>;

function WardAdvancedMarker({
  snap,
  department,
  isSelected,
  onSelectMarker,
}: {
  snap: LocationUrbanSnapshot;
  department: MapDepartmentMode;
  isSelected: boolean;
  onSelectMarker: (snap: LocationUrbanSnapshot, marker: AdvancedMarkerInstance) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const sev = getSnapshotSeverity(snap, department);
  const colors = severityPinColors(sev);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: snap.location.lat, lng: snap.location.lng }}
      zIndex={isSelected ? 50 : sev === 'high' ? 28 : 10}
      title={`${snap.location.name} (${snap.location.wardNumber})`}
      onClick={() => {
        if (marker) {
          onSelectMarker(snap, marker);
        }
      }}
    >
      <Pin
        background={isSelected ? '#2563eb' : colors.bg}
        borderColor={isSelected ? '#bfdbfe' : colors.border}
        glyphColor={colors.glyph}
        scale={isSelected ? 1.25 : sev === 'high' ? 1.02 : 0.84}
      />
    </AdvancedMarker>
  );
}

function GoogleMapCameraAndOverlays({
  targetLat,
  targetLng,
  zoom,
  focusTrigger,
  showTrafficOverlay,
  showWardsOverlay,
  snapshots,
  department,
  selectedLocationId,
  onSelectLocation,
}: {
  targetLat: number;
  targetLng: number;
  zoom: number;
  focusTrigger: number;
  showTrafficOverlay: boolean;
  showWardsOverlay: boolean;
  snapshots: LocationUrbanSnapshot[];
  department: MapDepartmentMode;
  selectedLocationId: string | null;
  onSelectLocation: (id: string) => void;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const trafficLayerRef = useRef<TrafficLayerInstance | null>(null);
  const polygonsRef = useRef<PolygonInstance[]>([]);

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: targetLat, lng: targetLng });
    map.setZoom(zoom);
  }, [map, targetLat, targetLng, zoom, focusTrigger]);

  useEffect(() => {
    if (!map || !mapsLib) return;
    const TrafficCtor = (mapsLib as unknown as { TrafficLayer?: new () => TrafficLayerInstance })
      .TrafficLayer;
    if (!TrafficCtor) return;

    if (showTrafficOverlay) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new TrafficCtor();
      }
      trafficLayerRef.current.setMap(map);
    } else if (trafficLayerRef.current) {
      trafficLayerRef.current.setMap(null);
    }

    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    };
  }, [map, mapsLib, showTrafficOverlay]);

  useEffect(() => {
    polygonsRef.current.forEach((p) => p.setMap(null));
    polygonsRef.current = [];

    if (!map || !mapsLib || !showWardsOverlay) return;
    const PolygonCtor = (
      mapsLib as unknown as {
        Polygon?: new (opts: Record<string, unknown>) => PolygonInstance & {
          addListener?: (evt: string, fn: () => void) => void;
        };
      }
    ).Polygon;
    if (!PolygonCtor) return;

    const created: PolygonInstance[] = [];
    snapshots.forEach((snap) => {
      const sev = getSnapshotSeverity(snap, department);
      const isSelected = snap.location.id === selectedLocationId;
      const stroke = isSelected ? '#2563eb' : severityPinColors(sev).ring;
      const poly = new PolygonCtor({
        paths: buildWardBoundaryPolygon(snap.location.lat, snap.location.lng, 0.0125),
        strokeColor: stroke,
        strokeOpacity: isSelected ? 0.95 : 0.55,
        strokeWeight: isSelected ? 2.4 : 1.1,
        fillColor: stroke,
        fillOpacity: isSelected ? 0.2 : 0.08,
        map,
      });
      if (poly.addListener) {
        poly.addListener('click', () => onSelectLocation(snap.location.id));
      }
      created.push(poly);
    });
    polygonsRef.current = created;

    return () => {
      polygonsRef.current.forEach((p) => p.setMap(null));
      polygonsRef.current = [];
    };
  }, [map, mapsLib, showWardsOverlay, snapshots, department, selectedLocationId, onSelectLocation]);

  return null;
}

// Convert Bengaluru wide metro lat/lng onto 960x560 interactive schematic coordinates
function projectToSvg(lat: number, lng: number) {
  const minLat = 12.80;
  const maxLat = 13.27;
  const minLng = 77.46;
  const maxLng = 77.82;
  const x = ((lng - minLng) / (maxLng - minLng)) * 840 + 60;
  const y = (1 - (lat - minLat) / (maxLat - minLat)) * 460 + 50;
  return { x, y };
}

export function DepartmentBengaluruMap({
  department,
  apiKey,
  quotaExceeded,
  snapshots,
  selectedLocationId,
  legendLabels,
  showLiveTrafficLayer = false,
  onSelectLocation,
  onOpenLocationDashboard,
}: DepartmentBengaluruMapProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(11.2);
  const [schematicScale, setSchematicScale] = useState<number>(1);
  const [showWardBoundaries, setShowWardBoundaries] = useState<boolean>(true);
  const [showRoadNetwork, setShowRoadNetwork] = useState<boolean>(true);
  const [forceSchematic, setForceSchematic] = useState<boolean>(false);
  const [trafficLayerOn, setTrafficLayerOn] = useState<boolean>(
    department === 'traffic' || showLiveTrafficLayer
  );
  const [localFilter, setLocalFilter] = useState<string>('');

  // Track My Location (explicit user-consent GPS) state
  const [trackingActive, setTrackingActive] = useState<boolean>(false);
  const [trackingLoading, setTrackingLoading] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<TrackedGpsPoint | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Google Places search inside the map
  const [placeQuery, setPlaceQuery] = useState<string>('');
  const [placeSearchFocused, setPlaceSearchFocused] = useState<boolean>(false);
  const [placeSuggestions, setPlaceSuggestions] = useState<GooglePlaceSuggestionItem[]>([]);
  const [placesLoading, setPlacesLoading] = useState<boolean>(false);
  const [searchedPlace, setSearchedPlace] = useState<SearchedGooglePlace | null>(null);

  // Explicit camera focus override (for Track My Location or Google Places search)
  const [cameraOverride, setCameraOverride] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    ts: number;
  } | null>(null);

  // Google Map Marker InfoWindow state
  const [activeMarkerInstance, setActiveMarkerInstance] = useState<AdvancedMarkerInstance | null>(null);
  const [infoWindowSnap, setInfoWindowSnap] = useState<LocationUrbanSnapshot | null>(null);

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
        const nextLoc: TrackedGpsPoint = {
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
          setCameraOverride({
            lat: nextLoc.lat,
            lng: nextLoc.lng,
            zoom: 13.8,
            ts: Date.now(),
          });
        }
      },
      (err) => {
        setTrackingLoading(false);
        setTrackingActive(false);
        if (watchIdRef.current !== null && navigator.geolocation) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'Location permission denied. Enable browser location access to track your live position.'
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

  const handleSelectLocality = useCallback(
    (locationId: string) => {
      setCameraOverride(null);
      onSelectLocation(locationId);
    },
    [onSelectLocation]
  );

  const handleMarkerSelect = useCallback(
    (snap: LocationUrbanSnapshot, marker: AdvancedMarkerInstance) => {
      handleSelectLocality(snap.location.id);
      setActiveMarkerInstance(marker);
      setInfoWindowSnap(snap);
    },
    [handleSelectLocality]
  );

  const handlePlaceResolved = useCallback((place: SearchedGooglePlace) => {
    setSearchedPlace(place);
    setPlaceSearchFocused(false);
    setCameraOverride({
      lat: place.lat,
      lng: place.lng,
      zoom: 14.2,
      ts: Date.now(),
    });
  }, []);

  const activeSnap = useMemo(() => {
    if (selectedLocationId) {
      const found = snapshots.find((s) => s.location.id === selectedLocationId);
      if (found) return found;
    }
    return snapshots.find((s) => s.location.id === 'silk-board') ?? snapshots[0];
  }, [snapshots, selectedLocationId]);

  const nearestWardToGps = useMemo(() => {
    const refPoint = userLocation ?? searchedPlace;
    if (!refPoint || snapshots.length === 0) return null;
    let closest = snapshots[0];
    let minKm = haversineKm(refPoint.lat, refPoint.lng, closest.location.lat, closest.location.lng);
    for (const s of snapshots) {
      const d = haversineKm(refPoint.lat, refPoint.lng, s.location.lat, s.location.lng);
      if (d < minKm) {
        closest = s;
        minKm = d;
      }
    }
    return { snap: closest, distanceKm: minKm };
  }, [userLocation, searchedPlace, snapshots]);

  const cameraTarget = useMemo(() => {
    if (cameraOverride) {
      return cameraOverride;
    }
    if (selectedLocationId && activeSnap) {
      return {
        lat: activeSnap.location.lat,
        lng: activeSnap.location.lng,
        zoom: Math.max(13, zoomLevel),
        ts: 0,
      };
    }
    return { ...BENGALURU_CENTER, zoom: zoomLevel, ts: 0 };
  }, [cameraOverride, selectedLocationId, activeSnap, zoomLevel]);

  const useRealGoogleMap = Boolean(apiKey) && !quotaExceeded && !forceSchematic;

  // Unique connected road edges between neighboring Bengaluru areas
  const neighborEdges = useMemo(() => {
    const snapRecord: Record<string, LocationUrbanSnapshot> = {};
    snapshots.forEach((s) => {
      snapRecord[s.location.id] = s;
    });
    const seen: Record<string, boolean> = {};
    const edges: { a: LocationUrbanSnapshot; b: LocationUrbanSnapshot; severity: SeverityLevel }[] = [];

    snapshots.forEach((snap) => {
      snap.location.neighbors.forEach((nbId) => {
        const nb = snapRecord[nbId];
        if (!nb) return;
        const key = [snap.location.id, nbId].sort().join('--');
        if (seen[key]) return;
        seen[key] = true;

        const sevA = getSnapshotSeverity(snap, department);
        const sevB = getSnapshotSeverity(nb, department);
        const sev: SeverityLevel =
          sevA === 'high' || sevB === 'high'
            ? 'high'
            : sevA === 'medium' || sevB === 'medium'
            ? 'medium'
            : 'low';
        edges.push({ a: snap, b: nb, severity: sev });
      });
    });
    return edges;
  }, [snapshots, department]);

  const filteredInspectorList = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    return q
      ? snapshots.filter(
          (s) =>
            s.location.name.toLowerCase().includes(q) ||
            s.location.wardNumber.toLowerCase().includes(q) ||
            s.location.bbmpZone.toLowerCase().includes(q)
        )
      : snapshots;
  }, [snapshots, localFilter]);

  const inspectorMetrics = useMemo(() => {
    if (!activeSnap) return null;
    if (department === 'water') {
      return {
        m1Label: 'Rainfall / Depth',
        m1Val: `${activeSnap.water.rainfallMm} mm · ${activeSnap.water.waterloggingDepthM} m`,
        m2Label: 'Storm Drain Load',
        m2Val: `${activeSnap.water.drainLoadPct}%`,
        asset: activeSnap.location.infrastructure.waterAsset,
      };
    }
    if (department === 'electricity') {
      return {
        m1Label: 'Feeder Load',
        m1Val: activeSnap.electricity.outageActive ? 'OUTAGE ACTIVE' : `${activeSnap.electricity.gridLoadPct}%`,
        m2Label: 'Dark Signals / DG',
        m2Val: `${activeSnap.electricity.affectedSignalsCount} Sig · ${activeSnap.electricity.pumpsOnBackup} Pumps`,
        asset: activeSnap.location.infrastructure.electricitySubstation,
      };
    }
    if (department === 'traffic') {
      return {
        m1Label: 'Avg Corridor Speed',
        m1Val: `${activeSnap.traffic.avgSpeedKmh} km/h`,
        m2Label: 'Congestion / Transit',
        m2Val: `${activeSnap.traffic.congestionPct}% (+${activeSnap.traffic.transitDelayMin}m)`,
        asset: activeSnap.location.infrastructure.trafficCorridor,
      };
    }
    if (department === 'waste') {
      return {
        m1Label: 'Collection SLA',
        m1Val: `${activeSnap.waste.collectionPct}%`,
        m2Label: 'Overflowing Bins',
        m2Val: `${activeSnap.waste.overflowBins} Bins`,
        asset: activeSnap.location.infrastructure.wasteHub,
      };
    }
    return {
      m1Label: 'Overall City Risk',
      m1Val: `${activeSnap.overallRiskScore}/100 (${activeSnap.overallStatus})`,
      m2Label: 'Water / Power / Traffic',
      m2Val: `${activeSnap.water.drainLoadPct}% · ${activeSnap.electricity.outageActive ? 'OUT' : `${activeSnap.electricity.gridLoadPct}%`} · ${activeSnap.traffic.avgSpeedKmh}km/h`,
      asset: `${activeSnap.location.bbmpZone} Zone · ${activeSnap.location.majorRoads[0]}`,
    };
  }, [activeSnap, department]);

  const activeSeverity = activeSnap ? getSnapshotSeverity(activeSnap, department) : 'low';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Map Viewport (Left 8 Cols) */}
      <div className="lg:col-span-8 relative rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm min-h-[480px] sm:min-h-[540px] flex flex-col">
        {/* Map Header Overlay Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span className="font-display text-sm font-semibold text-slate-900">
              All Bengaluru Locations ({snapshots.length} Wards)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
              {useRealGoogleMap ? 'Google Maps Live' : 'BBMP Ward Vector GIS'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Track My Location Button */}
            <button
              type="button"
              onClick={handleToggleTracking}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                trackingActive
                  ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                  : 'bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100'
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

            <button
              type="button"
              onClick={() => setShowWardBoundaries((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                showWardBoundaries
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Ward Boundaries
            </button>
            {!useRealGoogleMap && (
              <button
                type="button"
                onClick={() => setShowRoadNetwork((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                  showRoadNetwork
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Road Corridors
              </button>
            )}
            {Boolean(apiKey) && !quotaExceeded && (
              <>
                {useRealGoogleMap && (
                  <button
                    type="button"
                    onClick={() => setTrafficLayerOn((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                      trafficLayerOn
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Live Traffic
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setForceSchematic((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium border bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer"
                >
                  {forceSchematic ? 'Google Map View' : 'Ward GIS View'}
                </button>
              </>
            )}

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
              <button
                type="button"
                aria-label="Zoom out map"
                onClick={() => {
                  setCameraOverride(null);
                  setZoomLevel((z) => Math.max(10.2, z - 0.8));
                  setSchematicScale((s) => Math.max(0.85, Number((s - 0.15).toFixed(2))));
                }}
                className="p-1.5 text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Reset map zoom"
                onClick={() => {
                  setCameraOverride({ ...BENGALURU_CENTER, zoom: 11.2, ts: Date.now() });
                  setZoomLevel(11.2);
                  setSchematicScale(1);
                }}
                className="p-1.5 text-slate-700 hover:bg-slate-200/70 border-x border-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Zoom in map"
                onClick={() => {
                  setCameraOverride(null);
                  setZoomLevel((z) => Math.min(16, z + 0.8));
                  setSchematicScale((s) => Math.min(1.85, Number((s + 0.15).toFixed(2))));
                }}
                className="p-1.5 text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Google Places Search + Live GPS Tracking Status Strip */}
        {(useRealGoogleMap || userLocation || locationError || searchedPlace) && (
          <div className="relative z-20 px-4 py-2 border-b border-slate-200 bg-slate-50/95 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            {useRealGoogleMap && (
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search
                  className="w-3.5 h-3.5 text-blue-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={placeQuery}
                  onFocus={() => setPlaceSearchFocused(true)}
                  onBlur={() => setTimeout(() => setPlaceSearchFocused(false), 180)}
                  onChange={(e) => {
                    setPlaceQuery(e.target.value);
                    setPlaceSearchFocused(true);
                  }}
                  placeholder="Search any Bengaluru street, metro, or landmark (Google Maps)..."
                  aria-label="Search any Bengaluru place via Google Maps"
                  className="w-full pl-8 pr-8 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                />
                {placeQuery && (
                  <button
                    type="button"
                    aria-label="Clear Google Maps search"
                    onClick={() => {
                      setPlaceQuery('');
                      setPlaceSuggestions([]);
                      setSearchedPlace(null);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {placeSearchFocused &&
                  placeQuery.trim().length >= 2 &&
                  (placeSuggestions.length > 0 || placesLoading) && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden divide-y divide-slate-100">
                      <div className="px-3 py-1.5 flex items-center justify-between bg-slate-50">
                        <span className="text-[10px] font-mono uppercase font-semibold text-blue-700">
                          Google Maps Bengaluru Places
                        </span>
                        {placesLoading && <Loader2 className="w-3 h-3 text-blue-600 animate-spin" />}
                      </div>
                      {placeSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setPlaceQuery(item.primaryText);
                            void item.onSelect();
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 flex items-center gap-2 text-xs cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-violet-600 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{item.primaryText}</p>
                            <p className="text-[11px] text-slate-500 truncate">{item.secondaryText}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {locationError && <span className="text-rose-600 font-medium">{locationError}</span>}

              {userLocation && (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold text-cyan-700">
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GPS Live</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                    {userLocation.lat.toFixed(4)}°N, {userLocation.lng.toFixed(4)}°E
                    {userLocation.accuracy ? ` (±${userLocation.accuracy}m)` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCameraOverride({
                        lat: userLocation.lat,
                        lng: userLocation.lng,
                        zoom: 14.5,
                        ts: Date.now(),
                      })
                    }
                    className="px-2 py-1 rounded-md bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Center on Me
                  </button>
                </>
              )}

              {nearestWardToGps && (
                <button
                  type="button"
                  onClick={() => handleSelectLocality(nearestWardToGps.snap.location.id)}
                  className="px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
                >
                  Nearest Ward: {nearestWardToGps.snap.location.name} ({nearestWardToGps.distanceKm.toFixed(1)} km)
                </button>
              )}

              {searchedPlace && !userLocation && (
                <span className="text-[11px] text-violet-700 font-semibold">
                  Pinned: {searchedPlace.name}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Map Canvas Body */}
        <div className="relative flex-1 min-h-[380px] bg-slate-100">
          {useRealGoogleMap ? (
            <APIProvider
              apiKey={apiKey}
              libraries={['marker', 'places']}
              language="en"
              region="IN"
            >
              <PlacesAutocompleteBridge
                query={placeQuery}
                active={placeSearchFocused}
                onSuggestions={setPlaceSuggestions}
                onPlaceResolved={handlePlaceResolved}
                onLoadingChange={setPlacesLoading}
              />
              <GoogleMap
                defaultCenter={BENGALURU_CENTER}
                defaultZoom={11.2}
                mapId="DEMO_MAP_ID"
                colorScheme="LIGHT"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                gestureHandling="greedy"
                className="w-full h-full min-h-[380px]"
              >
                <GoogleMapCameraAndOverlays
                  targetLat={cameraTarget.lat}
                  targetLng={cameraTarget.lng}
                  zoom={cameraTarget.zoom}
                  focusTrigger={cameraTarget.ts}
                  showTrafficOverlay={trafficLayerOn}
                  showWardsOverlay={showWardBoundaries}
                  snapshots={snapshots}
                  department={department}
                  selectedLocationId={activeSnap?.location.id ?? null}
                  onSelectLocation={handleSelectLocality}
                />

                {snapshots.map((snap) => (
                  <WardAdvancedMarker
                    key={snap.location.id}
                    snap={snap}
                    department={department}
                    isSelected={activeSnap?.location.id === snap.location.id}
                    onSelectMarker={handleMarkerSelect}
                  />
                ))}

                {searchedPlace && (
                  <AdvancedMarker
                    position={{ lat: searchedPlace.lat, lng: searchedPlace.lng }}
                    zIndex={80}
                    title={searchedPlace.name}
                  >
                    <Pin
                      background="#7c3aed"
                      borderColor="#ede9fe"
                      glyphColor="#ffffff"
                      scale={1.2}
                    />
                  </AdvancedMarker>
                )}

                {userLocation && (
                  <AdvancedMarker
                    position={{ lat: userLocation.lat, lng: userLocation.lng }}
                    zIndex={100}
                    title="Your Live Tracked Location"
                  >
                    <div className="relative flex items-center justify-center">
                      <span className="absolute w-8 h-8 rounded-full bg-cyan-400/40 animate-ping" />
                      <span className="relative w-4 h-4 rounded-full bg-cyan-500 border-2 border-white shadow-lg" />
                    </div>
                  </AdvancedMarker>
                )}

                {infoWindowSnap && activeMarkerInstance && (
                  <InfoWindow
                    anchor={activeMarkerInstance}
                    pixelOffset={[0, -4]}
                    onCloseClick={() => setInfoWindowSnap(null)}
                  >
                    <div className="min-w-[210px] max-w-[260px] p-1 text-slate-900 space-y-1.5">
                      <p className="text-[10px] font-mono font-semibold text-blue-600 uppercase">
                        {infoWindowSnap.location.wardNumber} · {infoWindowSnap.location.bbmpZone} Zone
                      </p>
                      <p className="font-bold text-sm text-slate-900">{infoWindowSnap.location.name}</p>
                      <div className="grid grid-cols-2 gap-1 text-[11px] font-mono bg-slate-50 p-1.5 rounded border border-slate-200">
                        <span>Drain: {infoWindowSnap.water.drainLoadPct}%</span>
                        <span>
                          Grid:{' '}
                          {infoWindowSnap.electricity.outageActive
                            ? 'OUT'
                            : `${infoWindowSnap.electricity.gridLoadPct}%`}
                        </span>
                        <span>Speed: {infoWindowSnap.traffic.avgSpeedKmh}km/h</span>
                        <span>Waste: {infoWindowSnap.waste.collectionPct}%</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLocationDashboard(infoWindowSnap.location.id)}
                        className="w-full py-1 px-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Open Ward Dashboard →
                      </button>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          ) : (
            /* High-Contrast City-Wide Bengaluru GIS Ward & Road Vector Map */
            <div className="relative w-full h-full min-h-[380px] overflow-hidden bg-slate-50 flex items-center justify-center">
              <svg
                viewBox="0 0 960 560"
                className="w-full h-full transition-transform duration-300"
                style={{ transform: `scale(${schematicScale})` }}
                aria-label="Interactive Bengaluru Ward Boundary and Arterial Map"
              >
                <defs>
                  <pattern id={`cityGrid-${department}`} width="36" height="36" patternUnits="userSpaceOnUse">
                    <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="960" height="560" fill={`url(#cityGrid-${department})`} />

                {/* Connected Inter-Locality Road Network Edges */}
                {showRoadNetwork &&
                  neighborEdges.map((edge, idx) => {
                    const pA = projectToSvg(edge.a.location.lat, edge.a.location.lng);
                    const pB = projectToSvg(edge.b.location.lat, edge.b.location.lng);
                    const stroke =
                      edge.severity === 'high'
                        ? '#e11d48'
                        : edge.severity === 'medium'
                        ? '#d97706'
                        : '#64748b';
                    return (
                      <line
                        key={`${edge.a.location.id}-${edge.b.location.id}-${idx}`}
                        x1={pA.x}
                        y1={pA.y}
                        x2={pB.x}
                        y2={pB.y}
                        stroke={stroke}
                        strokeWidth={edge.severity === 'high' ? 2.2 : 1.1}
                        strokeOpacity={edge.severity === 'low' ? 0.24 : 0.52}
                        strokeDasharray={department === 'electricity' ? '5 4' : undefined}
                      />
                    );
                  })}

                {/* Ward Boundary Hexagons */}
                {showWardBoundaries &&
                  snapshots.map((snap) => {
                    const sev = getSnapshotSeverity(snap, department);
                    const colors = severityPinColors(sev);
                    const isSelected = activeSnap?.location.id === snap.location.id;
                    const ptsStr = buildWardBoundaryPolygon(snap.location.lat, snap.location.lng, 0.0125)
                      .map((p) => {
                        const xy = projectToSvg(p.lat, p.lng);
                        return `${xy.x.toFixed(1)},${xy.y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={`ward-${snap.location.id}`}
                        points={ptsStr}
                        fill={isSelected ? '#2563eb' : colors.ring}
                        fillOpacity={isSelected ? 0.22 : 0.08}
                        stroke={isSelected ? '#2563eb' : colors.ring}
                        strokeWidth={isSelected ? 2 : 0.85}
                        strokeOpacity={isSelected ? 0.95 : 0.42}
                        onClick={() => handleSelectLocality(snap.location.id)}
                        className="cursor-pointer transition-opacity"
                      />
                    );
                  })}

                {/* All Locality Nodes */}
                {snapshots.map((snap) => {
                  const { x, y } = projectToSvg(snap.location.lat, snap.location.lng);
                  const sev = getSnapshotSeverity(snap, department);
                  const colors = severityPinColors(sev);
                  const isSelected = activeSnap?.location.id === snap.location.id;
                  const hasSim = snap.activeIncidents.some((i) => i.provenance === 'simulated');
                  return (
                    <g
                      key={snap.location.id}
                      onClick={() => handleSelectLocality(snap.location.id)}
                      className="cursor-pointer"
                    >
                      {(isSelected || sev === 'high' || hasSim) && (
                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? 13 : 9.5}
                          fill={isSelected ? '#2563eb' : colors.ring}
                          fillOpacity={isSelected ? 0.24 : 0.16}
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 6.2 : sev === 'high' ? 4.9 : 3.9}
                        fill={isSelected ? '#2563eb' : colors.bg}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x={x + 7}
                        y={y + 3}
                        fill={isSelected ? '#1d4ed8' : '#0f172a'}
                        fontSize={isSelected ? '10.5' : '8.2'}
                        fontWeight={isSelected ? '700' : '600'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {snap.location.name}
                      </text>
                    </g>
                  );
                })}

                {userLocation && (() => {
                  const { x, y } = projectToSvg(userLocation.lat, userLocation.lng);
                  return (
                    <g>
                      <circle cx={x} cy={y} r="15" fill="#06b6d4" fillOpacity="0.22" stroke="#0891b2" strokeWidth="1.5">
                        <animate attributeName="r" values="10;20;10" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <circle cx={x} cy={y} r="6" fill="#06b6d4" stroke="#ffffff" strokeWidth="2" />
                      <text x={x + 10} y={y - 5} fill="#0e7490" fontSize="10.5" fontWeight="700">
                        YOU
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>
          )}

          {/* Legend Strip (Bottom Left) */}
          <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-sm text-[11px] text-slate-700">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              {legendLabels.low}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              {legendLabels.medium}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              {legendLabels.high}
            </span>
            {userLocation && (
              <span className="flex items-center gap-1.5 font-semibold text-cyan-700">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                My Location
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Location Inspector Panel (Right 4 Cols) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4">
        {activeSnap && inspectorMetrics ? (
          <>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[11px] font-mono font-semibold text-blue-600 uppercase">
                    {activeSnap.location.wardNumber} · {activeSnap.location.bbmpZone} Zone
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5 leading-snug">
                    {activeSnap.location.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[260px]">
                    {inspectorMetrics.asset}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold uppercase shrink-0 ${
                    severityPinColors(activeSeverity).badge
                  }`}
                >
                  {activeSeverity === 'high'
                    ? 'High Risk'
                    : activeSeverity === 'medium'
                    ? 'Elevated'
                    : 'Nominal'}
                </span>
              </div>

              {activeSnap.crossSectorImpacts.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      {activeSnap.crossSectorImpacts.length} Cross-Sector Cascade Link(s)
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      {activeSnap.crossSectorImpacts[0].reason}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[11px] text-slate-500 block">
                    {inspectorMetrics.m1Label}
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-900 mt-0.5 block">
                    {inspectorMetrics.m1Val}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[11px] text-slate-500 block">
                    {inspectorMetrics.m2Label}
                  </span>
                  <span className="font-mono text-sm font-bold text-blue-700 mt-0.5 block">
                    {inspectorMetrics.m2Val}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-mono">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                  <span className="text-slate-500 block">Water</span>
                  <span className="font-bold text-slate-900">{activeSnap.water.drainLoadPct}%</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                  <span className="text-slate-500 block">Grid</span>
                  <span className="font-bold text-slate-900">
                    {activeSnap.electricity.outageActive ? 'OUT' : `${activeSnap.electricity.gridLoadPct}%`}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                  <span className="text-slate-500 block">Speed</span>
                  <span className="font-bold text-slate-900">{activeSnap.traffic.avgSpeedKmh}k/h</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                  <span className="text-slate-500 block">Waste</span>
                  <span className="font-bold text-slate-900">{activeSnap.waste.collectionPct}%</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenLocationDashboard(activeSnap.location.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open {activeSnap.location.name} Location Dashboard</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Searchable Quick List of All Bengaluru Localities */}
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <LocateFixed className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  All {snapshots.length} Bengaluru Locations:
                </span>
                <input
                  type="text"
                  value={localFilter}
                  onChange={(e) => setLocalFilter(e.target.value)}
                  placeholder="Filter area..."
                  aria-label="Filter map locality list"
                  className="w-32 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-800 focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                {filteredInspectorList.map((snap) => {
                  const isActive = snap.location.id === activeSnap.location.id;
                  const sev = getSnapshotSeverity(snap, department);
                  return (
                    <button
                      key={snap.location.id}
                      type="button"
                      onClick={() => handleSelectLocality(snap.location.id)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isActive ? 'bg-white' : severityPinColors(sev).dot
                        }`}
                      />
                      {snap.location.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
