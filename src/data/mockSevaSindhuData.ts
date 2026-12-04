export type ComplaintSeverity = 'High' | 'Medium' | 'Low';

export interface SevaSindhuComplaint {
  id: string;
  category: string;
  location: string;
  ward: string;
  description: string;
  severity: ComplaintSeverity;
  reportedAt: string;
  upvotes: number;
  citizenTicketRef: string;
  lat: number;
  lng: number;
}

export const mockSevaSindhuData: SevaSindhuComplaint[] = [
  {
    id: 'SS-BLR-4091',
    category: 'Waterlogging & Drainage',
    location: 'Koramangala 80ft Road',
    ward: 'Ward 151 · Koramangala',
    description:
      'Severe 1.4 ft waterlogging near Sony World Junction submerging left lane and blocking evening bus movement.',
    severity: 'High',
    reportedAt: '14 mins ago',
    upvotes: 142,
    citizenTicketRef: 'SEV-2026-KRM-881',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    id: 'SS-BLR-4092',
    category: 'Power Fluctuation',
    location: 'Whitefield ITPL Main Road',
    ward: 'Ward 84 · Whitefield',
    description:
      'Repeated voltage drops and 3 unscheduled feeder trippings affecting commercial parks and apartment lifts.',
    severity: 'High',
    reportedAt: '27 mins ago',
    upvotes: 98,
    citizenTicketRef: 'SEV-2026-WFD-514',
    lat: 12.9698,
    lng: 77.75,
  },
  {
    id: 'SS-BLR-4093',
    category: 'Pothole & Road Damage',
    location: 'Outer Ring Road (Bellandur)',
    ward: 'Ward 150 · Bellandur',
    description:
      'Deep surface crater across 20m stretch near EcoSpace flyover ramp causing 45-minute peak bottleneck.',
    severity: 'Medium',
    reportedAt: '48 mins ago',
    upvotes: 76,
    citizenTicketRef: 'SEV-2026-ORR-309',
    lat: 12.926,
    lng: 77.6762,
  },
  {
    id: 'SS-BLR-4094',
    category: 'Solid Waste Overflow',
    location: 'KR Market / Chickpet Spine',
    ward: 'Ward 109 · Chickpet',
    description:
      'Uncollected organic & market waste spilling onto carriageway and clogging roadside stormwater grates.',
    severity: 'High',
    reportedAt: '1 hr ago',
    upvotes: 115,
    citizenTicketRef: 'SEV-2026-CKP-620',
    lat: 12.9634,
    lng: 77.577,
  },
  {
    id: 'SS-BLR-4095',
    category: 'Traffic Signal Failure',
    location: 'Central Silk Board Junction',
    ward: 'Ward 174 · HSR / Bommanahalli',
    description:
      'Northbound signal controller flashing amber continuously, stalling Hosur Road and ORR cross-traffic.',
    severity: 'Medium',
    reportedAt: '1 hr 20 mins ago',
    upvotes: 64,
    citizenTicketRef: 'SEV-2026-CSB-194',
    lat: 12.9177,
    lng: 77.6238,
  },
  {
    id: 'SS-BLR-4096',
    category: 'Low Water Pressure',
    location: 'Indiranagar 100ft Road',
    ward: 'Ward 80 · Hoysala Nagar',
    description:
      'Morning Cauvery supply cycle delivered less than 35% normal pressure across residential blocks near 12th Main.',
    severity: 'Low',
    reportedAt: '2 hrs ago',
    upvotes: 29,
    citizenTicketRef: 'SEV-2026-IND-047',
    lat: 12.9784,
    lng: 77.6408,
  },
];
