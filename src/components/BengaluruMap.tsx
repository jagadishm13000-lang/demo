import { useCallback, useEffect, useRef, useState } from 'react';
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
import { InfrastructureNode } from '../types/city.ts';
import { LocationUrbanSnapshot } from '../data/bengaluruCityLocations.ts';

export interface TrackedLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

export interface SearchedPlaceResult {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface PlaceSuggestionItem {
  id: string;
  primaryText: string;
  secondaryText: string;
  onSelect: () => Promise<void>;
}

export interface MapFocusPoint {
  lat: number;
  lng: number;
  zoom?: number;
  ts: number;
}

interface BengaluruMapProps {
  apiKey: string;
  nodes: InfrastructureNode[];
  selectedNode: InfrastructureNode | null;
  onSelectNode: (node: InfrastructureNode) => void;
  quotaExceeded: boolean;
  userLocation?: TrackedLocation | null;
  searchedPlace?: SearchedPlaceResult | null;
  focusPoint?: MapFocusPoint | null;
  placesQuery?: string;
  placesSearchActive?: boolean;
  onPlacesSuggestions?: (items: PlaceSuggestionItem[]) => void;
  onPlaceResolved?: (place: SearchedPlaceResult) => void;
  onPlacesLoadingChange?: (loading: boolean) => void;
  wardLocations?: LocationUrbanSnapshot[];
  showAllWards?: boolean;
  selectedWard?: LocationUrbanSnapshot | null;
  onSelectWard?: (ward: LocationUrbanSnapshot) => void;
  onInspectWardDashboard?: (wardId: string) => void;
}

const BENGALURU_CENTER = { lat: 12.955, lng: 77.62 };

function getSectorColors(status: InfrastructureNode['status']) {
  if (status === 'critical') {
    return { bg: '#ef4444', border: '#991b1b', glyph: '#ffffff' };
  }
  if (status === 'moderate') {
    return { bg: '#f59e0b', border: '#92400e', glyph: '#0f172a' };
  }
  return { bg: '#06b6d4', border: '#155e75', glyph: '#0f172a' };
}

function getWardColors(status: LocationUrbanSnapshot['overallStatus']) {
  if (status === 'Critical') {
    return { bg: '#dc2626', border: '#7f1d1d', glyph: '#ffffff' };
  }
  if (status === 'Elevated') {
    return { bg: '#d97706', border: '#78350f', glyph: '#ffffff' };
  }
  return { bg: '#10b981', border: '#065f46', glyph: '#ffffff' };
}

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

function PlacesAutocompleteBridge({
  query,
  active,
  onSuggestions,
  onPlaceResolved,
  onLoadingChange,
}: {
  query: string;
  active: boolean;
  onSuggestions?: (items: PlaceSuggestionItem[]) => void;
  onPlaceResolved?: (place: SearchedPlaceResult) => void;
  onLoadingChange?: (loading: boolean) => void;
}) {
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryLike | null;
  const sessionTokenRef = useRef<unknown>(null);
  const onSuggestionsRef = useRef(onSuggestions);
  const onPlaceResolvedRef = useRef(onPlaceResolved);
  const onLoadingChangeRef = useRef(onLoadingChange);
  const hasSuggestionsRef = useRef(false);

  onSuggestionsRef.current = onSuggestions;
  onPlaceResolvedRef.current = onPlaceResolved;
  onLoadingChangeRef.current = onLoadingChange;

  const clearSuggestions = useCallback(() => {
    if (hasSuggestionsRef.current) {
      hasSuggestionsRef.current = false;
      onSuggestionsRef.current?.([]);
    }
  }, []);

  useEffect(() => {
    if (!active || !placesLib) {
      clearSuggestions();
      onLoadingChangeRef.current?.(false);
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      clearSuggestions();
      onLoadingChangeRef.current?.(false);
      return;
    }

    let cancelled = false;
    onLoadingChangeRef.current?.(true);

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
              radius: 38000,
            },
          });

        if (cancelled) return;

        const mapped: PlaceSuggestionItem[] = (res.suggestions || [])
          .filter((s) => Boolean(s.placePrediction))
          .slice(0, 6)
          .map((s, index) => {
            const pred = s.placePrediction!;
            const primaryText =
              pred.mainText?.text || pred.text?.text || 'Bengaluru Location';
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
                      address: place.formattedAddress || secondaryText || 'Bengaluru, Karnataka',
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
      } finally {
        if (!cancelled) {
          onLoadingChangeRef.current?.(false);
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

function MapCameraController({ focusPoint }: { focusPoint?: MapFocusPoint | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !focusPoint) return;
    map.panTo({ lat: focusPoint.lat, lng: focusPoint.lng });
    if (focusPoint.zoom) {
      map.setZoom(focusPoint.zoom);
    }
  }, [map, focusPoint]);

  return null;
}

function NodeAdvancedMarker({
  node,
  isSelected,
  onSelect,
}: {
  node: InfrastructureNode;
  isSelected: boolean;
  onSelect: (node: InfrastructureNode, marker: AdvancedMarkerInstance) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = getSectorColors(node.status);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: node.lat, lng: node.lng }}
      zIndex={isSelected ? 1000 : node.status === 'critical' ? 500 : 100}
      onClick={() => {
        if (marker) {
          onSelect(node, marker);
        }
      }}
      title={`${node.name} (${node.sector})`}
    >
      <Pin
        background={isSelected ? '#2563eb' : colors.bg}
        borderColor={isSelected ? '#93c5fd' : colors.border}
        glyphColor={isSelected ? '#ffffff' : colors.glyph}
        scale={isSelected ? 1.2 : 1}
      />
    </AdvancedMarker>
  );
}

function WardAdvancedMarker({
  ward,
  isSelected,
  onSelect,
}: {
  ward: LocationUrbanSnapshot;
  isSelected: boolean;
  onSelect: (ward: LocationUrbanSnapshot, marker: AdvancedMarkerInstance) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = getWardColors(ward.overallStatus);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: ward.location.lat, lng: ward.location.lng }}
      zIndex={isSelected ? 950 : ward.overallStatus === 'Critical' ? 350 : 60}
      onClick={() => {
        if (marker) {
          onSelect(ward, marker);
        }
      }}
      title={`${ward.location.name} (${ward.location.wardNumber} · ${ward.location.bbmpZone})`}
    >
      <Pin
        background={isSelected ? '#1d4ed8' : colors.bg}
        borderColor={isSelected ? '#bfdbfe' : colors.border}
        glyphColor={colors.glyph}
        scale={isSelected ? 1.05 : 0.72}
      />
    </AdvancedMarker>
  );
}

function GoogleMapInner({
  nodes,
  selectedNode,
  onSelectNode,
  onFallbackNeeded,
  userLocation,
  searchedPlace,
  focusPoint,
  wardLocations = [],
  showAllWards = true,
  selectedWard,
  onSelectWard,
  onInspectWardDashboard,
}: {
  nodes: InfrastructureNode[];
  selectedNode: InfrastructureNode | null;
  onSelectNode: (node: InfrastructureNode) => void;
  onFallbackNeeded: () => void;
  userLocation?: TrackedLocation | null;
  searchedPlace?: SearchedPlaceResult | null;
  focusPoint?: MapFocusPoint | null;
  wardLocations?: LocationUrbanSnapshot[];
  showAllWards?: boolean;
  selectedWard?: LocationUrbanSnapshot | null;
  onSelectWard?: (ward: LocationUrbanSnapshot) => void;
  onInspectWardDashboard?: (wardId: string) => void;
}) {
  const status = useApiLoadingStatus();
  const [activeMarker, setActiveMarker] =
    useState<AdvancedMarkerInstance | null>(null);
  const [infoMode, setInfoMode] = useState<'node' | 'ward' | null>(null);
  const [activeWard, setActiveWard] = useState<LocationUrbanSnapshot | null>(null);

  useEffect(() => {
    if (
      status === APILoadingStatus.FAILED ||
      status === APILoadingStatus.AUTH_FAILURE
    ) {
      onFallbackNeeded();
    }
  }, [status, onFallbackNeeded]);

  const handleMarkerClick = useCallback(
    (node: InfrastructureNode, marker: AdvancedMarkerInstance) => {
      onSelectNode(node);
      setActiveMarker(marker);
      setInfoMode('node');
    },
    [onSelectNode]
  );

  const handleWardMarkerClick = useCallback(
    (ward: LocationUrbanSnapshot, marker: AdvancedMarkerInstance) => {
      onSelectWard?.(ward);
      setActiveWard(ward);
      setActiveMarker(marker);
      setInfoMode('ward');
    },
    [onSelectWard]
  );

  const inspectedWard = activeWard ?? selectedWard ?? null;

  return (
    <div className="relative w-full h-[460px] md:h-[520px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={BENGALURU_CENTER}
        defaultZoom={11.5}
        colorScheme="LIGHT"
        gestureHandling="cooperative"
        disableDefaultUI={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraController focusPoint={focusPoint} />

        {showAllWards &&
          wardLocations.map((ward) => (
            <WardAdvancedMarker
              key={`ward-${ward.location.id}`}
              ward={ward}
              isSelected={selectedWard?.location.id === ward.location.id}
              onSelect={handleWardMarkerClick}
            />
          ))}

        {nodes.map((node) => (
          <NodeAdvancedMarker
            key={node.code}
            node={node}
            isSelected={selectedNode?.code === node.code}
            onSelect={handleMarkerClick}
          />
        ))}

        {searchedPlace && (
          <AdvancedMarker
            position={{ lat: searchedPlace.lat, lng: searchedPlace.lng }}
            zIndex={1100}
            title={searchedPlace.name}
          >
            <Pin
              background="#8b5cf6"
              borderColor="#ede9fe"
              glyphColor="#ffffff"
              scale={1.15}
            />
          </AdvancedMarker>
        )}

        {userLocation && (
          <AdvancedMarker
            position={{ lat: userLocation.lat, lng: userLocation.lng }}
            zIndex={1250}
            title="Your Tracked Location"
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute w-8 h-8 rounded-full bg-cyan-400/35 animate-ping" />
              <span className="relative w-4 h-4 rounded-full bg-cyan-400 border-2 border-white shadow-lg shadow-cyan-500/60" />
            </div>
          </AdvancedMarker>
        )}

        {infoMode === 'node' && activeMarker && selectedNode && (
          <InfoWindow
            anchor={activeMarker}
            pixelOffset={[0, -4]}
            onCloseClick={() => setInfoMode(null)}
          >
            <div className="min-w-[210px] max-w-[260px] p-1 text-slate-900">
              <p className="text-[11px] font-mono text-slate-500">
                {selectedNode.code} · {selectedNode.sector.toUpperCase()}
              </p>
              <p className="font-semibold text-sm text-slate-900 mt-0.5">
                {selectedNode.name}
              </p>
              <p className="text-xs text-slate-600 mt-1">{selectedNode.zone}</p>
              <p className="text-xs font-medium text-slate-800 mt-1.5">
                {selectedNode.metricLabel}: {selectedNode.metricValue}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Demonstration Telemetry
              </p>
            </div>
          </InfoWindow>
        )}

        {infoMode === 'ward' && activeMarker && inspectedWard && (
          <InfoWindow
            anchor={activeMarker}
            pixelOffset={[0, -4]}
            onCloseClick={() => setInfoMode(null)}
          >
            <div className="min-w-[225px] max-w-[270px] p-1 text-slate-900 space-y-1.5">
              <p className="text-[11px] font-mono text-slate-500">
                {inspectedWard.location.wardNumber} · {inspectedWard.location.bbmpZone} Zone
              </p>
              <p className="font-semibold text-sm text-slate-900">
                {inspectedWard.location.name}
              </p>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
                <div className="px-2 py-1 rounded bg-slate-100">
                  <span className="text-slate-500">Water: </span>
                  <span className="font-semibold text-slate-800">{inspectedWard.water.status}</span>
                </div>
                <div className="px-2 py-1 rounded bg-slate-100">
                  <span className="text-slate-500">Grid: </span>
                  <span className="font-semibold text-slate-800">{inspectedWard.electricity.gridLoadPct}%</span>
                </div>
                <div className="px-2 py-1 rounded bg-slate-100">
                  <span className="text-slate-500">Traffic: </span>
                  <span className="font-semibold text-slate-800">{inspectedWard.traffic.avgSpeedKmh} km/h</span>
                </div>
                <div className="px-2 py-1 rounded bg-slate-100">
                  <span className="text-slate-500">Waste: </span>
                  <span className="font-semibold text-slate-800">{inspectedWard.waste.collectionPct}%</span>
                </div>
              </div>
              {onInspectWardDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    onInspectWardDashboard(inspectedWard.location.id);
                    setInfoMode(null);
                  }}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Open Ward Dashboard →
                </button>
              )}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

function InteractiveBengaluruSchematic({
  nodes,
  selectedNode,
  onSelectNode,
  userLocation,
  searchedPlace,
  wardLocations = [],
  showAllWards = true,
  selectedWard,
  onSelectWard,
}: {
  nodes: InfrastructureNode[];
  selectedNode: InfrastructureNode | null;
  onSelectNode: (node: InfrastructureNode) => void;
  userLocation?: TrackedLocation | null;
  searchedPlace?: SearchedPlaceResult | null;
  wardLocations?: LocationUrbanSnapshot[];
  showAllWards?: boolean;
  selectedWard?: LocationUrbanSnapshot | null;
  onSelectWard?: (ward: LocationUrbanSnapshot) => void;
}) {
  const minLat = 12.82;
  const maxLat = 13.07;
  const minLng = 77.51;
  const maxLng = 77.75;

  const project = (lat: number, lng: number) => {
    const x = ((lng - minLng) / (maxLng - minLng)) * 680 + 40;
    const y = 440 - ((lat - minLat) / (maxLat - minLat)) * 390;
    return { x: Math.max(36, Math.min(724, x)), y: Math.max(36, Math.min(444, y)) };
  };

  return (
    <div className="relative w-full h-[460px] md:h-[520px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm">
      <svg
        viewBox="0 0 760 480"
        className="w-full h-full"
        role="img"
        aria-label="Interactive Bengaluru infrastructure schematic map"
      >
        <defs>
          <pattern id="blrGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="rgba(37,99,235,0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="760" height="480" fill="url(#blrGrid)" />

        <ellipse
          cx="380"
          cy="225"
          rx="235"
          ry="145"
          fill="none"
          stroke="rgba(37,99,235,0.28)"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <path
          d="M 110 215 L 670 215 M 370 40 L 390 445 M 190 95 L 575 375"
          stroke="rgba(100,116,139,0.25)"
          strokeWidth="1.5"
        />

        <text x="360" y="62" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono, monospace">
          HEBBAL · NORTH
        </text>
        <text x="580" y="205" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono, monospace">
          WHITEFIELD
        </text>
        <text x="370" y="340" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono, monospace">
          SILK BOARD · ORR
        </text>
        <text x="415" y="440" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono, monospace">
          ELECTRONIC CITY
        </text>

        {showAllWards &&
          wardLocations.map((ward) => {
            const { x, y } = project(ward.location.lat, ward.location.lng);
            const isSel = selectedWard?.location.id === ward.location.id;
            const colors = getWardColors(ward.overallStatus);
            return (
              <g
                key={`ward-svg-${ward.location.id}`}
                onClick={() => onSelectWard?.(ward)}
                className="cursor-pointer"
              >
                <title>{`${ward.location.name} (${ward.location.wardNumber})`}</title>
                <circle
                  cx={x}
                  cy={y}
                  r={isSel ? 7 : 4.2}
                  fill={isSel ? '#1d4ed8' : colors.bg}
                  fillOpacity={0.85}
                  stroke="#ffffff"
                  strokeWidth={isSel ? 1.8 : 1}
                />
              </g>
            );
          })}

        {nodes.map((node) => {
          const { x, y } = project(node.lat, node.lng);
          const isSelected = selectedNode?.code === node.code;
          const colors = getSectorColors(node.status);

          return (
            <g
              key={node.code}
              onClick={() => onSelectNode(node)}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle
                  cx={x}
                  cy={y}
                  r="18"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1.8"
                  opacity="0.9"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 9 : 7}
                fill={isSelected ? '#2563eb' : colors.bg}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={x + 12}
                y={y + 4}
                fill={isSelected ? '#0f172a' : '#334155'}
                fontSize="11"
                fontWeight={isSelected ? '600' : '500'}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {node.zone.split('·')[0].trim()}
              </text>
            </g>
          );
        })}

        {searchedPlace && (() => {
          const { x, y } = project(searchedPlace.lat, searchedPlace.lng);
          return (
            <g>
              <circle cx={x} cy={y} r="14" fill="#7c3aed" fillOpacity="0.18" stroke="#7c3aed" strokeWidth="1.5" />
              <circle cx={x} cy={y} r="6" fill="#7c3aed" stroke="#ffffff" strokeWidth="2" />
              <text x={x + 12} y={y + 4} fill="#5b21b6" fontSize="11" fontWeight="600">
                {searchedPlace.name}
              </text>
            </g>
          );
        })()}

        {userLocation && (() => {
          const { x, y } = project(userLocation.lat, userLocation.lng);
          return (
            <g>
              <circle cx={x} cy={y} r="16" fill="#0284c7" fillOpacity="0.18" stroke="#0284c7" strokeWidth="1.5">
                <animate attributeName="r" values="10;20;10" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle cx={x} cy={y} r="6.5" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
              <text x={x + 12} y={y - 6} fill="#0369a1" fontSize="11" fontWeight="700">
                YOU
              </text>
            </g>
          );
        })()}
      </svg>

      <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 border border-slate-200 shadow-sm text-xs text-slate-700">
        Bengaluru Schematic Geo-View · Click any marker to inspect node telemetry
      </div>
    </div>
  );
}

export function BengaluruMap({
  apiKey,
  nodes,
  selectedNode,
  onSelectNode,
  quotaExceeded,
  userLocation,
  searchedPlace,
  focusPoint,
  placesQuery = '',
  placesSearchActive = false,
  onPlacesSuggestions,
  onPlaceResolved,
  onPlacesLoadingChange,
  wardLocations = [],
  showAllWards = true,
  selectedWard = null,
  onSelectWard,
  onInspectWardDashboard,
}: BengaluruMapProps) {
  const [useFallback, setUseFallback] = useState(false);

  const handleFallback = useCallback(() => {
    setUseFallback(true);
  }, []);

  if (!apiKey || quotaExceeded || useFallback) {
    return (
      <InteractiveBengaluruSchematic
        nodes={nodes}
        selectedNode={selectedNode}
        onSelectNode={onSelectNode}
        userLocation={userLocation}
        searchedPlace={searchedPlace}
        wardLocations={wardLocations}
        showAllWards={showAllWards}
        selectedWard={selectedWard}
        onSelectWard={onSelectWard}
      />
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker', 'places']}
      language="en"
      region="IN"
    >
      <PlacesAutocompleteBridge
        query={placesQuery}
        active={placesSearchActive}
        onSuggestions={onPlacesSuggestions}
        onPlaceResolved={onPlaceResolved}
        onLoadingChange={onPlacesLoadingChange}
      />
      <GoogleMapInner
        nodes={nodes}
        selectedNode={selectedNode}
        onSelectNode={onSelectNode}
        onFallbackNeeded={handleFallback}
        userLocation={userLocation}
        searchedPlace={searchedPlace}
        focusPoint={focusPoint}
        wardLocations={wardLocations}
        showAllWards={showAllWards}
        selectedWard={selectedWard}
        onSelectWard={onSelectWard}
        onInspectWardDashboard={onInspectWardDashboard}
      />
    </APIProvider>
  );
}
