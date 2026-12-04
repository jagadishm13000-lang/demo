export type CommandSectionId =
  | 'overview'
  | 'mobility'
  | 'public_transport'
  | 'infrastructure'
  | 'environment'
  | 'buildings'
  | 'energy'
  | 'water'
  | 'safety'
  | 'economy'
  | 'citizen'
  | 'ai_insights';

export type MapLayerId =
  | 'traffic'
  | 'public_transport'
  | 'infrastructure'
  | 'environment'
  | 'safety'
  | 'buildings';

export interface BengaluruLocation {
  id: string;
  name: string;
  shortName: string;
  zone: string;
  lat: number;
  lng: number;
  category: MapLayerId;
  status: 'Nominal' | 'Moderate' | 'Heavy' | 'Critical';
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetric: string;
  aqi: number;
  trafficLoad: number;
  energyLoadMw: number;
  buildingHeightM: number;
  timestamp: string;
  description: string;
  isDemo: boolean;
}

export interface TrafficCorridorSegment {
  id: string;
  name: string;
  corridor: string;
  congestionLevel: 'low' | 'moderate' | 'heavy' | 'severe';
  congestionPercent: number;
  avgSpeedKmh: number;
  delayMin: number;
  vehiclesPerHour: number;
  coords: [number, number][]; // [lng, lat]
  statusLabel: string;
  timestamp: string;
}

export interface MetroLineFeature {
  id: string;
  name: string;
  color: string;
  stationsCount: number;
  dailyRidership: string;
  headwayMin: number;
  coords: [number, number][];
}

export interface SidebarDomainSpec {
  id: CommandSectionId;
  label: string;
  shortDesc: string;
  defaultLayers: MapLayerId[];
  focusLocationId: string;
  kpis: { label: string; value: string; delta: string; tone: 'cyan' | 'emerald' | 'amber' | 'rose' }[];
  sourceNote: string;
}

export interface AiRecommendationItem {
  id: string;
  title: string;
  domain: string;
  priority: 'High' | 'Elevated' | 'Moderate';
  confidence: number;
  recommendedAction: string;
  reasoning: string;
  impacts: {
    congestionDelta: string;
    transitDelta: string;
    emissionsDelta: string;
  };
  targetLocationId: string;
  timestamp: string;
  isDemo: boolean;
}

export interface TickerNotification {
  id: string;
  time: string;
  category: 'Traffic' | 'Metro' | 'Power' | 'Water' | 'Environment' | 'Safety' | 'Infrastructure';
  severity: 'critical' | 'warning' | 'info' | 'nominal';
  message: string;
  locationId: string;
  details: string;
  source: 'PostgreSQL Live DB' | 'Simulated Telemetry';
}

export const BENGALURU_LOCATIONS: BengaluruLocation[] = [
  {
    id: 'mg-road',
    name: 'MG Road Central Spine',
    shortName: 'MG Road',
    zone: 'Central Business District',
    lat: 12.9756,
    lng: 77.6066,
    category: 'buildings',
    status: 'Nominal',
    primaryMetricLabel: 'Corridor Flow',
    primaryMetricValue: '31 km/h · 54% Load',
    secondaryMetric: 'Purple Line Interchange · 96% Civic Health',
    aqi: 39,
    trafficLoad: 54,
    energyLoadMw: 142,
    buildingHeightM: 92,
    timestamp: 'Synced 18s ago · Demo',
    description:
      'High-density commercial CBD anchored by MG Road Metro, Trinity civic ducts, and smart LED arterial corridors.',
    isDemo: true,
  },
  {
    id: 'indiranagar',
    name: 'Indiranagar 100ft Rd Grid',
    shortName: 'Indiranagar',
    zone: 'East Commercial Corridor',
    lat: 12.9784,
    lng: 77.6408,
    category: 'infrastructure',
    status: 'Nominal',
    primaryMetricLabel: '66kV Feeder Stability',
    primaryMetricValue: '99.4% Uptime · 61% Load',
    secondaryMetric: 'Underground Smart Utility Ducts Nominal',
    aqi: 38,
    trafficLoad: 62,
    energyLoadMw: 118,
    buildingHeightM: 64,
    timestamp: 'Synced 24s ago · Demo',
    description:
      'Mixed commercial & residential district with underground ring-main power redundancy and Purple Line Metro station.',
    isDemo: true,
  },
  {
    id: 'whitefield',
    name: 'Whitefield ITPL & Hoodi Hub',
    shortName: 'Whitefield',
    zone: 'East Tech Corridor',
    lat: 12.9698,
    lng: 77.7499,
    category: 'infrastructure',
    status: 'Moderate',
    primaryMetricLabel: '220kV Substation Load',
    primaryMetricValue: '184 MW / 225 MVA (82%)',
    secondaryMetric: 'Purple Line Kadugodi Terminal · +12 min road delay',
    aqi: 48,
    trafficLoad: 77,
    energyLoadMw: 184,
    buildingHeightM: 110,
    timestamp: 'Synced 14s ago · Demo',
    description:
      'Major eastern IT park cluster with elevated evening HVAC draw and active Metro-bus last-mile shuttles.',
    isDemo: true,
  },
  {
    id: 'electronic-city',
    name: 'Electronic City Phase I & II',
    shortName: 'Electronic City',
    zone: 'South Industrial & Tech Hub',
    lat: 12.8452,
    lng: 77.6602,
    category: 'infrastructure',
    status: 'Critical',
    primaryMetricLabel: 'Feeder B2 Load',
    primaryMetricValue: '89% Peak · Phase Watch',
    secondaryMetric: 'Hosur Elevated Toll · Yellow Line Trial Readiness',
    aqi: 52,
    trafficLoad: 79,
    energyLoadMw: 196,
    buildingHeightM: 88,
    timestamp: 'Synced 9s ago · Demo',
    description:
      'Southern tech campus complex linked via BETL elevated expressway and 220kV high-voltage industrial feeders.',
    isDemo: true,
  },
  {
    id: 'koramangala',
    name: 'Koramangala 4th Block & Sony Junction',
    shortName: 'Koramangala',
    zone: 'South-East Urban Core',
    lat: 12.9352,
    lng: 77.6245,
    category: 'safety',
    status: 'Critical',
    primaryMetricLabel: 'Water Trunk Pressure',
    primaryMetricValue: '1.8 bar (-38% drop)',
    secondaryMetric: '80ft Road Valve Inspection · Traffic Detour',
    aqi: 44,
    trafficLoad: 74,
    energyLoadMw: 131,
    buildingHeightM: 70,
    timestamp: 'Synced 11s ago · Demo',
    description:
      'Dense startup & residential neighborhood currently flagged for sub-surface acoustic leak sweep on 80ft Road.',
    isDemo: true,
  },
  {
    id: 'marathahalli',
    name: 'Marathahalli ORR Bridge',
    shortName: 'Marathahalli',
    zone: 'Outer Ring Road East',
    lat: 12.9592,
    lng: 77.6974,
    category: 'traffic',
    status: 'Critical',
    primaryMetricLabel: 'Corridor Saturation',
    primaryMetricValue: '88% Heavy · 15 km/h',
    secondaryMetric: '+18 min peak delay · Blue Line ORR construction',
    aqi: 56,
    trafficLoad: 88,
    energyLoadMw: 158,
    buildingHeightM: 82,
    timestamp: 'Synced 6s ago · Demo',
    description:
      'Critical eastbound ORR arterial choke point linking Kundalahalli, Old Airport Road, and Bellandur tech campuses.',
    isDemo: true,
  },
  {
    id: 'hebbal',
    name: 'Hebbal Flyover Interchange',
    shortName: 'Hebbal',
    zone: 'North Expressway Gateway',
    lat: 13.0358,
    lng: 77.597,
    category: 'traffic',
    status: 'Moderate',
    primaryMetricLabel: 'Airport Expressway Speed',
    primaryMetricValue: '31 km/h · 68% Load',
    secondaryMetric: 'NH-44 / ORR North Ramp · 11 min delay',
    aqi: 41,
    trafficLoad: 68,
    energyLoadMw: 124,
    buildingHeightM: 76,
    timestamp: 'Synced 20s ago · Demo',
    description:
      'Primary northern arterial interchange funneling Bellary Road airport traffic and Outer Ring Road loops.',
    isDemo: true,
  },
  {
    id: 'yelahanka',
    name: 'Yelahanka New Town & Airbase Zone',
    shortName: 'Yelahanka',
    zone: 'North Urban Growth Node',
    lat: 13.1007,
    lng: 77.5963,
    category: 'environment',
    status: 'Nominal',
    primaryMetricLabel: 'Air Quality Index',
    primaryMetricValue: '34 AQI · Good',
    secondaryMetric: 'Low PM2.5 (11.8 µg/m³) · Green Canopy Zone',
    aqi: 34,
    trafficLoad: 42,
    energyLoadMw: 94,
    buildingHeightM: 52,
    timestamp: 'Synced 29s ago · Demo',
    description:
      'Clean-air northern residential & institutional belt along the Airport Expressway with suburban rail access.',
    isDemo: true,
  },
  {
    id: 'jayanagar',
    name: 'Jayanagar 4th Block & Green Line',
    shortName: 'Jayanagar',
    zone: 'South Heritage Planned Zone',
    lat: 12.925,
    lng: 77.5938,
    category: 'environment',
    status: 'Nominal',
    primaryMetricLabel: 'Air Quality Index',
    primaryMetricValue: '36 AQI · Good',
    secondaryMetric: 'High Metro Accessibility · Tree-Canopy Cooling',
    aqi: 36,
    trafficLoad: 49,
    energyLoadMw: 102,
    buildingHeightM: 56,
    timestamp: 'Synced 22s ago · Demo',
    description:
      'Well-gridded southern civic zone featuring Green Line Metro connectivity, lower heat-island intensity, and steady water pressure.',
    isDemo: true,
  },
  {
    id: 'majestic',
    name: 'Majestic (Kempegowda Interchange)',
    shortName: 'Majestic',
    zone: 'Central Transit Nexus',
    lat: 12.9767,
    lng: 77.5713,
    category: 'public_transport',
    status: 'Moderate',
    primaryMetricLabel: 'Multi-Modal Footfall',
    primaryMetricValue: '412k Pax/Day · 94% On-Time',
    secondaryMetric: 'Metro Purple/Green Hub + KSR Rail + BMTC KBS',
    aqi: 47,
    trafficLoad: 71,
    energyLoadMw: 138,
    buildingHeightM: 74,
    timestamp: 'Synced 12s ago · Demo',
    description:
      'Bengaluru’s primary multi-modal interchange linking Namma Metro Purple & Green Lines, BMTC central terminus, and City Railway.',
    isDemo: true,
  },
  {
    id: 'silk-board',
    name: 'Silk Board Multi-Level Junction',
    shortName: 'Silk Board',
    zone: 'South-East ORR Gateway',
    lat: 12.9177,
    lng: 77.6238,
    category: 'traffic',
    status: 'Critical',
    primaryMetricLabel: 'Congestion Index',
    primaryMetricValue: '91% Severe · 14 km/h',
    secondaryMetric: '1,840 veh/hr · +22 min delay · Ambulance Watch',
    aqi: 61,
    trafficLoad: 91,
    energyLoadMw: 149,
    buildingHeightM: 86,
    timestamp: 'Synced 5s ago · Demo',
    description:
      'Highest-priority mobility bottleneck merging Hosur Road, BTM Layout, and Outer Ring Road with active AI signal phase advisories.',
    isDemo: true,
  },
  {
    id: 'outer-ring-road',
    name: 'Outer Ring Road (Ecospace – Bellandur)',
    shortName: 'Outer Ring Road',
    zone: 'IT Economic Spine',
    lat: 12.9279,
    lng: 77.6762,
    category: 'traffic',
    status: 'Heavy',
    primaryMetricLabel: 'Bus Priority & Traffic',
    primaryMetricValue: '84% Heavy · 17 km/h',
    secondaryMetric: 'Bellandur Culvert 78% Siltation · 1.2M Tech Commuters',
    aqi: 54,
    trafficLoad: 84,
    energyLoadMw: 212,
    buildingHeightM: 125,
    timestamp: 'Synced 8s ago · Demo',
    description:
      'Bengaluru’s high-density IT economic spine handling heavy peak commuter density and monsoon stormwater drainage watch.',
    isDemo: true,
  },
  {
    id: 'kempegowda-airport',
    name: 'Kempegowda International Airport (BLR)',
    shortName: 'BLR Airport',
    zone: 'Devanahalli Aviation Hub',
    lat: 13.1986,
    lng: 77.7066,
    category: 'public_transport',
    status: 'Nominal',
    primaryMetricLabel: 'Vayu Vajra & Express Link',
    primaryMetricValue: '58 km/h · 97% Schedule Sync',
    secondaryMetric: 'Terminal 2 Microgrid · 32% Solar Share',
    aqi: 31,
    trafficLoad: 38,
    energyLoadMw: 176,
    buildingHeightM: 68,
    timestamp: 'Synced 19s ago · Demo',
    description:
      'International aviation hub connected via NH-44 expressway, electric Vayu Vajra bus fleet, and upcoming Blue Line Metro.',
    isDemo: true,
  },
  {
    id: 'kr-puram',
    name: 'KR Puram Cable-Stayed & Metro Hub',
    shortName: 'KR Puram',
    zone: 'East Rail-Metro Gateway',
    lat: 13.0012,
    lng: 77.6795,
    category: 'public_transport',
    status: 'Heavy',
    primaryMetricLabel: 'Interchange Flow',
    primaryMetricValue: '76% Load · 23 km/h',
    secondaryMetric: 'Purple Line + ORR Blue Line Link · BMTC Feeder Bay',
    aqi: 49,
    trafficLoad: 76,
    energyLoadMw: 134,
    buildingHeightM: 78,
    timestamp: 'Synced 15s ago · Demo',
    description:
      'High-volume rail-metro-highway convergence connecting Whitefield, Benniganahalli, and northern Outer Ring Road.',
    isDemo: true,
  },
  {
    id: 'manyata-tech-park',
    name: 'Manyata Tech Park (Nagavara)',
    shortName: 'Manyata Tech Park',
    zone: 'North ORR Innovation District',
    lat: 13.0451,
    lng: 77.6203,
    category: 'buildings',
    status: 'Moderate',
    primaryMetricLabel: 'Campus Grid & Mobility',
    primaryMetricValue: '73% Egress Load · 148 MW',
    secondaryMetric: '160k Daily Workforce · Smart Building Twin',
    aqi: 43,
    trafficLoad: 73,
    energyLoadMw: 148,
    buildingHeightM: 118,
    timestamp: 'Synced 17s ago · Demo',
    description:
      'North Bengaluru’s largest commercial technology park monitored for evening egress ramp metering and smart HVAC energy demand.',
    isDemo: true,
  },
];

export const TRAFFIC_SEGMENTS: TrafficCorridorSegment[] = [
  {
    id: 'seg-orr-silk-bellandur',
    name: 'ORR Silk Board → Bellandur',
    corridor: 'Outer Ring Road South',
    congestionLevel: 'severe',
    congestionPercent: 91,
    avgSpeedKmh: 13,
    delayMin: 22,
    vehiclesPerHour: 1840,
    coords: [
      [77.6238, 12.9177],
      [77.6412, 12.9212],
      [77.6584, 12.9234],
      [77.6762, 12.9279],
    ],
    statusLabel: 'Severe Bottleneck · Signal Sync Recommended',
    timestamp: 'Demo · Updated 12s ago',
  },
  {
    id: 'seg-orr-bellandur-krpuram',
    name: 'ORR Bellandur → Marathahalli → KR Puram',
    corridor: 'Outer Ring Road East',
    congestionLevel: 'heavy',
    congestionPercent: 85,
    avgSpeedKmh: 16,
    delayMin: 18,
    vehiclesPerHour: 1680,
    coords: [
      [77.6762, 12.9279],
      [77.6945, 12.9425],
      [77.6974, 12.9592],
      [77.6921, 12.9818],
      [77.6795, 13.0012],
    ],
    statusLabel: 'Heavy Tech-Park Egress',
    timestamp: 'Demo · Updated 10s ago',
  },
  {
    id: 'seg-hosur-ecity',
    name: 'Silk Board → Electronic City Elevated',
    corridor: 'Hosur Road NH-44',
    congestionLevel: 'heavy',
    congestionPercent: 78,
    avgSpeedKmh: 22,
    delayMin: 14,
    vehiclesPerHour: 1510,
    coords: [
      [77.6238, 12.9177],
      [77.6382, 12.891],
      [77.6518, 12.8665],
      [77.6602, 12.8452],
    ],
    statusLabel: 'Heavy Surface · Elevated Nominal',
    timestamp: 'Demo · Updated 16s ago',
  },
  {
    id: 'seg-mg-indiranagar-whitefield',
    name: 'MG Road → Indiranagar → Whitefield',
    corridor: 'East Arterial Spine',
    congestionLevel: 'moderate',
    congestionPercent: 64,
    avgSpeedKmh: 26,
    delayMin: 9,
    vehiclesPerHour: 1290,
    coords: [
      [77.5713, 12.9767],
      [77.6066, 12.9756],
      [77.6408, 12.9784],
      [77.6795, 13.0012],
      [77.7161, 12.9916],
      [77.7499, 12.9698],
    ],
    statusLabel: 'Moderate Flow · Metro Absorbing 34% Peak',
    timestamp: 'Demo · Updated 21s ago',
  },
  {
    id: 'seg-hebbal-airport',
    name: 'Majestic → Hebbal → Yelahanka → BLR Airport',
    corridor: 'Ballari Road Expressway',
    congestionLevel: 'low',
    congestionPercent: 41,
    avgSpeedKmh: 46,
    delayMin: 4,
    vehiclesPerHour: 980,
    coords: [
      [77.5713, 12.9767],
      [77.5842, 13.0045],
      [77.597, 13.0358],
      [77.5963, 13.1007],
      [77.652, 13.158],
      [77.7066, 13.1986],
    ],
    statusLabel: 'Free-Flowing Northbound Express',
    timestamp: 'Demo · Updated 18s ago',
  },
  {
    id: 'seg-hebbal-manyata-krpuram',
    name: 'Hebbal → Manyata Tech Park → KR Puram',
    corridor: 'Outer Ring Road North',
    congestionLevel: 'moderate',
    congestionPercent: 69,
    avgSpeedKmh: 25,
    delayMin: 11,
    vehiclesPerHour: 1360,
    coords: [
      [77.597, 13.0358],
      [77.6203, 13.0451],
      [77.6512, 13.0289],
      [77.6795, 13.0012],
    ],
    statusLabel: 'Moderate · Ramp Metering Active',
    timestamp: 'Demo · Updated 15s ago',
  },
  {
    id: 'seg-cbd-koramangala-jayanagar',
    name: 'MG Road → Koramangala → Jayanagar',
    corridor: 'South Central Ring',
    congestionLevel: 'moderate',
    congestionPercent: 59,
    avgSpeedKmh: 27,
    delayMin: 7,
    vehiclesPerHour: 1140,
    coords: [
      [77.6066, 12.9756],
      [77.6145, 12.9522],
      [77.6245, 12.9352],
      [77.5938, 12.925],
    ],
    statusLabel: 'Moderate · Localized 80ft Rd Detour',
    timestamp: 'Demo · Updated 14s ago',
  },
];

export const METRO_LINES: MetroLineFeature[] = [
  {
    id: 'metro-purple',
    name: 'Namma Metro Purple Line (Whitefield ↔ Challaghatta)',
    color: '#a855f7',
    stationsCount: 37,
    dailyRidership: '4.1 Lakh',
    headwayMin: 4,
    coords: [
      [77.492, 12.922],
      [77.539, 12.956],
      [77.5713, 12.9767],
      [77.6066, 12.9756],
      [77.6408, 12.9784],
      [77.6795, 13.0012],
      [77.7161, 12.9916],
      [77.7499, 12.9698],
    ],
  },
  {
    id: 'metro-green',
    name: 'Namma Metro Green Line (Madavara ↔ Silk Institute)',
    color: '#10b981',
    stationsCount: 32,
    dailyRidership: '3.3 Lakh',
    headwayMin: 5,
    coords: [
      [77.484, 13.063],
      [77.5409, 13.0285],
      [77.5713, 12.9767],
      [77.578, 12.951],
      [77.583, 12.925],
      [77.562, 12.885],
    ],
  },
  {
    id: 'metro-yellow',
    name: 'Namma Metro Yellow Line (RV Road ↔ Bommasandra · Trial)',
    color: '#facc15',
    stationsCount: 16,
    dailyRidership: 'Pre-Ops Trial',
    headwayMin: 12,
    coords: [
      [77.583, 12.925],
      [77.605, 12.918],
      [77.6238, 12.9177],
      [77.6518, 12.8665],
      [77.6602, 12.8452],
    ],
  },
  {
    id: 'metro-blue',
    name: 'ORR–Airport Blue Line Corridor (Silk Board ↔ BLR Airport · Build)',
    color: '#38bdf8',
    stationsCount: 30,
    dailyRidership: 'Twin Simulation',
    headwayMin: 6,
    coords: [
      [77.6238, 12.9177],
      [77.6762, 12.9279],
      [77.6974, 12.9592],
      [77.6795, 13.0012],
      [77.6203, 13.0451],
      [77.597, 13.0358],
      [77.5963, 13.1007],
      [77.7066, 13.1986],
    ],
  },
];

export const TRAFFIC_HOURLY_SERIES = [
  { time: '06:00', congestion: 24, speed: 44, baseline: 22 },
  { time: '08:00', congestion: 58, speed: 28, baseline: 52 },
  { time: '10:00', congestion: 79, speed: 19, baseline: 71 },
  { time: '12:00', congestion: 56, speed: 29, baseline: 54 },
  { time: '14:00', congestion: 61, speed: 27, baseline: 58 },
  { time: '16:00', congestion: 68, speed: 24, baseline: 62 },
  { time: '18:00', congestion: 86, speed: 15, baseline: 78 },
  { time: '20:00', congestion: 72, speed: 21, baseline: 66 },
  { time: '22:00', congestion: 41, speed: 37, baseline: 38 },
];

export const AQI_POLLUTANTS = [
  { name: 'PM2.5', value: '18.4', unit: 'µg/m³', status: 'Good' },
  { name: 'PM10', value: '39.2', unit: 'µg/m³', status: 'Good' },
  { name: 'NO2', value: '22.6', unit: 'ppb', status: 'Good' },
  { name: 'O3', value: '31.0', unit: 'ppb', status: 'Good' },
  { name: 'CO', value: '0.42', unit: 'ppm', status: 'Low' },
  { name: 'SO2', value: '6.8', unit: 'ppb', status: 'Low' },
];

export const AQI_FORECAST = [
  { period: 'Morning', aqi: 38, category: 'Good', color: '#059669' },
  { period: 'Afternoon', aqi: 46, category: 'Good', color: '#059669' },
  { period: 'Evening', aqi: 68, category: 'Moderate', color: '#d97706' },
  { period: 'Night', aqi: 42, category: 'Good', color: '#059669' },
];

export const MODE_SHARE_DATA = [
  { name: 'Private Cars', value: 34, color: '#0284c7' },
  { name: 'Buses (BMTC)', value: 24, color: '#059669' },
  { name: 'Namma Metro', value: 14, color: '#7c3aed' },
  { name: 'Two-Wheelers', value: 21, color: '#d97706' },
  { name: 'Walk & Cycle', value: 7, color: '#e11d48' },
];

export const METRO_ACCESSIBILITY_ZONES = [
  { zone: 'MG Rd / CBD', access: 'High', distance: '< 450m', stations: 6, coverage: 94 },
  { zone: 'Indiranagar', access: 'High', distance: '< 600m', stations: 4, coverage: 89 },
  { zone: 'Majestic', access: 'High', distance: '< 350m', stations: 5, coverage: 96 },
  { zone: 'Jayanagar', access: 'High', distance: '< 650m', stations: 4, coverage: 87 },
  { zone: 'Whitefield', access: 'Moderate', distance: '1.1 km', stations: 7, coverage: 74 },
  { zone: 'KR Puram', access: 'Moderate', distance: '0.9 km', stations: 3, coverage: 71 },
  { zone: 'Koramangala', access: 'Low', distance: '2.6 km', stations: 0, coverage: 42 },
  { zone: 'Marathahalli', access: 'Low', distance: '3.1 km', stations: 0, coverage: 36 },
];

export const SIDEBAR_DOMAINS: SidebarDomainSpec[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortDesc: 'Unified multi-domain digital twin of Bengaluru across traffic, transit, utilities, air quality, and civic safety.',
    defaultLayers: ['traffic', 'public_transport', 'infrastructure', 'safety', 'buildings'],
    focusLocationId: 'mg-road',
    kpis: [
      { label: 'Active Nodes', value: '15 Hubs', delta: 'Postgres + Sim', tone: 'cyan' },
      { label: 'City Congestion', value: '72%', delta: 'Heavy Peak', tone: 'amber' },
      { label: 'Metro Ridership', value: '7.4L/day', delta: '+8.2%', tone: 'emerald' },
      { label: 'Mean AQI', value: '42', delta: 'Good (Demo)', tone: 'emerald' },
    ],
    sourceNote: 'Blends PostgreSQL operational records with Bengaluru urban simulation streams.',
  },
  {
    id: 'mobility',
    label: 'Mobility',
    shortDesc: 'Arterial corridor congestion, intersection saturation, average speed tracking, and Silk Board / ORR bottlenecks.',
    defaultLayers: ['traffic', 'buildings'],
    focusLocationId: 'silk-board',
    kpis: [
      { label: 'Congested Segments', value: '18', delta: '4 Severe', tone: 'rose' },
      { label: 'Arterial Avg Speed', value: '21.4 km/h', delta: '-3.1 km/h', tone: 'amber' },
      { label: 'Silk Board Load', value: '91%', delta: '+22m delay', tone: 'rose' },
      { label: 'Expressway Speed', value: '46 km/h', delta: 'Airport Nominal', tone: 'emerald' },
    ],
    sourceNote: 'Simulated loop-detector & GPS corridor velocity model (Demo).',
  },
  {
    id: 'public_transport',
    label: 'Public Transport',
    shortDesc: 'Namma Metro Purple/Green/Yellow lines, Blue Line twin corridor, and BMTC electric feeder schedule adherence.',
    defaultLayers: ['public_transport', 'buildings'],
    focusLocationId: 'majestic',
    kpis: [
      { label: 'Metro Daily Pax', value: '7.42L', delta: '94% On-Time', tone: 'emerald' },
      { label: 'BMTC Fleet Active', value: '6,420', delta: '1,180 EVs', tone: 'cyan' },
      { label: 'Majestic Dwell', value: '412k/day', delta: '4 min headway', tone: 'cyan' },
      { label: 'ORR Bus Priority', value: '88% Avail', delta: 'Peak Demand', tone: 'amber' },
    ],
    sourceNote: 'Demonstration transit ridership & Metro corridor digital twin layer.',
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure',
    shortDesc: 'Stormwater culverts, smart street-lighting spines, underground fiber/utility ducts, and civic asset scores.',
    defaultLayers: ['infrastructure', 'buildings'],
    focusLocationId: 'outer-ring-road',
    kpis: [
      { label: 'Civic Asset Score', value: '86 / 100', delta: 'Nominal', tone: 'emerald' },
      { label: 'Bellandur Culvert', value: '78% Silt', delta: 'Desilt Advisory', tone: 'amber' },
      { label: 'Smart LED Uptime', value: '98.9%', delta: 'MG Rd + CBD', tone: 'cyan' },
      { label: 'Open Works', value: '14 Zones', delta: 'Scheduled', tone: 'amber' },
    ],
    sourceNote: 'Connected to PostgreSQL infrastructure_nodes & BBMP simulation.',
  },
  {
    id: 'environment',
    label: 'Environment',
    shortDesc: 'Microclimate air quality stations, PM2.5 / NO2 dispersion plumes, lake buffer zones, and heat-island cooling.',
    defaultLayers: ['environment', 'buildings'],
    focusLocationId: 'jayanagar',
    kpis: [
      { label: 'Citywide AQI', value: '42', delta: 'Good (Demo)', tone: 'emerald' },
      { label: 'PM2.5 Mean', value: '18.4 µg/m³', delta: 'Within Limit', tone: 'emerald' },
      { label: 'Peak Traffic AQI', value: '61', delta: 'Silk Board', tone: 'amber' },
      { label: 'Canopy Cooling', value: '-2.8°C', delta: 'Cubbon & Jayanagar', tone: 'cyan' },
    ],
    sourceNote: 'Simulated neighborhood AQI & environmental dispersion model.',
  },
  {
    id: 'buildings',
    label: 'Buildings',
    shortDesc: '3D building massing across MG Road CBD, Whitefield ITPL, Manyata Tech Park, and high-rise energy footprints.',
    defaultLayers: ['buildings', 'infrastructure'],
    focusLocationId: 'manyata-tech-park',
    kpis: [
      { label: '3D Structures Twin', value: '42,800+', delta: 'LOD2 Extrusion', tone: 'cyan' },
      { label: 'Commercial Hubs', value: '18 Clusters', delta: 'ORR + CBD', tone: 'cyan' },
      { label: 'Solar Rooftops', value: '148 MWp', delta: '+14% YoY', tone: 'emerald' },
      { label: 'Green Certified', value: '412 Towers', delta: 'IGBC / LEED', tone: 'emerald' },
    ],
    sourceNote: 'OpenStreetMap 3D architectural extrusions + campus twin estimates.',
  },
  {
    id: 'energy',
    label: 'Energy',
    shortDesc: 'BESCOM 220kV/66kV substations, Hoodi & Electronic City transformer headroom, and peak commercial load balancing.',
    defaultLayers: ['infrastructure', 'buildings'],
    focusLocationId: 'electronic-city',
    kpis: [
      { label: 'Peak Demand', value: '3,920 MW', delta: '+8.6% vs Base', tone: 'amber' },
      { label: 'Hoodi 220kV', value: '82% Load', delta: '184 / 225 MVA', tone: 'amber' },
      { label: 'E-City Feeder B2', value: '89% Critical', delta: 'Voltage Watch', tone: 'rose' },
      { label: 'Renewable Mix', value: '34.8%', delta: '+2.4%', tone: 'emerald' },
    ],
    sourceNote: 'PostgreSQL electricity nodes synced with simulated feeder curves.',
  },
  {
    id: 'water',
    label: 'Water Management',
    shortDesc: 'Cauvery Stage IV/V transmission trunks, reservoir levels, and Koramangala acoustic pressure anomaly detection.',
    defaultLayers: ['infrastructure', 'safety'],
    focusLocationId: 'koramangala',
    kpis: [
      { label: 'Daily Supply', value: '1,440 MLD', delta: 'Cauvery Trunks', tone: 'cyan' },
      { label: 'Koramangala Main', value: '1.8 bar', delta: '-38% Drop', tone: 'rose' },
      { label: 'TK Halli Trunk', value: '4.2 bar', delta: 'Nominal', tone: 'emerald' },
      { label: 'NRW Loss Target', value: '19.4%', delta: '-1.8% Est.', tone: 'emerald' },
    ],
    sourceNote: 'PostgreSQL water nodes + simulated acoustic pressure telemetry.',
  },
  {
    id: 'safety',
    label: 'Safety & Security',
    shortDesc: 'Emergency ambulance corridor clearance, flood-prone underpass beacons, and real-time multi-agency alert dispatch.',
    defaultLayers: ['safety', 'traffic', 'buildings'],
    focusLocationId: 'silk-board',
    kpis: [
      { label: 'Active Incidents', value: '5 Critical', delta: 'Human Review', tone: 'rose' },
      { label: 'Ambulance ETA', value: '+14m Delay', delta: 'ORR Eastbound', tone: 'amber' },
      { label: 'CCTV / Sensor Health', value: '96.4%', delta: '3,840 Feeds', tone: 'cyan' },
      { label: 'Flood Underpasses', value: '2 Watch', delta: 'Bellandur / KR', tone: 'amber' },
    ],
    sourceNote: 'Synced with PostgreSQL city_alerts + simulated emergency corridors.',
  },
  {
    id: 'economy',
    label: 'Economy',
    shortDesc: 'IT corridor commuter throughput, commercial hub vitality across ORR, Whitefield, Electronic City, and Manyata.',
    defaultLayers: ['buildings', 'public_transport'],
    focusLocationId: 'whitefield',
    kpis: [
      { label: 'Tech Corridor Jobs', value: '2.1M', delta: 'ORR + Whitefield', tone: 'cyan' },
      { label: 'Congestion Cost Est.', value: '₹48 Cr/day', delta: 'Delay Model', tone: 'amber' },
      { label: 'Transit Productivity', value: '+18%', delta: 'Metro Commuters', tone: 'emerald' },
      { label: 'Airport Cargo Flow', value: '97% SLA', delta: 'NH-44 Express', tone: 'emerald' },
    ],
    sourceNote: 'Demonstration urban economic productivity estimation model.',
  },
  {
    id: 'citizen',
    label: 'Citizen Experience',
    shortDesc: 'Ward-level commute satisfaction, 15-minute Metro walkability index, outage response time, and public livability.',
    defaultLayers: ['public_transport', 'environment', 'safety'],
    focusLocationId: 'indiranagar',
    kpis: [
      { label: 'Livability Index', value: '78 / 100', delta: '+4.2 pts', tone: 'emerald' },
      { label: 'Avg Commute Time', value: '47 min', delta: '+6m Peak', tone: 'amber' },
      { label: 'Metro 15m Access', value: '58% Wards', delta: 'Expanding', tone: 'cyan' },
      { label: 'Ticket SLA', value: '4.2 hrs', delta: '-19% Faster', tone: 'emerald' },
    ],
    sourceNote: 'Simulated citizen quality-of-life & service SLA indicators.',
  },
  {
    id: 'ai_insights',
    label: 'AI & Insights',
    shortDesc: 'Cross-system predictive recommendations requiring human operator approval—never auto-executing physical controls.',
    defaultLayers: ['traffic', 'infrastructure', 'safety', 'buildings'],
    focusLocationId: 'marathahalli',
    kpis: [
      { label: 'Pending Reviews', value: '4 Plans', delta: 'Human-in-Loop', tone: 'cyan' },
      { label: 'Coupling Accuracy', value: '91%', delta: 'Historical Sim', tone: 'emerald' },
      { label: 'Delay Reduction Est.', value: '-18%', delta: 'If Approved', tone: 'emerald' },
      { label: 'Copilot Engine', value: 'Gemini Ready', delta: 'Grounded', tone: 'cyan' },
    ],
    sourceNote: 'AI Copilot & Agentic insights are strictly advisory for operator review.',
  },
];

export const INITIAL_AI_RECOMMENDATIONS: AiRecommendationItem[] = [
  {
    id: 'rec-silk-board-signal',
    title: 'Adaptive Signal Extension & Agara Bypass Advisory',
    domain: 'Mobility · Emergency Corridor',
    priority: 'High',
    confidence: 92,
    recommendedAction:
      'Extend eastbound green-phase cycle at Silk Board–ORR ramp by +22s and trigger advisory detour via Agara service bypass.',
    reasoning:
      'Queue spillover at 91% saturation is coupling with Electronic City feeder load and blocking emergency corridor clearance (+14 min est.).',
    impacts: {
      congestionDelta: '-18% Queue',
      transitDelta: '+14% Bus Flow',
      emissionsDelta: '-11% Idle CO2',
    },
    targetLocationId: 'silk-board',
    timestamp: '18:42 IST · Demo Advisory',
    isDemo: true,
  },
  {
    id: 'rec-koramangala-water',
    title: 'Sector 4B Pressure Throttling Before Excavation',
    domain: 'Water · Road Integrity',
    priority: 'High',
    confidence: 88,
    recommendedAction:
      'Approve 15% overnight booster pressure reduction on Koramangala 80ft Rd trunk and dispatch non-destructive acoustic sweep crew.',
    reasoning:
      '38% pressure drop (1.8 bar) matches early joint seepage signatures; stabilizing overnight limits sub-base washout and daytime lane closure.',
    impacts: {
      congestionDelta: '-24% Detour Risk',
      transitDelta: '100% Route Open',
      emissionsDelta: '-0.8 MLD Loss',
    },
    targetLocationId: 'koramangala',
    timestamp: '17:18 IST · Demo Advisory',
    isDemo: true,
  },
  {
    id: 'rec-orr-grid-traffic',
    title: 'ORR Signal UPS Pre-Switch & Feeder Load Shift',
    domain: 'Energy · Traffic Coupling',
    priority: 'Elevated',
    confidence: 91,
    recommendedAction:
      'Pre-switch 14 Marathahalli–Bellandur traffic signal cabinets to auxiliary battery backup and shift 18 MW non-critical load off Feeder B2.',
    reasoning:
      'Historical telemetry shows transformer loads >84% precede signal controller brownouts along Marathahalli & Electronic City.',
    impacts: {
      congestionDelta: '-15% Spillover',
      transitDelta: '+19% Reliability',
      emissionsDelta: '-6% Peak Draw',
    },
    targetLocationId: 'marathahalli',
    timestamp: '18:25 IST · Demo Advisory',
    isDemo: true,
  },
  {
    id: 'rec-bellandur-culvert',
    title: 'Overnight Vacuum Desilting Window (01:00–04:30 IST)',
    domain: 'Infrastructure · Monsoon Resilience',
    priority: 'Moderate',
    confidence: 85,
    recommendedAction:
      'Schedule overnight mechanical desilting at Bellandur Lake culvert ahead of evening squalls without daytime ORR lane restrictions.',
    reasoning:
      'Ultrasonic culvert monitoring reads 78% siltation; proactive clearing avoids 2.4x rainfall bottleneck on Agara–Bellandur carriageway.',
    impacts: {
      congestionDelta: '-31% Rain Delay',
      transitDelta: '+22% Punctuality',
      emissionsDelta: '-9% Rerouting',
    },
    targetLocationId: 'outer-ring-road',
    timestamp: '15:40 IST · Demo Advisory',
    isDemo: true,
  },
];

export const INITIAL_TICKER_NOTIFICATIONS: TickerNotification[] = [
  {
    id: 'tick-1',
    time: '18:42 IST',
    category: 'Traffic',
    severity: 'critical',
    message: 'Silk Board – ORR Eastbound saturation at 91% (14 km/h avg). Advisory detour queued for operator review.',
    locationId: 'silk-board',
    details: 'Peak eastbound queue exceeds 1,840 veh/hr. Suggested action: +22s green extension & Agara bypass advisory.',
    source: 'Simulated Telemetry',
  },
  {
    id: 'tick-2',
    time: '18:28 IST',
    category: 'Water',
    severity: 'critical',
    message: 'Koramangala 4th Block 80ft Rd main reading 1.8 bar (-38% pressure drop). Acoustic inspection flagged.',
    locationId: 'koramangala',
    details: 'Sub-surface joint seepage detected via night-flow acoustic sensors. Crew dispatch pending approval.',
    source: 'Simulated Telemetry',
  },
  {
    id: 'tick-3',
    time: '18:15 IST',
    category: 'Power',
    severity: 'warning',
    message: 'Electronic City Phase II Feeder B2 load at 89% capacity; Hoodi 220kV at 184 MW.',
    locationId: 'electronic-city',
    details: 'Evening commercial HVAC cooling peak driving elevated transformer winding temperatures.',
    source: 'Simulated Telemetry',
  },
  {
    id: 'tick-4',
    time: '18:04 IST',
    category: 'Metro',
    severity: 'nominal',
    message: 'Namma Metro Purple & Green lines maintaining 94.2% schedule adherence (7.4L daily ridership est.).',
    locationId: 'majestic',
    details: 'Majestic interchange operating at 4-minute Purple Line headways; Blue Line ORR twin simulation active.',
    source: 'Simulated Telemetry',
  },
  {
    id: 'tick-5',
    time: '17:52 IST',
    category: 'Environment',
    severity: 'nominal',
    message: 'Citywide mean AQI steady at 42 (Good · Demo); Yelahanka 34 AQI, Silk Board hotspot 61 AQI.',
    locationId: 'jayanagar',
    details: 'PM2.5 averaging 18.4 µg/m³ across monitoring nodes with favorable ENE wind dispersion (14 km/h).',
    source: 'Simulated Telemetry',
  },
  {
    id: 'tick-6',
    time: '17:38 IST',
    category: 'Infrastructure',
    severity: 'warning',
    message: 'Bellandur Lake stormwater culvert ultrasonic siltation at 78%; overnight desilting recommended.',
    locationId: 'outer-ring-road',
    details: 'Scheduled 01:00–04:30 IST clearance preserves daytime Outer Ring Road capacity before showers.',
    source: 'Simulated Telemetry',
  },
];
