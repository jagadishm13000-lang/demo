import { TimeHorizon } from '../context/CitySimulationContext.tsx';
import { LocationUrbanSnapshot } from './bengaluruCityLocations.ts';

export type SeverityLevel = 'low' | 'medium' | 'high';

export interface DepartmentMapPoint {
  id: string;
  locationId: string;
  name: string;
  locality: string;
  wardNumber: string;
  bbmpZone: string;
  lat: number;
  lng: number;
  severity: SeverityLevel;
  category: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  affectedRoadOrZone: string;
  description: string;
  recommendedAction: string;
  isCascadedImpact?: boolean;
  cascadeNote?: string;
}

export const HORIZON_LABELS: Record<TimeHorizon, string> = {
  live: 'Live Telemetry',
  '6h': 'Last 6 Hours',
  '24h': '24-Hour Window',
  '7d': '7-Day Baseline',
};

export const WATER_RESERVOIRS = [
  { name: 'Thippagondanahalli (T.G. Halli)', levelPct: 78, capacityTmc: '3.34 TMC', status: 'Healthy' },
  { name: 'Hesaraghatta Reservoir', levelPct: 64, capacityTmc: '1.12 TMC', status: 'Moderate' },
  { name: 'Cauvery TK Halli Supply Trunk', levelPct: 86, capacityTmc: '1,450 MLD', status: 'Nominal' },
];

function prioritizeSnapshots(
  snapshots: LocationUrbanSnapshot[],
  focusLocationId: string | null,
  scoreFn: (s: LocationUrbanSnapshot) => number
) {
  const sorted = [...snapshots].sort((a, b) => scoreFn(b) - scoreFn(a));
  if (focusLocationId) {
    const focus = snapshots.find((s) => s.location.id === focusLocationId);
    if (focus) {
      return [focus, ...sorted.filter((s) => s.location.id !== focusLocationId)];
    }
  }
  return sorted;
}

// =========================================================================
// PAGE 1: WATER MANAGEMENT CITY-WIDE AGGREGATOR (36+ LOCATIONS)
// =========================================================================
export function buildWaterTelemetryFromSnapshots(
  snapshots: LocationUrbanSnapshot[],
  horizon: TimeHorizon,
  focusLocationId: string | null
) {
  const count = Math.max(1, snapshots.length);
  const maxRainfall = Math.max(...snapshots.map((s) => s.water.rainfallMm), 11);
  const waterloggedCount = snapshots.filter((s) => s.water.status === 'Critical').length;
  const watchCount = snapshots.filter((s) => s.water.status === 'Watch').length;
  const avgDrainCapacity = Math.round(
    snapshots.reduce((sum, s) => sum + s.water.drainLoadPct, 0) / count
  );

  const horizonOffset = horizon === '7d' ? -3 : horizon === '24h' ? 2 : 0;
  const peakFactor = Math.max(1, maxRainfall / 15);

  const rainfallTrend = [
    { time: '06:00', rainfall: Math.round(4 * Math.min(2.2, peakFactor)), historical: 9 },
    { time: '09:00', rainfall: Math.round(7 * Math.min(2.3, peakFactor)), historical: 11 },
    { time: '12:00', rainfall: Math.round(9 * Math.min(2.4, peakFactor)), historical: 12 },
    { time: '15:00', rainfall: Math.round(13 * Math.min(2.8, peakFactor)), historical: 16 },
    { time: '18:00', rainfall: Math.max(14, Math.round(maxRainfall * 0.78)), historical: 19 },
    { time: 'Now', rainfall: Math.max(6, maxRainfall + horizonOffset), historical: 15 },
  ];

  const topWaterAreas = prioritizeSnapshots(
    snapshots,
    focusLocationId,
    (s) => s.water.drainLoadPct * 1.2 + s.water.rainfallMm
  ).slice(0, 7);

  const areaRainfall = topWaterAreas.map((s) => ({
    area: s.location.name,
    intensity: s.water.rainfallMm,
    drainLoad: s.water.drainLoadPct,
  }));

  const floodRiskLabel =
    waterloggedCount >= 3 || maxRainfall >= 55
      ? 'Critical'
      : waterloggedCount >= 1 || watchCount >= 8
      ? 'Elevated'
      : 'Moderate';

  const floodPredictionZones = topWaterAreas.slice(0, 4).map((s) => ({
    locationId: s.location.id,
    zone: `${s.location.name} (${s.location.wardNumber})`,
    depth: `${s.water.waterloggingDepthM.toFixed(2)} m`,
    risk: s.water.status === 'Critical' ? 'Critical' : s.water.status === 'Watch' ? 'Elevated' : 'Moderate',
    factors:
      s.crossSectorImpacts.find((c) => c.sector === 'water')?.reason ||
      `${s.location.infrastructure.waterAsset} · Drain Load ${s.water.drainLoadPct}%`,
    impactArea: s.location.majorRoads.slice(0, 2).join(' & '),
  }));

  return {
    currentRainfallMm: maxRainfall,
    waterloggedCount,
    floodRiskLabel,
    avgDrainCapacity,
    reservoirCompositePct: 76,
    rainfallTrend,
    areaRainfall,
    floodPredictionZones,
  };
}

// =========================================================================
// PAGE 2: ELECTRICITY MANAGEMENT CITY-WIDE AGGREGATOR (36+ LOCATIONS)
// =========================================================================
export function buildElectricityTelemetryFromSnapshots(
  snapshots: LocationUrbanSnapshot[],
  horizon: TimeHorizon,
  focusLocationId: string | null
) {
  const outages = snapshots.filter((s) => s.electricity.outageActive);
  const stressed = snapshots.filter((s) => s.electricity.status === 'Stressed');
  const activeOutagesCount = outages.length;
  const darkSignalsCount = snapshots.reduce((sum, s) => sum + s.electricity.affectedSignalsCount, 0);
  const pumpingStationsAffected = snapshots.reduce((sum, s) => sum + s.electricity.pumpsOnBackup, 0);
  const hospitalsOnBackup = outages.reduce(
    (sum, s) => sum + s.location.infrastructure.essentialFacilities.length,
    0
  );

  const supplyStatusPct = Math.max(
    84,
    Number((99.4 - activeOutagesCount * 2.4 - stressed.length * 0.35).toFixed(1))
  );
  const demandMw =
    3840 -
    activeOutagesCount * 95 +
    (horizon === '7d' ? -110 : 0) +
    stressed.length * 24;

  const consumptionTrend = [
    { time: '06:00', demand: 2740, supply: 3100 },
    { time: '10:00', demand: 3420, supply: 3650 },
    { time: '14:00', demand: 3690, supply: 3820 },
    { time: '18:00', demand: 3920, supply: 4050 },
    {
      time: '21:00',
      demand: demandMw,
      supply: activeOutagesCount > 0 ? Math.max(3400, 4020 - activeOutagesCount * 140) : 4020,
    },
  ];

  const topPowerAreas = prioritizeSnapshots(
    snapshots,
    focusLocationId,
    (s) => (s.electricity.outageActive ? 140 : s.electricity.gridLoadPct)
  ).slice(0, 7);

  const outageHistory = topPowerAreas.map((s) => ({
    zone: s.location.name,
    outages: s.electricity.outageActive ? 4 : s.electricity.status === 'Stressed' ? 2 : 1,
    avgRestoreMin: s.electricity.outageActive ? 26 : Math.round(12 + s.electricity.gridLoadPct * 0.14),
  }));

  return {
    supplyStatusPct,
    activeOutagesCount,
    demandMw,
    substationHealthLabel:
      activeOutagesCount > 0
        ? `Degraded (${activeOutagesCount} Ward${activeOutagesCount > 1 ? 's' : ''})`
        : stressed.length > 2
        ? 'Peak Watch'
        : 'Optimal',
    affectedAreasCount: activeOutagesCount + stressed.length,
    darkSignalsCount,
    pumpingStationsAffected,
    hospitalsOnBackup,
    outageLocalityNames: outages.map((o) => o.location.name),
    consumptionTrend,
    outageHistory,
  };
}

// =========================================================================
// PAGE 3: TRAFFIC MANAGEMENT CITY-WIDE AGGREGATOR (36+ LOCATIONS)
// =========================================================================
export function buildTrafficTelemetryFromSnapshots(
  snapshots: LocationUrbanSnapshot[],
  focusLocationId: string | null
) {
  const count = Math.max(1, snapshots.length);
  const congestionPct = Math.round(
    snapshots.reduce((sum, s) => sum + s.traffic.congestionPct, 0) / count
  );
  const avgSpeedKmh = Math.round(
    snapshots.reduce((sum, s) => sum + s.traffic.avgSpeedKmh, 0) / count
  );
  const heavyZones = snapshots.filter((s) => s.traffic.status === 'Heavy');
  const darkSignalZones = snapshots.filter((s) => s.electricity.outageActive);
  const maxTransitDelay = Math.max(...snapshots.map((s) => s.traffic.transitDelayMin), 0);

  const densityTrend = [
    { hour: '08:00', congestion: Math.max(45, congestionPct - 6), speed: Math.min(35, avgSpeedKmh + 4) },
    { hour: '11:00', congestion: Math.max(40, congestionPct - 11), speed: Math.min(38, avgSpeedKmh + 6) },
    { hour: '14:00', congestion: Math.max(38, congestionPct - 14), speed: Math.min(40, avgSpeedKmh + 8) },
    { hour: '17:00', congestion: Math.min(96, congestionPct + 4), speed: Math.max(12, avgSpeedKmh - 2) },
    { hour: 'Now', congestion: congestionPct, speed: avgSpeedKmh },
  ];

  const topTrafficAreas = prioritizeSnapshots(
    snapshots,
    focusLocationId,
    (s) => s.traffic.congestionPct
  ).slice(0, 7);

  const areaComparison = topTrafficAreas.map((s) => ({
    area: s.location.name,
    index: s.traffic.congestionPct,
  }));

  const bottlenecks = topTrafficAreas.slice(0, 4).map((s) => ({
    locationId: s.location.id,
    corridor: `${s.location.name} · ${s.location.infrastructure.trafficCorridor}`,
    cause:
      s.crossSectorImpacts.find((c) => c.sector === 'traffic')?.reason ||
      `${s.location.majorRoads[0]} peak corridor congestion (${s.traffic.congestionPct}%)`,
    delay: `+${Math.max(8, s.traffic.transitDelayMin + 6)} min`,
    altRoute: `Divert via ${s.location.majorRoads[1] || 'Outer Bypass Loop'} or Metro feeder`,
  }));

  return {
    congestionPct,
    avgSpeedKmh,
    incidentsCount: heavyZones.length + darkSignalZones.length,
    roadClosuresCount: snapshots.filter((s) => s.water.status === 'Critical').length,
    busDisruptionLabel: maxTransitDelay >= 14 ? `BMTC +${maxTransitDelay}m Delay` : '89% On-Time',
    densityTrend,
    areaComparison,
    bottlenecks,
  };
}

// =========================================================================
// PAGE 4: WASTE MANAGEMENT CITY-WIDE AGGREGATOR (36+ LOCATIONS)
// =========================================================================
export function buildWasteTelemetryFromSnapshots(
  snapshots: LocationUrbanSnapshot[],
  focusLocationId: string | null
) {
  const count = Math.max(1, snapshots.length);
  const collectionPct = Math.round(
    snapshots.reduce((sum, s) => sum + s.waste.collectionPct, 0) / count
  );
  const uncollectedReports = snapshots.reduce((sum, s) => sum + s.waste.uncollectedReports, 0);
  const overflowingBinsCount = snapshots.reduce((sum, s) => sum + s.waste.overflowBins, 0);
  const delayedZones = snapshots.filter((s) => s.waste.status !== 'Nominal').length;

  const topWasteAreas = prioritizeSnapshots(
    snapshots,
    focusLocationId,
    (s) => s.waste.overflowBins * 10 + (100 - s.waste.collectionPct)
  ).slice(0, 7);

  const areaAccumulation = topWasteAreas.map((s) => ({
    area: s.location.name,
    tons: 38 + s.waste.overflowBins * 11,
    collected: Math.round((38 + s.waste.overflowBins * 11) * (s.waste.collectionPct / 100)),
  }));

  const reportingTrend = [
    { day: 'Mon', reports: 48, cleared: 46 },
    { day: 'Tue', reports: 54, cleared: 51 },
    { day: 'Wed', reports: 44, cleared: 43 },
    { day: 'Thu', reports: 62, cleared: 56 },
    {
      day: 'Today',
      reports: uncollectedReports,
      cleared: Math.max(18, Math.round(uncollectedReports * (collectionPct / 100))),
    },
  ];

  return {
    collectionPct,
    uncollectedReports,
    overflowingBinsCount,
    vehiclesActiveCount:
      delayedZones > 10 ? `${Math.max(92, 142 - delayedZones * 2)} / 142 (Delayed)` : '136 / 142 On Route',
    sanitationAlertLevel:
      overflowingBinsCount > 52 || collectionPct < 82
        ? 'High Risk'
        : overflowingBinsCount > 36
        ? 'Elevated'
        : 'Nominal',
    areaAccumulation,
    reportingTrend,
  };
}
