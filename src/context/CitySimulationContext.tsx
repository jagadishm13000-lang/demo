import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  BengaluruLocationRecord,
  CityIncidentRecord,
  computeLocationUrbanSnapshot,
  IncidentSeverity,
  INITIAL_BENGALURU_LOCATIONS,
  INITIAL_CITY_INCIDENTS,
  LocationUrbanSnapshot,
  SectorCategory,
} from '../data/bengaluruCityLocations.ts';

export type RainfallLevel = 'normal' | 'heavy' | 'cloudburst';
export type TimeHorizon = 'live' | '6h' | '24h' | '7d';

export type BengaluruLocality = string;
export type OutageZone = string | null;

export interface CascadeAlertBanner {
  id: string;
  locationId: string;
  locationName: string;
  sourceSector: SectorCategory;
  targetSectors: SectorCategory[];
  severity: 'critical' | 'warning';
  provenance: 'simulated' | 'reported' | 'confirmed';
  title: string;
  summary: string;
}

export interface SimulateIncidentInput {
  locationId: string;
  category: SectorCategory;
  incidentType?: string;
  severity: IncidentSeverity;
  durationHours: number;
  customTitle?: string;
}

const CUSTOM_LOCS_STORAGE_KEY = 'urbansync_custom_bengaluru_locations_v1';

interface CitySimulationContextValue {
  // Expandable Bengaluru Location Database (36+ core + dynamic custom)
  locations: BengaluruLocationRecord[];
  addCustomLocation: (loc: BengaluruLocationRecord) => void;
  locationSnapshots: LocationUrbanSnapshot[];
  snapshotById: Record<string, LocationUrbanSnapshot>;

  // City-Wide Incidents & Simulator
  incidents: CityIncidentRecord[];
  simulateIncident: (input: SimulateIncidentInput) => CityIncidentRecord;
  removeIncident: (incidentId: string) => void;
  clearSimulatedIncidents: () => void;

  // Quick Department Toggles (synced with city-wide simulated incidents)
  rainfallLevel: RainfallLevel;
  setRainfallLevel: (level: RainfallLevel) => void;
  powerOutageZone: OutageZone;
  setPowerOutageZone: (zone: OutageZone) => void;
  trafficBottleneckActive: boolean;
  setTrafficBottleneckActive: (active: boolean) => void;
  wasteSurgeActive: boolean;
  setWasteSurgeActive: (active: boolean) => void;

  // Selection, Search & Modals
  selectedLocality: BengaluruLocality;
  setSelectedLocality: (loc: BengaluruLocality) => void;
  selectedLocationId: string | null;
  setSelectedLocationId: (id: string | null) => void;
  locationDashboardId: string | null;
  openLocationDashboard: (locationId: string) => void;
  closeLocationDashboard: () => void;
  addLocationModalOpen: boolean;
  setAddLocationModalOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  timeHorizon: TimeHorizon;
  setTimeHorizon: (horizon: TimeHorizon) => void;

  // Dispatch Queue & Cascades
  dispatchedActionIds: string[];
  toggleActionDispatch: (id: string) => void;
  resetAllSimulations: () => void;
  activeCascadeAlerts: CascadeAlertBanner[];
  hasActiveSimulation: boolean;
}

const CitySimulationContext = createContext<CitySimulationContextValue | undefined>(undefined);

const CATEGORY_TARGETS: Record<SectorCategory, SectorCategory[]> = {
  water: ['traffic', 'waste'],
  electricity: ['traffic', 'water'],
  traffic: ['waste', 'water'],
  waste: ['water', 'traffic'],
};

export function CitySimulationProvider({ children }: { children: ReactNode }) {
  const [customLocations, setCustomLocations] = useState<BengaluruLocationRecord[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_LOCS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_LOCS_STORAGE_KEY, JSON.stringify(customLocations));
    } catch {
      // Ignore storage error
    }
  }, [customLocations]);

  const locations = useMemo<BengaluruLocationRecord[]>(
    () => [...INITIAL_BENGALURU_LOCATIONS, ...customLocations],
    [customLocations]
  );

  const [incidents, setIncidents] = useState<CityIncidentRecord[]>(INITIAL_CITY_INCIDENTS);

  const [rainfallLevel, setRainfallLevelState] = useState<RainfallLevel>('normal');
  const [powerOutageZone, setPowerOutageZoneState] = useState<OutageZone>(null);
  const [trafficBottleneckActive, setTrafficBottleneckActiveState] = useState(false);
  const [wasteSurgeActive, setWasteSurgeActiveState] = useState(false);

  const [selectedLocality, setSelectedLocalityState] = useState<BengaluruLocality>('All Bengaluru');
  const [selectedLocationId, setSelectedLocationIdState] = useState<string | null>(null);
  const [locationDashboardId, setLocationDashboardId] = useState<string | null>(null);
  const [addLocationModalOpen, setAddLocationModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [timeHorizon, setTimeHorizon] = useState<TimeHorizon>('live');
  const [dispatchedActionIds, setDispatchedActionIds] = useState<string[]>([]);

  // Synchronize selectedLocality string <-> selectedLocationId cleanly
  const setSelectedLocality = useCallback(
    (locName: BengaluruLocality) => {
      setSelectedLocalityState(locName);
      if (!locName || locName === 'All Bengaluru') {
        setSelectedLocationIdState(null);
      } else {
        const match = locations.find(
          (l) => l.name.toLowerCase() === locName.toLowerCase() || l.id === locName
        );
        if (match) {
          setSelectedLocationIdState(match.id);
        }
      }
    },
    [locations]
  );

  const setSelectedLocationId = useCallback(
    (id: string | null) => {
      setSelectedLocationIdState(id);
      if (!id) {
        setSelectedLocalityState('All Bengaluru');
      } else {
        const match = locations.find((l) => l.id === id);
        if (match) {
          setSelectedLocalityState(match.name);
        }
      }
    },
    [locations]
  );

  const openLocationDashboard = useCallback(
    (locationId: string) => {
      setSelectedLocationId(locationId);
      setLocationDashboardId(locationId);
    },
    [setSelectedLocationId]
  );

  const closeLocationDashboard = useCallback(() => {
    setLocationDashboardId(null);
  }, []);

  const addCustomLocation = useCallback(
    (newLoc: BengaluruLocationRecord) => {
      setCustomLocations((prev) => {
        const filtered = prev.filter((l) => l.id !== newLoc.id);
        return [...filtered, { ...newLoc, isCustom: true }];
      });
      setSelectedLocationIdState(newLoc.id);
      setSelectedLocalityState(newLoc.name);
      setLocationDashboardId(newLoc.id);
    },
    []
  );

  const simulateIncident = useCallback(
    (input: SimulateIncidentInput): CityIncidentRecord => {
      const targetLoc = locations.find((l) => l.id === input.locationId);
      const locName = targetLoc?.name || input.locationId;
      const sevLabel =
        input.severity === 'critical'
          ? 'Critical'
          : input.severity === 'high'
          ? 'High'
          : input.severity === 'low'
          ? 'Low'
          : 'Moderate';

      const typeLabel = input.incidentType ? `${input.incidentType}` : null;

      const defaultTitles: Record<SectorCategory, string> = {
        water: `Simulated ${sevLabel} ${typeLabel || 'Waterlogging / Heavy Rainfall'} in ${locName}`,
        electricity: `Simulated ${sevLabel} ${typeLabel || 'Power Failure / Feeder Outage'} in ${locName}`,
        traffic: `Simulated ${sevLabel} ${typeLabel || 'Traffic Congestion / Bottleneck'} in ${locName}`,
        waste: `Simulated ${sevLabel} ${typeLabel || 'Waste Accumulation / Overflow'} in ${locName}`,
      };

      const defaultDescs: Record<SectorCategory, string> = {
        water: `Scenario (${typeLabel || 'Waterlogging'}) active for ${input.durationHours}h: storm runoff impacting ${targetLoc?.infrastructure.waterAsset || 'ward drains'} and spillover corridors.`,
        electricity: `Scenario (${typeLabel || 'Power Failure'}) active for ${input.durationHours}h: feeder interruption at ${targetLoc?.infrastructure.electricitySubstation || 'local substation'} affecting signals & pumps.`,
        traffic: `Scenario (${typeLabel || 'Traffic Congestion'}) active for ${input.durationHours}h: heavy bottleneck along ${targetLoc?.infrastructure.trafficCorridor || 'primary arterial'} delaying transit & compactors.`,
        waste: `Scenario (${typeLabel || 'Waste Accumulation'}) active for ${input.durationHours}h: bin saturation at ${targetLoc?.infrastructure.wasteHub || 'ward transfer hub'} elevating stormwater grate clogging.`,
      };

      const newInc: CityIncidentRecord = {
        id: `sim-${input.category}-${input.locationId}-${Date.now()}`,
        locationId: input.locationId,
        category: input.category,
        incidentType: input.incidentType,
        severity: input.severity,
        durationHours: input.durationHours,
        provenance: 'simulated',
        title: input.customTitle || defaultTitles[input.category],
        description: defaultDescs[input.category],
        createdAt: `Simulated · ${input.durationHours}h Window`,
      };

      setIncidents((prev) => [newInc, ...prev]);
      setSelectedLocationId(input.locationId);
      return newInc;
    },
    [locations, setSelectedLocationId]
  );

  const removeIncident = useCallback((incidentId: string) => {
    setIncidents((prev) => prev.filter((inc) => inc.id !== incidentId));
  }, []);

  const clearSimulatedIncidents = useCallback(() => {
    setIncidents((prev) => prev.filter((inc) => inc.provenance !== 'simulated'));
    setRainfallLevelState('normal');
    setPowerOutageZoneState(null);
    setTrafficBottleneckActiveState(false);
    setWasteSurgeActiveState(false);
  }, []);

  // Quick-toggle handlers inside Department pages sync directly with city incidents
  const setRainfallLevel = useCallback((level: RainfallLevel) => {
    setRainfallLevelState(level);
    setIncidents((prev) => {
      const withoutQuickRain = prev.filter((i) => !i.id.startsWith('quick-rain-'));
      if (level === 'normal') return withoutQuickRain;
      const sev: IncidentSeverity = level === 'cloudburst' ? 'critical' : 'high';
      const rainTargets = ['silk-board', 'bellandur', 'koramangala'];
      const injected: CityIncidentRecord[] = rainTargets.map((locId) => ({
        id: `quick-rain-${locId}`,
        locationId: locId,
        category: 'water',
        severity: sev,
        durationHours: 6,
        provenance: 'simulated',
        title:
          level === 'cloudburst'
            ? 'Simulated Cloudburst Event (86 mm/hr)'
            : 'Simulated Heavy Rainfall Event (54 mm/hr)',
        description:
          'Simulated squall runoff escalating road waterlogging, slowing ORR traffic & increasing drain waste wash.',
        createdAt: 'Simulated · 6h Window',
      }));
      return [...injected, ...withoutQuickRain];
    });
  }, []);

  const setPowerOutageZone = useCallback(
    (zone: OutageZone) => {
      setPowerOutageZoneState(zone);
      setIncidents((prev) => {
        const withoutQuickOutage = prev.filter((i) => !i.id.startsWith('quick-outage-'));
        if (!zone) return withoutQuickOutage;
        const match = locations.find(
          (l) => l.name.toLowerCase() === zone.toLowerCase() || l.id === zone
        );
        const locId = match?.id || 'koramangala';
        return [
          {
            id: `quick-outage-${locId}`,
            locationId: locId,
            category: 'electricity',
            severity: 'critical',
            durationHours: 4,
            provenance: 'simulated',
            title: `Simulated 66kV Grid Outage in ${match?.name || zone}`,
            description:
              'Simulated BESCOM feeder interruption putting intersections in flashing mode & moving lift pumps onto DG backup.',
            createdAt: 'Simulated · 4h Window',
          },
          ...withoutQuickOutage,
        ];
      });
    },
    [locations]
  );

  const setTrafficBottleneckActive = useCallback((active: boolean) => {
    setTrafficBottleneckActiveState(active);
    setIncidents((prev) => {
      const withoutQuickTraffic = prev.filter((i) => !i.id.startsWith('quick-traffic-'));
      if (!active) return withoutQuickTraffic;
      return [
        {
          id: 'quick-traffic-silk-board',
          locationId: 'silk-board',
          category: 'traffic',
          severity: 'critical',
          durationHours: 4,
          provenance: 'simulated',
          title: 'Simulated Peak Corridor Bottleneck (Silk Board – ORR)',
          description:
            'Severe arterial gridlock slowing BMTC buses and delaying BBMP solid-waste compactor routes.',
          createdAt: 'Simulated · 4h Window',
        },
        ...withoutQuickTraffic,
      ];
    });
  }, []);

  const setWasteSurgeActive = useCallback((active: boolean) => {
    setWasteSurgeActiveState(active);
    setIncidents((prev) => {
      const withoutQuickWaste = prev.filter((i) => !i.id.startsWith('quick-waste-'));
      if (!active) return withoutQuickWaste;
      return [
        {
          id: 'quick-waste-bellandur',
          locationId: 'bellandur',
          category: 'waste',
          severity: 'critical',
          durationHours: 8,
          provenance: 'simulated',
          title: 'Simulated Solid Waste Overflow & Drain Blockage Surge',
          description:
            'Overflowing transfer bins obstructing storm grates along Bellandur & Koramangala (+28% flood risk).',
          createdAt: 'Simulated · 8h Window',
        },
        ...withoutQuickWaste,
      ];
    });
  }, []);

  const toggleActionDispatch = useCallback((id: string) => {
    setDispatchedActionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const resetAllSimulations = useCallback(() => {
    setIncidents(INITIAL_CITY_INCIDENTS);
    setRainfallLevelState('normal');
    setPowerOutageZoneState(null);
    setTrafficBottleneckActiveState(false);
    setWasteSurgeActiveState(false);
    setDispatchedActionIds([]);
  }, []);

  // Compute live 4-sector snapshots for ALL Bengaluru locations (36+ core + custom additions)
  const locationSnapshots = useMemo<LocationUrbanSnapshot[]>(() => {
    return locations.map((loc) => computeLocationUrbanSnapshot(loc, locations, incidents));
  }, [locations, incidents]);

  const snapshotById = useMemo<Record<string, LocationUrbanSnapshot>>(() => {
    const map: Record<string, LocationUrbanSnapshot> = {};
    locationSnapshots.forEach((snap) => {
      map[snap.location.id] = snap;
    });
    return map;
  }, [locationSnapshots]);

  const activeCascadeAlerts = useMemo<CascadeAlertBanner[]>(() => {
    const simulated = incidents.filter((inc) => inc.provenance === 'simulated');
    const seenKeys = new Set<string>();
    const list: CascadeAlertBanner[] = [];

    for (const inc of simulated) {
      const dedupKey = `${inc.category}-${inc.locationId}`;
      if (seenKeys.has(dedupKey)) continue;
      seenKeys.add(dedupKey);
      const loc = locations.find((l) => l.id === inc.locationId);
      const locName = loc?.name || inc.locationId;
      list.push({
        id: inc.id,
        locationId: inc.locationId,
        locationName: locName,
        sourceSector: inc.category,
        targetSectors: CATEGORY_TARGETS[inc.category],
        severity: inc.severity === 'critical' || inc.severity === 'high' ? 'critical' : 'warning',
        provenance: 'simulated',
        title: `${inc.title} (${loc?.wardNumber || 'BBMP'})`,
        summary: `${inc.description} Connected spillover active across neighboring corridors (${(loc?.neighbors || []).slice(0, 3).join(', ')}).`,
      });
    }
    return list;
  }, [incidents, locations]);

  const hasActiveSimulation = useMemo(
    () => incidents.some((inc) => inc.provenance === 'simulated'),
    [incidents]
  );

  return (
    <CitySimulationContext.Provider
      value={{
        locations,
        addCustomLocation,
        locationSnapshots,
        snapshotById,
        incidents,
        simulateIncident,
        removeIncident,
        clearSimulatedIncidents,
        rainfallLevel,
        setRainfallLevel,
        powerOutageZone,
        setPowerOutageZone,
        trafficBottleneckActive,
        setTrafficBottleneckActive,
        wasteSurgeActive,
        setWasteSurgeActive,
        selectedLocality,
        setSelectedLocality,
        selectedLocationId,
        setSelectedLocationId,
        locationDashboardId,
        openLocationDashboard,
        closeLocationDashboard,
        addLocationModalOpen,
        setAddLocationModalOpen,
        searchQuery,
        setSearchQuery,
        timeHorizon,
        setTimeHorizon,
        dispatchedActionIds,
        toggleActionDispatch,
        resetAllSimulations,
        activeCascadeAlerts,
        hasActiveSimulation,
      }}
    >
      {children}
    </CitySimulationContext.Provider>
  );
}

export function useCitySimulation() {
  const ctx = useContext(CitySimulationContext);
  if (!ctx) {
    throw new Error('useCitySimulation must be used inside CitySimulationProvider');
  }
  return ctx;
}
