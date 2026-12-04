import { mockSevaSindhuData, SevaSindhuComplaint } from './mockSevaSindhuData.ts';

export type GBAInfrastructureStatus = 'Critical' | 'Overloaded' | 'Degraded' | 'Normal';

export interface GBAInfrastructureNode {
  zone_id: string;
  name: string;
  type: string;
  zoneLabel: string;
  current_load: number;
  max_capacity: number;
  unit: string;
  status: GBAInfrastructureStatus;
  telemetryUpdatedAt: string;
  lat: number;
  lng: number;
}

export interface RootCauseAIAnalysis {
  symptom: string;
  rootCause: string;
  contributingFactors: string[];
  recommendation: string;
  leadAgency: string;
  confidencePct: number;
  slaWindow: string;
}

export interface ComplaintRootCauseBridge {
  complaint: SevaSindhuComplaint;
  gbaNode: GBAInfrastructureNode;
  utilizationPct: number;
  capacityExcessPct: number;
  bridgeTag: string;
  aiAnalysis: RootCauseAIAnalysis;
}

export const mockGBAData: GBAInfrastructureNode[] = [
  {
    zone_id: 'GBA-Z4-SWD-01',
    name: 'Zone 4 Stormwater Drainage Capacity',
    type: 'Stormwater Trunk & Raja Kaluve',
    zoneLabel: 'GBA Zone 4 · South-East',
    current_load: 96,
    max_capacity: 80,
    unit: 'ML/hr',
    status: 'Critical',
    telemetryUpdatedAt: 'Live · 12s ago',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    zone_id: 'GBA-WF-SUB-09',
    name: 'Whitefield Substation Load',
    type: '220/66kV Feeder Substation',
    zoneLabel: 'GBA Zone 8 · Mahadevapura',
    current_load: 184,
    max_capacity: 165,
    unit: 'MVA',
    status: 'Overloaded',
    telemetryUpdatedAt: 'Live · 18s ago',
    lat: 12.9698,
    lng: 77.75,
  },
  {
    zone_id: 'GBA-ORR-RD-14',
    name: 'ORR Bellandur Sub-Base & Culvert Grid',
    type: 'Arterial Roadway Structural Asset',
    zoneLabel: 'GBA Zone 7 · Outer Ring Corridor',
    current_load: 88,
    max_capacity: 85,
    unit: 'kN Axle Index',
    status: 'Degraded',
    telemetryUpdatedAt: 'Live · 31s ago',
    lat: 12.926,
    lng: 77.6762,
  },
  {
    zone_id: 'GBA-CTR-SWM-03',
    name: 'Central Market Compactor & Transfer Hub',
    type: 'Solid Waste Processing & Haulage',
    zoneLabel: 'GBA Zone 2 · Central Market',
    current_load: 112,
    max_capacity: 95,
    unit: 'MT/day',
    status: 'Critical',
    telemetryUpdatedAt: 'Live · 24s ago',
    lat: 12.9634,
    lng: 77.577,
  },
  {
    zone_id: 'GBA-SB-TRF-07',
    name: 'Silk Board Adaptive Signal Feeder',
    type: 'Intelligent Traffic Controller & UPS',
    zoneLabel: 'GBA Zone 5 · Bommanahalli',
    current_load: 78,
    max_capacity: 90,
    unit: 'kVA',
    status: 'Degraded',
    telemetryUpdatedAt: 'Live · 9s ago',
    lat: 12.9177,
    lng: 77.6238,
  },
  {
    zone_id: 'GBA-IND-WTR-11',
    name: 'Indiranagar Cauvery Valve Station IV',
    type: 'Potable Water Distribution Trunk',
    zoneLabel: 'GBA Zone 3 · East Division',
    current_load: 52,
    max_capacity: 75,
    unit: 'MLD',
    status: 'Normal',
    telemetryUpdatedAt: 'Live · 40s ago',
    lat: 12.9784,
    lng: 77.6408,
  },
];

const COMPLAINT_TO_GBA_MAP: Record<string, string> = {
  'SS-BLR-4091': 'GBA-Z4-SWD-01',
  'SS-BLR-4092': 'GBA-WF-SUB-09',
  'SS-BLR-4093': 'GBA-ORR-RD-14',
  'SS-BLR-4094': 'GBA-CTR-SWM-03',
  'SS-BLR-4095': 'GBA-SB-TRF-07',
  'SS-BLR-4096': 'GBA-IND-WTR-11',
};

const AI_ANALYSIS_TEMPLATES: Record<string, RootCauseAIAnalysis> = {
  'SS-BLR-4091': {
    symptom: 'Waterlogging at Koramangala 80ft Road (Seva Sindhu Ticket SS-BLR-4091).',
    rootCause:
      'GBA Zone 4 Stormwater Drainage capacity exceeded by 20% (96 / 80 ML/hr) due to unauthorized commercial layout tie-ins and downstream silt choke.',
    contributingFactors: [
      'Culvert inflow surge +34% after evening cloudburst cell',
      '2 unauthorized basement drain connections flagged in Zone 4 GIS audit',
      'Roadside catch-pit blockage slowing runoff along Sony World stretch',
    ],
    recommendation:
      'Deploy mobile dewatering pumping units to 80ft Road immediately and issue a GBA compliance & desilting notice to the Zone 4 layout association.',
    leadAgency: 'GBA Stormwater Engineering + BBMP Emergency Pumping Squad',
    confidencePct: 96,
    slaWindow: '45 mins mobilization',
  },
  'SS-BLR-4092': {
    symptom: 'Frequent power fluctuation along Whitefield ITPL Main Road (Seva Sindhu Ticket SS-BLR-4092).',
    rootCause:
      'GBA Whitefield 220/66kV Substation is operating at 112% overload (184 / 165 MVA) following peak evening chiller & EV fast-charger demand.',
    contributingFactors: [
      'Feeder F-14 harmonic distortion above 6.8% threshold',
      '3 commercial tech-park switchovers triggered automatic tap-changer lockouts',
    ],
    recommendation:
      'Shift 22 MVA load onto the Hoodi Ring Bus reserve bay, dispatch BESCOM mobile transformer crew, and issue peak-shaving advisory to ITPL commercial feeders.',
    leadAgency: 'GBA Energy Grid Desk + BESCOM Whitefield Division',
    confidencePct: 94,
    slaWindow: '30 mins load transfer',
  },
  'SS-BLR-4093': {
    symptom: 'Major pothole & pavement failure on Outer Ring Road near Bellandur (Seva Sindhu Ticket SS-BLR-4093).',
    rootCause:
      'GBA ORR Bellandur Sub-Base integrity degraded (88 / 85 kN threshold) due to moisture ingress from an unsealed utility trench combined with heavy freight axle load.',
    contributingFactors: [
      'Standing surface seepage softened bituminous wearing course over 72 hrs',
      'Night-time multi-axle freight volume 19% above corridor design baseline',
    ],
    recommendation:
      'Schedule rapid cold-mix stabilization tonight (23:00–04:00), temporarily divert heavy trucks to service lane, and penalize unsealed telecom trenching contractor.',
    leadAgency: 'GBA Arterial Roads Cell + Bengaluru Traffic Police',
    confidencePct: 91,
    slaWindow: 'Tonight 23:00 maintenance window',
  },
  'SS-BLR-4094': {
    symptom: 'Severe solid waste overflow along KR Market / Chickpet Spine (Seva Sindhu Ticket SS-BLR-4094).',
    rootCause:
      'GBA Central Market Transfer Hub exceeded daily throughput by 18% (112 / 95 MT/day) after 2 compactor trucks stalled in peak inner-city congestion.',
    contributingFactors: [
      'Festival wholesale produce volume surged +26% above Tuesday baseline',
      'Overflowing waste is entering adjacent stormwater inlet grates',
    ],
    recommendation:
      'Dispatch 2 backup tipper compactors from West Yard via Mysore Road corridor and clear adjacent drain grates to prevent secondary waterlogging.',
    leadAgency: 'GBA Solid Waste Command + SWM Marshal Unit',
    confidencePct: 95,
    slaWindow: '40 mins dispatch',
  },
  'SS-BLR-4095': {
    symptom: 'Signal outage & amber flash at Central Silk Board Junction (Seva Sindhu Ticket SS-BLR-4095).',
    rootCause:
      'GBA Silk Board Signal Feeder suffered a phase-neutral fault (87% UPS reserve draw) following water seepage into Junction Box #4.',
    contributingFactors: [
      'Controller battery backup operating on remaining 35-minute reserve',
      'Synchronization lost across 4 adjacent Hosur Road approaches',
    ],
    recommendation:
      'Route traffic wardens to manual junction control immediately, isolate damaged cabinet #4, and deploy B-TRAC mobile signal UPS van.',
    leadAgency: 'GBA Mobility Cell + B-TRAC Signal Maintenance',
    confidencePct: 93,
    slaWindow: '20 mins rapid response',
  },
  'SS-BLR-4096': {
    symptom: 'Low Cauvery water pressure reported in Indiranagar 100ft Road (Seva Sindhu Ticket SS-BLR-4096).',
    rootCause:
      'GBA Indiranagar Valve Station IV shows controlled throttling (52 / 75 MLD, 69% capacity) due to scheduled non-return valve balancing on East Trunk Main.',
    contributingFactors: [
      'Pressure drop localized to tail-end distribution spurs near 12th Main',
      'No trunk burst detected; acoustic leak sensors remain nominal',
    ],
    recommendation:
      'Open bypass actuator #2 by 15% for the 06:00–09:00 supply window and send automated SMS restoration update to registered Ward 80 residents.',
    leadAgency: 'GBA Water Supply Desk + BWSSB East Telemetry Team',
    confidencePct: 97,
    slaWindow: '15 mins remote valve adjustment',
  },
};

export function findRootCause(complaintId: string): ComplaintRootCauseBridge | null {
  const complaint = mockSevaSindhuData.find((c) => c.id === complaintId);
  if (!complaint) return null;

  const targetZoneId = COMPLAINT_TO_GBA_MAP[complaint.id];
  const gbaNode = mockGBAData.find((node) => node.zone_id === targetZoneId);
  if (!gbaNode) return null;

  const utilizationPct = Math.round((gbaNode.current_load / gbaNode.max_capacity) * 100);
  const capacityExcessPct = Math.max(0, utilizationPct - 100);

  const aiAnalysis = AI_ANALYSIS_TEMPLATES[complaint.id] ?? {
    symptom: `${complaint.category} reported at ${complaint.location}.`,
    rootCause: `${gbaNode.name} (${gbaNode.zone_id}) operating at ${utilizationPct}% of safe threshold.`,
    contributingFactors: ['Correlated municipal telemetry anomaly detected at GBA zone level.'],
    recommendation: `Dispatch GBA field inspection team for ${gbaNode.zone_id}.`,
    leadAgency: 'Greater Bengaluru Authority Operations Desk',
    confidencePct: 89,
    slaWindow: '60 mins assessment',
  };

  return {
    complaint,
    gbaNode,
    utilizationPct,
    capacityExcessPct,
    bridgeTag: `${complaint.id} → ${gbaNode.zone_id}`,
    aiAnalysis,
  };
}
