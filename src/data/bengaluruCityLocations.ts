export type BbmpZone =
  | 'South'
  | 'East'
  | 'West'
  | 'Mahadevapura'
  | 'Bommanahalli'
  | 'Yelahanka'
  | 'Dasarahalli'
  | 'RR Nagar'
  | 'North / Airport';

export type SectorCategory = 'water' | 'electricity' | 'traffic' | 'waste';
export type IncidentSeverity = 'low' | 'moderate' | 'high' | 'critical';
export type IncidentProvenance = 'simulated' | 'reported' | 'confirmed' | 'predicted';

export interface BengaluruLocationRecord {
  id: string;
  name: string;
  wardNumber: string;
  wardName: string;
  bbmpZone: BbmpZone;
  lat: number;
  lng: number;
  majorRoads: string[];
  neighbors: string[]; // connected location IDs for spatial spillover
  infrastructure: {
    waterAsset: string;
    electricitySubstation: string;
    trafficCorridor: string;
    wasteHub: string;
    essentialFacilities: string[];
  };
  baseline: {
    rainfallMm: number;
    drainLoadPct: number;
    gridLoadPct: number;
    trafficIndexPct: number;
    avgSpeedKmh: number;
    wasteCollectionPct: number;
    overflowBins: number;
  };
  isCustom?: boolean;
}

export interface CityIncidentRecord {
  id: string;
  locationId: string;
  category: SectorCategory;
  severity: IncidentSeverity;
  durationHours: number;
  provenance: IncidentProvenance;
  incidentType?: string;
  title: string;
  description: string;
  createdAt: string;
}

export interface CrossSectorImpactNote {
  sector: SectorCategory;
  sourceSector: SectorCategory;
  targetLocationName: string;
  severity: IncidentSeverity;
  provenance: IncidentProvenance | 'possible';
  assetName?: string;
  reason: string;
  isSpillover: boolean;
}

export interface RecommendedActionSpec {
  id: string;
  priority: 'Critical' | 'High' | 'Medium';
  sector: SectorCategory;
  zone: string;
  title: string;
  detail: string;
  actionLabel: string;
}

export interface LocationUrbanSnapshot {
  location: BengaluruLocationRecord;
  water: {
    status: 'Normal' | 'Watch' | 'Critical';
    rainfallMm: number;
    drainLoadPct: number;
    waterloggingDepthM: number;
    pumpingStatus: string;
    drainBlockageRisk: string;
  };
  electricity: {
    status: 'Stable' | 'Stressed' | 'Outage';
    gridLoadPct: number;
    outageActive: boolean;
    affectedSignalsCount: number;
    pumpsOnBackup: number;
    hospitalBackupRisk: string;
  };
  traffic: {
    status: 'Smooth' | 'Moderate' | 'Heavy';
    congestionPct: number;
    avgSpeedKmh: number;
    transitDelayMin: number;
    signalState: string;
  };
  waste: {
    status: 'Nominal' | 'Delayed' | 'Overflow Risk';
    collectionPct: number;
    overflowBins: number;
    uncollectedReports: number;
    compactorDelayMin: number;
  };
  activeIncidents: CityIncidentRecord[];
  crossSectorImpacts: CrossSectorImpactNote[];
  predictedRisks: {
    id: string;
    sector: SectorCategory;
    provenance: 'predicted';
    riskLevel: 'High' | 'Elevated' | 'Moderate';
    headline: string;
    explanation: string;
  }[];
  recommendedActions: RecommendedActionSpec[];
  overallRiskScore: number; // 0-100
  overallStatus: 'Nominal' | 'Elevated' | 'Critical';
}

export const INITIAL_BENGALURU_LOCATIONS: BengaluruLocationRecord[] = [
  {
    id: 'koramangala',
    name: 'Koramangala',
    wardNumber: 'Ward 151',
    wardName: 'Koramangala',
    bbmpZone: 'South',
    lat: 12.9352,
    lng: 77.6245,
    majorRoads: ['80 Feet Road', '100 Feet Road', 'Inner Ring Road', 'Sarjapur Cross'],
    neighbors: ['silk-board', 'hsr-layout', 'btm-layout', 'indiranagar', 'bellandur'],
    infrastructure: {
      waterAsset: 'Koramangala Raja Kaluve & ST Bed Sump Pump',
      electricitySubstation: 'Koramangala 66/11kV BESCOM Receiving Station',
      trafficCorridor: 'Sony World Junction – Inner Ring Rd',
      wasteHub: '6th Block Commercial Compactor Point',
      essentialFacilities: ['St. John’s Medical Hospital', 'Koramangala Fire Station'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 68, gridLoadPct: 79, trafficIndexPct: 66, avgSpeedKmh: 21, wasteCollectionPct: 89, overflowBins: 2 },
  },
  {
    id: 'indiranagar',
    name: 'Indiranagar',
    wardNumber: 'Ward 80',
    wardName: 'Hoysala Nagar',
    bbmpZone: 'East',
    lat: 12.9784,
    lng: 77.6408,
    majorRoads: ['100 Feet Road', 'CMH Road', '12th Main', 'Old Madras Road'],
    neighbors: ['mg-road', 'koramangala', 'cv-raman-nagar', 'marathahalli'],
    infrastructure: {
      waterAsset: 'Domlur–Indiranagar Storm Trunk Line',
      electricitySubstation: 'Indiranagar 66kV East Feeder',
      trafficCorridor: 'CMH Rd – Indiranagar Metro Boulevard',
      wasteHub: '100 Ft Rd Smart Micro-Transfer Hub',
      essentialFacilities: ['Chinmaya Mission Hospital', 'Indiranagar Purple Line Station'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 52, gridLoadPct: 67, trafficIndexPct: 58, avgSpeedKmh: 25, wasteCollectionPct: 94, overflowBins: 1 },
  },
  {
    id: 'whitefield',
    name: 'Whitefield',
    wardNumber: 'Ward 84',
    wardName: 'Hagadur / Whitefield',
    bbmpZone: 'Mahadevapura',
    lat: 12.9698,
    lng: 77.7500,
    majorRoads: ['ITPL Main Road', 'Whitefield Main Road', 'Varthur Road'],
    neighbors: ['hoodi', 'kadugodi', 'marathahalli', 'mahadevapura'],
    infrastructure: {
      waterAsset: 'Whitefield Hope Farm Storm Line & Nallurhalli Drain',
      electricitySubstation: 'Whitefield EPIP 220kV Grid Hub',
      trafficCorridor: 'Hope Farm – Graph India Junction',
      wasteHub: 'Whitefield Dry-Waste Recovery Facility',
      essentialFacilities: ['Manipal Hospital Whitefield', 'ITPL Purple Line Terminal'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 54, gridLoadPct: 81, trafficIndexPct: 62, avgSpeedKmh: 23, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'marathahalli',
    name: 'Marathahalli',
    wardNumber: 'Ward 85',
    wardName: 'Doddanekundi / Marathahalli',
    bbmpZone: 'Mahadevapura',
    lat: 12.9592,
    lng: 77.6974,
    majorRoads: ['Outer Ring Road East', 'HAL Old Airport Road', 'Kundalahalli Main Rd'],
    neighbors: ['bellandur', 'mahadevapura', 'whitefield', 'cv-raman-nagar', 'indiranagar'],
    infrastructure: {
      waterAsset: 'Marathahalli Bridge Underpass Sump & Munnekolala Drain',
      electricitySubstation: 'Doddanekundi 66/11kV Tech Substation',
      trafficCorridor: 'Marathahalli Bridge – ORR East',
      wasteHub: 'AECS Layout Secondary Transfer Hub',
      essentialFacilities: ['Sakra World Hospital', 'Rainbow Children’s Hospital'],
    },
    baseline: { rainfallMm: 13, drainLoadPct: 65, gridLoadPct: 76, trafficIndexPct: 72, avgSpeedKmh: 19, wasteCollectionPct: 87, overflowBins: 2 },
  },
  {
    id: 'electronic-city',
    name: 'Electronic City',
    wardNumber: 'ELCITA Zone',
    wardName: 'Konappana Agrahara / Electronic City',
    bbmpZone: 'Bommanahalli',
    lat: 12.8452,
    lng: 77.6602,
    majorRoads: ['Hosur Road Elevated Expressway', 'NICE Peripheral Ring', 'Neeladri Road'],
    neighbors: ['bommanahalli', 'silk-board', 'hsr-layout', 'arekere'],
    infrastructure: {
      waterAsset: 'Hebbagodi–ELCITA Retention Basin',
      electricitySubstation: 'Electronic City 220kV Tech Park Substation',
      trafficCorridor: 'Phase 1 Tollway & Infosys Avenue',
      wasteHub: 'ELCITA Biogas & Material Recovery Center',
      essentialFacilities: ['Narayana Health City', 'Kauvery Hospital E-City'],
    },
    baseline: { rainfallMm: 8, drainLoadPct: 48, gridLoadPct: 88, trafficIndexPct: 55, avgSpeedKmh: 29, wasteCollectionPct: 95, overflowBins: 0 },
  },
  {
    id: 'hsr-layout',
    name: 'HSR Layout',
    wardNumber: 'Ward 174',
    wardName: 'HSR Layout',
    bbmpZone: 'Bommanahalli',
    lat: 12.9121,
    lng: 77.6446,
    majorRoads: ['27th Main Road', 'Outer Ring Road South', '19th Main Sector 2'],
    neighbors: ['silk-board', 'koramangala', 'bellandur', 'bommanahalli'],
    infrastructure: {
      waterAsset: 'Agara Lake Weir & Sector 2 Storm Channel',
      electricitySubstation: 'HSR 66kV Sector-1 Substation',
      trafficCorridor: 'Agara Flyover – 27th Main Signal',
      wasteHub: 'HSR Dry-Waste Collection Center',
      essentialFacilities: ['Natus Women & Children Hospital', 'Agara Bus Hub'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 61, gridLoadPct: 72, trafficIndexPct: 63, avgSpeedKmh: 22, wasteCollectionPct: 92, overflowBins: 1 },
  },
  {
    id: 'btm-layout',
    name: 'BTM Layout',
    wardNumber: 'Ward 176',
    wardName: 'BTM Layout',
    bbmpZone: 'South',
    lat: 12.9166,
    lng: 77.6101,
    majorRoads: ['Bannerghatta Road Cross', 'Outer Ring Road BTM', '16th Main Rd'],
    neighbors: ['silk-board', 'koramangala', 'jayanagar', 'jp-nagar', 'bommanahalli'],
    infrastructure: {
      waterAsset: 'Madiwala Lake Spillway Canal',
      electricitySubstation: 'BTM 2nd Stage 66kV Substation',
      trafficCorridor: 'Udupi Garden Junction – Water Tank Rd',
      wasteHub: 'BTM 1st Stage Compactor Yard',
      essentialFacilities: ['Gangothri Hospital', 'Jayadeva Metro Interchange'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 64, gridLoadPct: 74, trafficIndexPct: 68, avgSpeedKmh: 20, wasteCollectionPct: 88, overflowBins: 2 },
  },
  {
    id: 'jayanagar',
    name: 'Jayanagar',
    wardNumber: 'Ward 153',
    wardName: 'Jayanagar',
    bbmpZone: 'South',
    lat: 12.9308,
    lng: 77.5838,
    majorRoads: ['4th Block 11th Main', 'RV Road', '41st Cross', 'Diagonal Road'],
    neighbors: ['basavanagudi', 'jp-nagar', 'btm-layout', 'banashankari'],
    infrastructure: {
      waterAsset: 'Yediyur–Jayanagar Underground Storm Grid',
      electricitySubstation: 'Jayanagar 4th Block 66kV Substation',
      trafficCorridor: 'South End Circle – Green Line Metro',
      wasteHub: '4th Block Complex Eco-Transfer Unit',
      essentialFacilities: ['Sagar Hospital Jayanagar', 'Jayanagar General Hospital'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 45, gridLoadPct: 68, trafficIndexPct: 52, avgSpeedKmh: 26, wasteCollectionPct: 95, overflowBins: 0 },
  },
  {
    id: 'jp-nagar',
    name: 'JP Nagar',
    wardNumber: 'Ward 177',
    wardName: 'JP Nagar',
    bbmpZone: 'South',
    lat: 12.9063,
    lng: 77.5857,
    majorRoads: ['15th Cross Road', 'Outer Ring Road JP Nagar', 'Kanakapura Cross'],
    neighbors: ['jayanagar', 'btm-layout', 'banashankari', 'arekere'],
    infrastructure: {
      waterAsset: 'Sarakki–Puttenahalli Lake Drain Channel',
      electricitySubstation: 'JP Nagar 6th Phase 66kV Grid Station',
      trafficCorridor: 'Delmia Circle – Ring Rd Metro Station',
      wasteHub: 'JP Nagar 3rd Phase Auto-Tipper Depot',
      essentialFacilities: ['Aster RV Hospital', 'JP Nagar Green Line Station'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 53, gridLoadPct: 71, trafficIndexPct: 59, avgSpeedKmh: 24, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'hebbal',
    name: 'Hebbal',
    wardNumber: 'Ward 21',
    wardName: 'Hebbal',
    bbmpZone: 'Yelahanka',
    lat: 13.0358,
    lng: 77.5970,
    majorRoads: ['Bellary Road NH-44', 'Outer Ring Road North', 'Hebbal Flyover'],
    neighbors: ['rt-nagar', 'nagawara', 'yelahanka', 'malleshwaram'],
    infrastructure: {
      waterAsset: 'Hebbal Lake Buffer & Valley Catchment Drain',
      electricitySubstation: 'Hebbal 220kV Regional Grid Interchange',
      trafficCorridor: 'Hebbal Flyover Airport Interchange',
      wasteHub: 'Hebbal North Compactor Yard',
      essentialFacilities: ['Aster CMI Hospital', 'Manipal Hospital Hebbal'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 51, gridLoadPct: 70, trafficIndexPct: 64, avgSpeedKmh: 28, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'yelahanka',
    name: 'Yelahanka',
    wardNumber: 'Ward 4',
    wardName: 'Yelahanka Satellite Town',
    bbmpZone: 'Yelahanka',
    lat: 13.1007,
    lng: 77.5963,
    majorRoads: ['BB Road NH-44', 'Doddaballapur Road', 'Major Sandeep Unnikrishnan Rd'],
    neighbors: ['hebbal', 'thanisandra', 'devanahalli'],
    infrastructure: {
      waterAsset: 'Yelahanka Lake & Puttenahalli Stormwater Drain',
      electricitySubstation: 'Yelahanka 220/66kV Receiving Station',
      trafficCorridor: 'Yelahanka Nes Junction – Airport Expressway',
      wasteHub: 'Yelahanka Satellite Town MRF',
      essentialFacilities: ['Yelahanka General Hospital', 'BSF & Air Force Command Zone'],
    },
    baseline: { rainfallMm: 8, drainLoadPct: 44, gridLoadPct: 65, trafficIndexPct: 46, avgSpeedKmh: 33, wasteCollectionPct: 93, overflowBins: 0 },
  },
  {
    id: 'rajajinagar',
    name: 'Rajajinagar',
    wardNumber: 'Ward 99',
    wardName: 'Rajajinagar',
    bbmpZone: 'West',
    lat: 12.9982,
    lng: 77.5530,
    majorRoads: ['Dr Rajkumar Road', 'Chord Road', '1st Block 10th Main'],
    neighbors: ['malleshwaram', 'vijayanagar', 'majestic', 'peenya'],
    infrastructure: {
      waterAsset: 'Vrishabhavathi Tributary Box Drain',
      electricitySubstation: 'Rajajinagar Industrial Estate 66kV Hub',
      trafficCorridor: 'Navrang Circle – Chord Road',
      wasteHub: 'Rajajinagar West Transfer Yard',
      essentialFacilities: ['ESI Hospital Rajajinagar', 'Suguna Hospital'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 50, gridLoadPct: 73, trafficIndexPct: 57, avgSpeedKmh: 24, wasteCollectionPct: 92, overflowBins: 1 },
  },
  {
    id: 'vijayanagar',
    name: 'Vijayanagar',
    wardNumber: 'Ward 123',
    wardName: 'Vijayanagar',
    bbmpZone: 'West',
    lat: 12.9719,
    lng: 77.5332,
    majorRoads: ['Chord Road', 'Magadi Main Road', '80 Ft Rd Vijayanagar'],
    neighbors: ['rajajinagar', 'nagarbhavi', 'majestic', 'basavanagudi'],
    infrastructure: {
      waterAsset: 'Vijayanagar West Storm Collector',
      electricitySubstation: 'Vijayanagar 66kV Distribution Station',
      trafficCorridor: 'Vijayanagar Metro Hub – Chord Rd',
      wasteHub: 'Chord Rd Clean Sweep Hub',
      essentialFacilities: ['Vijayanagar Purple Line Hub', 'Maruthi Hospital'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 49, gridLoadPct: 69, trafficIndexPct: 56, avgSpeedKmh: 25, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'malleshwaram',
    name: 'Malleshwaram',
    wardNumber: 'Ward 45',
    wardName: 'Malleshwaram',
    bbmpZone: 'West',
    lat: 13.0055,
    lng: 77.5692,
    majorRoads: ['Sampige Road', 'Margosa Road', 'CV Raman Rd', 'Sankey Rd'],
    neighbors: ['rajajinagar', 'hebbal', 'rt-nagar', 'majestic', 'peenya'],
    infrastructure: {
      waterAsset: 'Sankey Tank Spillway & Sampige Storm Line',
      electricitySubstation: 'Malleshwaram 66kV Substation',
      trafficCorridor: 'Mekhri Circle – Sampige Green Line',
      wasteHub: '8th Cross Malleshwaram Eco-Hub',
      essentialFacilities: ['KC General Hospital', 'IISc Campus Grid'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 46, gridLoadPct: 66, trafficIndexPct: 53, avgSpeedKmh: 26, wasteCollectionPct: 95, overflowBins: 0 },
  },
  {
    id: 'banashankari',
    name: 'Banashankari',
    wardNumber: 'Ward 163',
    wardName: 'Katriguppe / Banashankari',
    bbmpZone: 'South',
    lat: 12.9255,
    lng: 77.5468,
    majorRoads: ['Outer Ring Road BSK', '100 Ft Ring Rd', 'Kanakapura Road'],
    neighbors: ['basavanagudi', 'jayanagar', 'jp-nagar', 'kengeri', 'nagarbhavi'],
    infrastructure: {
      waterAsset: 'Hosakerehalli–Vrishabhavathi South Channel',
      electricitySubstation: 'BSK 3rd Stage 66kV Station',
      trafficCorridor: 'Banashankari TTMC Bus & Metro Hub',
      wasteHub: 'BSK 2nd Stage Compactor Yard',
      essentialFacilities: ['BSK TTMC Transit Hub', 'Apollo Spectra South'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 55, gridLoadPct: 70, trafficIndexPct: 61, avgSpeedKmh: 23, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'basavanagudi',
    name: 'Basavanagudi',
    wardNumber: 'Ward 154',
    wardName: 'Basavanagudi',
    bbmpZone: 'South',
    lat: 12.9406,
    lng: 77.5738,
    majorRoads: ['Bull Temple Road', 'DVG Road', 'KR Road', 'Lalbagh West'],
    neighbors: ['jayanagar', 'banashankari', 'majestic', 'vijayanagar'],
    infrastructure: {
      waterAsset: 'Lalbagh Lake Overflow & Kempegowda Drain',
      electricitySubstation: 'NR Colony 66kV Urban Feeder',
      trafficCorridor: 'National College – Lalbagh Gate',
      wasteHub: 'Gandhi Bazaar Zero-Waste Hub',
      essentialFacilities: ['Victoria Hospital Precinct', 'BMS Medical & Engineering'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 43, gridLoadPct: 64, trafficIndexPct: 49, avgSpeedKmh: 27, wasteCollectionPct: 96, overflowBins: 0 },
  },
  {
    id: 'bellandur',
    name: 'Bellandur',
    wardNumber: 'Ward 150',
    wardName: 'Bellandur',
    bbmpZone: 'Mahadevapura',
    lat: 12.9279,
    lng: 77.6762,
    majorRoads: ['Outer Ring Road Bellandur', 'Ecospace Service Rd', 'Bellandur Main Rd'],
    neighbors: ['sarjapur-road', 'marathahalli', 'hsr-layout', 'koramangala'],
    infrastructure: {
      waterAsset: 'Bellandur Lake Weir & Eco-Drain Catchment',
      electricitySubstation: 'Bellandur–Iblur 66kV Tech Feeder',
      trafficCorridor: 'Iblur – Ecospace ORR Corridor',
      wasteHub: 'Bellandur Smart Compactor Transfer Point',
      essentialFacilities: ['Manipal Hospital Sarjapur-ORR', 'Cloudnine Bellandur'],
    },
    baseline: { rainfallMm: 15, drainLoadPct: 81, gridLoadPct: 78, trafficIndexPct: 74, avgSpeedKmh: 18, wasteCollectionPct: 82, overflowBins: 3 },
  },
  {
    id: 'sarjapur-road',
    name: 'Sarjapur Road',
    wardNumber: 'Ward 150B',
    wardName: 'Carmelaram / Sarjapur Corridor',
    bbmpZone: 'Mahadevapura',
    lat: 12.9102,
    lng: 77.6845,
    majorRoads: ['Sarjapur Main Road', 'Hadosiddapura Road', 'Doddakannelli Link'],
    neighbors: ['bellandur', 'hsr-layout', 'whitefield', 'electronic-city'],
    infrastructure: {
      waterAsset: 'Kaikondrahalli–Kasavanahalli Lake Chain Drain',
      electricitySubstation: 'Doddakannelli 66kV Substation',
      trafficCorridor: 'Wipro Gate – Carmelaram Crossing',
      wasteHub: 'Kaikondrahalli Commercial Sorting Depot',
      essentialFacilities: ['Motherhood Hospital Sarjapur', 'RGA Tech Park Emergency Bay'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 67, gridLoadPct: 75, trafficIndexPct: 70, avgSpeedKmh: 20, wasteCollectionPct: 86, overflowBins: 2 },
  },
  {
    id: 'kr-puram',
    name: 'KR Puram',
    wardNumber: 'Ward 52',
    wardName: 'K.R. Puram',
    bbmpZone: 'Mahadevapura',
    lat: 13.0012,
    lng: 77.6962,
    majorRoads: ['Old Madras Road NH-75', 'Outer Ring Road East', 'Hanging Bridge'],
    neighbors: ['mahadevapura', 'hoodi', 'hennur', 'cv-raman-nagar', 'nagawara'],
    infrastructure: {
      waterAsset: 'Vengaiah Lake Spillway & Tin Factory Storm Line',
      electricitySubstation: 'KR Puram 220kV Substation',
      trafficCorridor: 'Tin Factory – KR Puram Cable Bridge',
      wasteHub: 'KR Puram Market Compactor Yard',
      essentialFacilities: ['KR Puram Govt Hospital', 'Baiyappanahalli–KR Puram Metro'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 63, gridLoadPct: 77, trafficIndexPct: 76, avgSpeedKmh: 17, wasteCollectionPct: 88, overflowBins: 2 },
  },
  {
    id: 'mahadevapura',
    name: 'Mahadevapura',
    wardNumber: 'Ward 82',
    wardName: 'Garudacharpalya / Mahadevapura',
    bbmpZone: 'Mahadevapura',
    lat: 12.9879,
    lng: 77.6928,
    majorRoads: ['Outer Ring Road Mahadevapura', 'ITPL Road West', 'Phoenix Mall Corridor'],
    neighbors: ['kr-puram', 'hoodi', 'marathahalli', 'cv-raman-nagar', 'whitefield'],
    infrastructure: {
      waterAsset: 'Mahadevapura Lake & Bagmane Storm Drain',
      electricitySubstation: 'Garudacharpalya 66kV Substation',
      trafficCorridor: 'EMC–Bagmane World ORR Span',
      wasteHub: 'Garudacharpalya Transfer Station',
      essentialFacilities: ['Manipal Varthur-Mahadevapura Clinic', 'Singayyanapalya Metro'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 60, gridLoadPct: 75, trafficIndexPct: 69, avgSpeedKmh: 20, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'silk-board',
    name: 'Silk Board',
    wardNumber: 'Ward 173',
    wardName: 'Jakkasandra / Madivala',
    bbmpZone: 'Bommanahalli',
    lat: 12.9177,
    lng: 77.6238,
    majorRoads: ['Hosur Road', 'Outer Ring Road South', 'Silk Board Flyover Ramp'],
    neighbors: ['koramangala', 'hsr-layout', 'btm-layout', 'bommanahalli', 'electronic-city'],
    infrastructure: {
      waterAsset: 'Silk Board Junction Culvert & Madivala Weir',
      electricitySubstation: 'Madivala 66kV Grid Switchyard',
      trafficCorridor: 'Silk Board Multi-Level Interchange',
      wasteHub: 'Madivala Vegetable Market Transfer Point',
      essentialFacilities: ['St. John’s Trauma Center', 'Central Silk Board Transit Hub'],
    },
    baseline: { rainfallMm: 14, drainLoadPct: 82, gridLoadPct: 78, trafficIndexPct: 84, avgSpeedKmh: 13, wasteCollectionPct: 84, overflowBins: 2 },
  },
  {
    id: 'mg-road',
    name: 'MG Road',
    wardNumber: 'Ward 111',
    wardName: 'Shantala Nagar / CBD',
    bbmpZone: 'East',
    lat: 12.9756,
    lng: 77.6066,
    majorRoads: ['Mahatma Gandhi Road', 'Brigade Road', 'Residency Road', 'Kasturba Rd'],
    neighbors: ['indiranagar', 'majestic', 'koramangala', 'rt-nagar'],
    infrastructure: {
      waterAsset: 'Ulsoor–Cubbon Park CBD Underground Storm Trunk',
      electricitySubstation: 'MG Road 11kV Underground Smart Ring Vault',
      trafficCorridor: 'Trinity – Anil Kumble Circle Boulevard',
      wasteHub: 'CBD Zero-Litter Smart Compactor Pod',
      essentialFacilities: ['Bowring & Lady Curzon Hospital', 'Vidhana Soudha Command Zone'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 42, gridLoadPct: 62, trafficIndexPct: 46, avgSpeedKmh: 31, wasteCollectionPct: 97, overflowBins: 0 },
  },
  {
    id: 'majestic',
    name: 'Majestic',
    wardNumber: 'Ward 94',
    wardName: 'Gandhinagar / Kempegowda',
    bbmpZone: 'West',
    lat: 12.9767,
    lng: 77.5713,
    majorRoads: ['Tank Bund Road', 'KG Road', 'Gubbi Thotadappa Rd', 'Seshadri Rd'],
    neighbors: ['mg-road', 'malleshwaram', 'rajajinagar', 'vijayanagar', 'basavanagudi'],
    infrastructure: {
      waterAsset: 'Kempegowda Underpass Storm Pumping Station',
      electricitySubstation: 'Anand Rao Circle 66kV Transit Feeder',
      trafficCorridor: 'KSR Railway – BMTC Kempegowda Terminal',
      wasteHub: 'BMTC Central Transit Sorting Yard',
      essentialFacilities: ['Nadaprabhu Kempegowda Metro Interchange', 'Martha’s Hospital'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 58, gridLoadPct: 73, trafficIndexPct: 71, avgSpeedKmh: 18, wasteCollectionPct: 89, overflowBins: 2 },
  },
  {
    id: 'peenya',
    name: 'Peenya',
    wardNumber: 'Ward 41',
    wardName: 'Peenya Industrial Area',
    bbmpZone: 'Dasarahalli',
    lat: 13.0285,
    lng: 77.5197,
    majorRoads: ['Tumkur Road NH-48', 'Peenya 2nd Stage Main Rd', 'Jalahalli Cross'],
    neighbors: ['rajajinagar', 'malleshwaram', 'nagarbhavi'],
    infrastructure: {
      waterAsset: 'Yeshwanthpur–Peenya Industrial Trunk Drain',
      electricitySubstation: 'Peenya 220kV Industrial Bulk Grid',
      trafficCorridor: 'Goraguntepalya – Peenya Flyover',
      wasteHub: 'Peenya Industrial Hazardous & Dry Sorting Hub',
      essentialFacilities: ['People Tree Hospital', 'Peenya Green Line Depot'],
    },
    baseline: { rainfallMm: 8, drainLoadPct: 51, gridLoadPct: 83, trafficIndexPct: 65, avgSpeedKmh: 22, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'kengeri',
    name: 'Kengeri',
    wardNumber: 'Ward 159',
    wardName: 'Kengeri Satellite Town',
    bbmpZone: 'RR Nagar',
    lat: 12.9175,
    lng: 77.4832,
    majorRoads: ['Mysore Road NH-275', 'NICE Expressway West', 'Kengeri Outer Rd'],
    neighbors: ['nagarbhavi', 'banashankari'],
    infrastructure: {
      waterAsset: 'Vrishabhavathi Valley Weir & Kengeri Lake Basin',
      electricitySubstation: 'Kengeri 220kV Western Receiving Grid',
      trafficCorridor: 'Kengeri TTMC & Purple Line Terminal',
      wasteHub: 'Kengeri Compost & Bio-Processing Yard',
      essentialFacilities: ['BGS Gleneagles Global Hospital', 'Rajarajeshwari Medical Center'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 47, gridLoadPct: 63, trafficIndexPct: 48, avgSpeedKmh: 32, wasteCollectionPct: 92, overflowBins: 1 },
  },
  {
    id: 'nagarbhavi',
    name: 'Nagarbhavi',
    wardNumber: 'Ward 128',
    wardName: 'Nagarbhavi',
    bbmpZone: 'RR Nagar',
    lat: 12.9598,
    lng: 77.5117,
    majorRoads: ['Outer Ring Road West', 'Nagarbhavi Main Road', 'Papareddypalya Rd'],
    neighbors: ['vijayanagar', 'kengeri', 'banashankari', 'peenya'],
    infrastructure: {
      waterAsset: 'Ullal–Mallathahalli Lake Drain Connector',
      electricitySubstation: 'Nagarbhavi 66kV Ring Substation',
      trafficCorridor: 'Nagarbhavi Circle – BDA Complex Span',
      wasteHub: 'Nagarbhavi West Auto-Tipper Yard',
      essentialFacilities: ['Fortis Hospital Nagarbhavi', 'Bangalore University Campus'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 46, gridLoadPct: 65, trafficIndexPct: 54, avgSpeedKmh: 26, wasteCollectionPct: 93, overflowBins: 1 },
  },
  {
    id: 'rt-nagar',
    name: 'RT Nagar',
    wardNumber: 'Ward 33',
    wardName: 'Manorayanapalya / RT Nagar',
    bbmpZone: 'East',
    lat: 13.0247,
    lng: 77.5948,
    majorRoads: ['RT Nagar Main Road', 'Dinnur Main Rd', 'CBI Road'],
    neighbors: ['hebbal', 'malleshwaram', 'nagawara', 'mg-road'],
    infrastructure: {
      waterAsset: 'Hebbal–Ganganagar Storm Feeder Canal',
      electricitySubstation: 'Ganganagar 66kV Substation',
      trafficCorridor: 'CBI Junction – Mekhri Service Rd',
      wasteHub: 'RT Nagar BDA Complex Waste Point',
      essentialFacilities: ['Bangalore Baptist Hospital', 'RT Nagar Fire Unit'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 53, gridLoadPct: 69, trafficIndexPct: 57, avgSpeedKmh: 24, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'cv-raman-nagar',
    name: 'CV Raman Nagar',
    wardNumber: 'Ward 57',
    wardName: 'C.V. Raman Nagar',
    bbmpZone: 'East',
    lat: 12.9855,
    lng: 77.6639,
    majorRoads: ['Bagmane Tech Park Road', 'Surajandas Road', 'Old Madras Rd South'],
    neighbors: ['indiranagar', 'kr-puram', 'mahadevapura', 'marathahalli'],
    infrastructure: {
      waterAsset: 'Benniganahalli–Kaggadasapura Storm Line',
      electricitySubstation: 'DRDO–Kaggadasapura 66kV Substation',
      trafficCorridor: 'Byappanahalli – Bagmane Gate Corridor',
      wasteHub: 'CV Raman Nagar DRDO Perimeter Hub',
      essentialFacilities: ['CV Raman General Hospital', 'DRDO Complex Gate'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 54, gridLoadPct: 72, trafficIndexPct: 60, avgSpeedKmh: 23, wasteCollectionPct: 92, overflowBins: 1 },
  },
  {
    id: 'bommanahalli',
    name: 'Bommanahalli',
    wardNumber: 'Ward 175',
    wardName: 'Bommanahalli',
    bbmpZone: 'Bommanahalli',
    lat: 12.9030,
    lng: 77.6242,
    majorRoads: ['Hosur Main Road', 'Begur Road', 'Hongasandra Main Rd'],
    neighbors: ['silk-board', 'hsr-layout', 'electronic-city', 'btm-layout', 'arekere'],
    infrastructure: {
      waterAsset: 'Begur–Madivala Link Drain Canal',
      electricitySubstation: 'Bommanahalli 66/11kV Distribution Hub',
      trafficCorridor: 'Bommanahalli Signal – Garvebhavipalya',
      wasteHub: 'Hongasandra Garment Sector Transfer Station',
      essentialFacilities: ['Prashanth Hospital', 'Yellow Line Bommanahalli Station'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 67, gridLoadPct: 74, trafficIndexPct: 69, avgSpeedKmh: 19, wasteCollectionPct: 86, overflowBins: 2 },
  },
  {
    id: 'arekere',
    name: 'Arekere',
    wardNumber: 'Ward 193',
    wardName: 'Arakere / Bannerghatta Belt',
    bbmpZone: 'Bommanahalli',
    lat: 12.8856,
    lng: 77.5967,
    majorRoads: ['Bannerghatta Main Road', 'Arekere MICO Layout Rd', 'Hulimavu Link'],
    neighbors: ['jp-nagar', 'bommanahalli', 'electronic-city', 'btm-layout'],
    infrastructure: {
      waterAsset: 'Arekere–Hulimavu Lake Spillway Drain',
      electricitySubstation: 'Hulimavu 220/66kV Substation',
      trafficCorridor: 'IIMB – Meenakshi Mall Bannerghatta Spine',
      wasteHub: 'Arekere Micro-Composting Center',
      essentialFacilities: ['Fortis Hospital Bannerghatta', 'Apollo Hospitals Bannerghatta'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 57, gridLoadPct: 71, trafficIndexPct: 64, avgSpeedKmh: 21, wasteCollectionPct: 89, overflowBins: 1 },
  },
  {
    id: 'kadugodi',
    name: 'Kadugodi',
    wardNumber: 'Ward 83',
    wardName: 'Kadugodi',
    bbmpZone: 'Mahadevapura',
    lat: 12.9990,
    lng: 77.7610,
    majorRoads: ['Whitefield–Hoskote Main Rd', 'Kadugodi Railway Overbridge', 'Belthur Rd'],
    neighbors: ['whitefield', 'hoodi'],
    infrastructure: {
      waterAsset: 'Kadugodi–Belthur Stormwater Retention Pond',
      electricitySubstation: 'Kadugodi 66kV Metro Traction Substation',
      trafficCorridor: 'Kadugodi Tree Park Metro Terminal',
      wasteHub: 'Kadugodi East Solid Waste Processing Depot',
      essentialFacilities: ['Whitefield Railway Station', 'Purple Line Kadugodi Terminal'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 49, gridLoadPct: 73, trafficIndexPct: 54, avgSpeedKmh: 27, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'hoodi',
    name: 'Hoodi',
    wardNumber: 'Ward 54',
    wardName: 'Hoodi',
    bbmpZone: 'Mahadevapura',
    lat: 12.9922,
    lng: 77.7159,
    majorRoads: ['ITPL Main Road', 'Hoodi Circle', 'Graphite India Link'],
    neighbors: ['whitefield', 'mahadevapura', 'kr-puram', 'kadugodi'],
    infrastructure: {
      waterAsset: 'Hoodi–Seetharampalya Storm Channel',
      electricitySubstation: 'Hoodi 220kV Major Grid Station',
      trafficCorridor: 'Hoodi Junction – Metro Station Loop',
      wasteHub: 'Hoodi Industrial & Residential Waste Center',
      essentialFacilities: ['Hoodi Halt Rail Link', 'RxDx Healthcare Hub'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 55, gridLoadPct: 80, trafficIndexPct: 63, avgSpeedKmh: 22, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'thanisandra',
    name: 'Thanisandra',
    wardNumber: 'Ward 6',
    wardName: 'Thanisandra',
    bbmpZone: 'Yelahanka',
    lat: 13.0588,
    lng: 77.6305,
    majorRoads: ['Thanisandra Main Road', 'Manyata Tech Back Gate Rd', 'PRR North Connector'],
    neighbors: ['yelahanka', 'nagawara', 'hennur', 'hebbal'],
    infrastructure: {
      waterAsset: 'Rachenahalli–Dasarahalli Lake Storm Drain',
      electricitySubstation: 'Thanisandra 66kV Substation',
      trafficCorridor: 'Bhartiya City – Elements Mall Spine',
      wasteHub: 'Thanisandra Ward Transfer Yard',
      essentialFacilities: ['Regal Hospital Thanisandra', 'Manyata North Access'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 52, gridLoadPct: 72, trafficIndexPct: 59, avgSpeedKmh: 24, wasteCollectionPct: 89, overflowBins: 1 },
  },
  {
    id: 'hennur',
    name: 'Hennur',
    wardNumber: 'Ward 24',
    wardName: 'HBR Layout / Hennur',
    bbmpZone: 'East',
    lat: 13.0454,
    lng: 77.6494,
    majorRoads: ['Hennur–Bagalur Airport Link Rd', 'Outer Ring Rd Hennur Cross', 'Kothanur Rd'],
    neighbors: ['nagawara', 'thanisandra', 'kr-puram'],
    infrastructure: {
      waterAsset: 'Hennur–Horamavu Stormwater Basin',
      electricitySubstation: 'Hennur Cross 66kV Substation',
      trafficCorridor: 'Hennur Flyover – ORR Interchange',
      wasteHub: 'HBR Layout Compactor Hub',
      essentialFacilities: ['Cratis Hospital Hennur', 'North East Fire Tender Base'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 56, gridLoadPct: 70, trafficIndexPct: 61, avgSpeedKmh: 23, wasteCollectionPct: 88, overflowBins: 1 },
  },
  {
    id: 'nagawara',
    name: 'Nagawara',
    wardNumber: 'Ward 23',
    wardName: 'Nagawara / Manyata',
    bbmpZone: 'Yelahanka',
    lat: 13.0445,
    lng: 77.6203,
    majorRoads: ['Outer Ring Road Manyata', 'Nagawara Junction', 'Veerannapalya Rd'],
    neighbors: ['hebbal', 'thanisandra', 'hennur', 'rt-nagar', 'kr-puram'],
    infrastructure: {
      waterAsset: 'Nagawara Lake Overflow Canal & Manyata Sump',
      electricitySubstation: 'Manyata 220kV Tech Park Substation',
      trafficCorridor: 'Manyata Tech Park – Nagawara Flyover',
      wasteHub: 'Nagawara ORR Sanitation Hub',
      essentialFacilities: ['Manipal North / Regal Care', 'Blue–Pink Line Interchange'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 64, gridLoadPct: 77, trafficIndexPct: 68, avgSpeedKmh: 20, wasteCollectionPct: 89, overflowBins: 2 },
  },
  {
    id: 'devanahalli',
    name: 'Devanahalli',
    wardNumber: 'KIA Region',
    wardName: 'Devanahalli / Kempegowda Airport',
    bbmpZone: 'North / Airport',
    lat: 13.2471,
    lng: 77.7130,
    majorRoads: ['NH-44 Airport Expressway', 'Satellite Town Ring Road', 'KIA Terminal Approach'],
    neighbors: ['yelahanka', 'thanisandra'],
    infrastructure: {
      waterAsset: 'Devanahalli Catchment & Airport Storm Reservoir',
      electricitySubstation: 'Devanahalli 220kV Aerospace & KIA Grid',
      trafficCorridor: 'Sadahalli Toll – Kempegowda Airport Expressway',
      wasteHub: 'KIADB North Eco-Waste Processing Park',
      essentialFacilities: ['Kempegowda International Airport (BLR)', 'Akash Hospital Devanahalli'],
    },
    baseline: { rainfallMm: 7, drainLoadPct: 38, gridLoadPct: 66, trafficIndexPct: 38, avgSpeedKmh: 48, wasteCollectionPct: 95, overflowBins: 0 },
  },
  {
    id: 'shivajinagar',
    name: 'Shivajinagar',
    wardNumber: 'Ward 92',
    wardName: 'Shivajinagar',
    bbmpZone: 'East',
    lat: 12.9857,
    lng: 77.6057,
    majorRoads: ['Broadway Rd', 'Queens Rd', 'Lady Curzon Rd', 'St. John’s Church Rd'],
    neighbors: ['mg-road', 'ulsoor', 'frazer-town', 'majestic'],
    infrastructure: {
      waterAsset: 'Miller Tank Bund Stormwater Drain',
      electricitySubstation: 'Shivajinagar 66/11kV Central Substation',
      trafficCorridor: 'Shivajinagar BMTC Bus Stand – Queens Circle',
      wasteHub: 'Russell Market Transfer Station',
      essentialFacilities: ['Bowring & Lady Curzon Hospital', 'Shivajinagar Bus Terminus'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 63, gridLoadPct: 78, trafficIndexPct: 75, avgSpeedKmh: 16, wasteCollectionPct: 86, overflowBins: 3 },
  },
  {
    id: 'sadashivanagar',
    name: 'Sadashivanagar',
    wardNumber: 'Ward 35',
    wardName: 'Aramane Nagar / Sadashivanagar',
    bbmpZone: 'West',
    lat: 13.0068,
    lng: 77.5813,
    majorRoads: ['Sankey Rd', 'CV Raman Ave', 'Bellary Rd Mekhri Approach'],
    neighbors: ['malleshwaram', 'rt-nagar', 'hebbal', 'yeswanthpur'],
    infrastructure: {
      waterAsset: 'Sankey Tank Overflow Spillway',
      electricitySubstation: 'Palace Grounds 66kV Substation',
      trafficCorridor: 'Mekhri Circle – Bhashyam Circle',
      wasteHub: 'Sadashivanagar Green Waste Depot',
      essentialFacilities: ['IISc Campus Clinic', 'MS Ramaiah Campus Approach'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 48, gridLoadPct: 68, trafficIndexPct: 58, avgSpeedKmh: 26, wasteCollectionPct: 94, overflowBins: 0 },
  },
  {
    id: 'ulsoor',
    name: 'Ulsoor (Halasuru)',
    wardNumber: 'Ward 90',
    wardName: 'Halasuru',
    bbmpZone: 'East',
    lat: 12.9817,
    lng: 77.6285,
    majorRoads: ['Ulsoor Lake Rd', 'Cambridge Rd', 'Old Madras Rd Halasuru'],
    neighbors: ['mg-road', 'indiranagar', 'shivajinagar', 'domlur', 'frazer-town'],
    infrastructure: {
      waterAsset: 'Halasuru Lake Feeder Canal & Weir',
      electricitySubstation: 'Ulsoor 66/11kV BESCOM Station',
      trafficCorridor: 'Trinity Circle – Halasuru Metro Corridor',
      wasteHub: 'Cambridge Layout Transfer Hub',
      essentialFacilities: ['Lakeside Hospital', 'Halasuru Metro Station'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 61, gridLoadPct: 75, trafficIndexPct: 69, avgSpeedKmh: 20, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'frazer-town',
    name: 'Frazer Town (Pulikeshinagar)',
    wardNumber: 'Ward 78',
    wardName: 'Pulikeshinagar',
    bbmpZone: 'East',
    lat: 12.9968,
    lng: 77.6130,
    majorRoads: ['Mosque Rd', 'MM Rd', 'Netaji Rd', 'Pottery Rd'],
    neighbors: ['shivajinagar', 'ulsoor', 'rt-nagar', 'banaswadi'],
    infrastructure: {
      waterAsset: 'Coles Park Catchment Storm Drain',
      electricitySubstation: 'Pulikeshinagar 66kV Substation',
      trafficCorridor: 'Coles Road – Cantonment Flyover',
      wasteHub: 'Frazer Town Civic Sanitation Yard',
      essentialFacilities: ['Santosh Hospital', 'Bengaluru East Railway Station'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 57, gridLoadPct: 73, trafficIndexPct: 65, avgSpeedKmh: 21, wasteCollectionPct: 88, overflowBins: 2 },
  },
  {
    id: 'domlur',
    name: 'Domlur',
    wardNumber: 'Ward 112',
    wardName: 'Domlur',
    bbmpZone: 'East',
    lat: 12.9610,
    lng: 77.6387,
    majorRoads: ['Inner Ring Rd Domlur', 'Old Airport Rd', '100 Feet Rd Junction'],
    neighbors: ['indiranagar', 'koramangala', 'ulsoor', 'cv-raman-nagar', 'marathahalli'],
    infrastructure: {
      waterAsset: 'Domlur Flyover Sump & Ejipura SWD Link',
      electricitySubstation: 'EGL / Domlur 66kV Substation',
      trafficCorridor: 'Domlur Flyover – Old Airport Road',
      wasteHub: 'Domlur 2nd Stage Compactor Yard',
      essentialFacilities: ['Command Hospital Air Force', 'HAL Airport Emergency Hub'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 66, gridLoadPct: 77, trafficIndexPct: 71, avgSpeedKmh: 19, wasteCollectionPct: 89, overflowBins: 1 },
  },
  {
    id: 'shanthinagar',
    name: 'Shanthinagar',
    wardNumber: 'Ward 117',
    wardName: 'Shanthi Nagar',
    bbmpZone: 'South',
    lat: 12.9569,
    lng: 77.5968,
    majorRoads: ['KH Double Rd', 'Richmond Rd', 'Langford Rd', 'Hosur Rd Wilson Garden'],
    neighbors: ['mg-road', 'koramangala', 'jayanagar', 'basavanagudi', 'madiwala'],
    infrastructure: {
      waterAsset: 'Shanthinagar Valley Storm Channel',
      electricitySubstation: 'Richmond Town – Shanthinagar 66kV Grid',
      trafficCorridor: 'Shanthinagar TTMC – Double Road',
      wasteHub: 'Wilson Garden Solid Waste Yard',
      essentialFacilities: ['St. Martha’s / HCG Hub', 'BMTC Central HQ & TTMC'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 64, gridLoadPct: 76, trafficIndexPct: 72, avgSpeedKmh: 18, wasteCollectionPct: 90, overflowBins: 2 },
  },
  {
    id: 'chamrajpet',
    name: 'Chamrajpet',
    wardNumber: 'Ward 140',
    wardName: 'Chamarajapet',
    bbmpZone: 'South',
    lat: 12.9571,
    lng: 77.5625,
    majorRoads: ['Bull Temple Rd', 'Pampa Mahakavi Rd', 'Mysore Rd Flyover Approach'],
    neighbors: ['majestic', 'chikpet', 'basavanagudi', 'vijayanagar'],
    infrastructure: {
      waterAsset: 'Vrishabhavathi Tributary Drain',
      electricitySubstation: 'Chamrajpet 66kV BESCOM Grid',
      trafficCorridor: 'Sirsi Circle – Royan Circle Flyover',
      wasteHub: 'Chamrajpet Transfer Depot',
      essentialFacilities: ['Victoria Hospital Campus', 'KIMS Medical Center'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 62, gridLoadPct: 74, trafficIndexPct: 69, avgSpeedKmh: 19, wasteCollectionPct: 87, overflowBins: 2 },
  },
  {
    id: 'chikpet',
    name: 'Chikpet / KR Market',
    wardNumber: 'Ward 109',
    wardName: 'Chickpete',
    bbmpZone: 'West',
    lat: 12.9685,
    lng: 77.5774,
    majorRoads: ['Avenue Rd', 'KG Rd', 'KR Market Flyover', 'J.C. Rd'],
    neighbors: ['majestic', 'chamrajpet', 'mg-road', 'basavanagudi'],
    infrastructure: {
      waterAsset: 'Dharmambudhi Historic Storm Culvert',
      electricitySubstation: 'City Market 66kV Underground Feeder',
      trafficCorridor: 'KR Market – Town Hall Arterial',
      wasteHub: 'KR Market Wholesale Bio-Waste Plant',
      essentialFacilities: ['Victoria & Vani Vilas Hospitals', 'KR Market Metro Station'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 65, gridLoadPct: 79, trafficIndexPct: 79, avgSpeedKmh: 14, wasteCollectionPct: 81, overflowBins: 4 },
  },
  {
    id: 'yeswanthpur',
    name: 'Yeswanthpur',
    wardNumber: 'Ward 37',
    wardName: 'Yeshwanthpura',
    bbmpZone: 'West',
    lat: 13.0250,
    lng: 77.5340,
    majorRoads: ['Tumkur Rd NH-48', 'CV Raman Rd', 'Yeswanthpur Flyover'],
    neighbors: ['peenya', 'malleshwaram', 'rajajinagar', 'mathikere', 'sadashivanagar'],
    infrastructure: {
      waterAsset: 'Yeswanthpur Railway Underpass Sump',
      electricitySubstation: 'Yeswanthpur 220/66kV Receiving Station',
      trafficCorridor: 'Gorguntepalya – Yeswanthpur Circle',
      wasteHub: 'APMC Yeswanthpur Organic Hub',
      essentialFacilities: ['Sparsh Hospital Yeswanthpur', 'Yeswanthpur Railway & Metro Hub'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 61, gridLoadPct: 82, trafficIndexPct: 74, avgSpeedKmh: 18, wasteCollectionPct: 87, overflowBins: 2 },
  },
  {
    id: 'mathikere',
    name: 'Mathikere',
    wardNumber: 'Ward 36',
    wardName: 'Mattikere',
    bbmpZone: 'West',
    lat: 13.0334,
    lng: 77.5582,
    majorRoads: ['MSR Rd', 'Gokula Main Rd', 'New BEL Rd'],
    neighbors: ['yeswanthpur', 'sadashivanagar', 'sanjaynagar', 'malleshwaram'],
    infrastructure: {
      waterAsset: 'BEL–Mathikere Stormwater Canal',
      electricitySubstation: 'Mathikere 66kV Substation',
      trafficCorridor: 'Ramaiah Junction – BEL Circle',
      wasteHub: 'Mathikere Ward Transfer Bay',
      essentialFacilities: ['M.S. Ramaiah Memorial Hospital', 'IISc North Gate'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 56, gridLoadPct: 73, trafficIndexPct: 64, avgSpeedKmh: 22, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'mahalakshmi-layout',
    name: 'Mahalakshmi Layout',
    wardNumber: 'Ward 68',
    wardName: 'Mahalakshmipura',
    bbmpZone: 'West',
    lat: 13.0124,
    lng: 77.5430,
    majorRoads: ['West of Chord Rd', 'Dr. Rajkumar Rd', 'Pipeline Rd'],
    neighbors: ['rajajinagar', 'yeswanthpur', 'malleshwaram', 'basaveshwaranagar'],
    infrastructure: {
      waterAsset: 'Nandini–Mahalakshmi Valley Drain',
      electricitySubstation: 'Mahalakshmi Layout 66kV Station',
      trafficCorridor: 'Iskcon – Mahalakshmi Metro Corridor',
      wasteHub: 'Mahalakshmipura Eco Yard',
      essentialFacilities: ['Metro Green Line Hub', 'West Fire Sub-Station'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 54, gridLoadPct: 71, trafficIndexPct: 61, avgSpeedKmh: 24, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'sanjaynagar',
    name: 'Sanjaynagar',
    wardNumber: 'Ward 19',
    wardName: 'Sanjayanagara',
    bbmpZone: 'Yelahanka',
    lat: 13.0359,
    lng: 77.5818,
    majorRoads: ['New BEL Rd', 'Sanjaynagar Main Rd', 'RMV 2nd Stage'],
    neighbors: ['hebbal', 'rt-nagar', 'mathikere', 'sadashivanagar'],
    infrastructure: {
      waterAsset: 'Hebbal–Sanjaynagar Feeder Culvert',
      electricitySubstation: 'RMV 66/11kV BESCOM Station',
      trafficCorridor: 'CPRI Gate – Sanjaynagar Underpass',
      wasteHub: 'RMV 2nd Stage Compactor Point',
      essentialFacilities: ['RMV Hospital', 'CPRI Research Grid Campus'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 55, gridLoadPct: 72, trafficIndexPct: 60, avgSpeedKmh: 24, wasteCollectionPct: 92, overflowBins: 1 },
  },
  {
    id: 'sahakaranagar',
    name: 'Sahakaranagar',
    wardNumber: 'Ward 8',
    wardName: 'Kodigehalli / Sahakaranagar',
    bbmpZone: 'Yelahanka',
    lat: 13.0623,
    lng: 77.5871,
    majorRoads: ['Sahakaranagar Main Rd', 'NH-44 Bellary Rd', 'Kodigehalli Gate'],
    neighbors: ['hebbal', 'yelahanka', 'jakkur', 'sanjaynagar'],
    infrastructure: {
      waterAsset: 'Kodigehalli Lake Stormwater Channel',
      electricitySubstation: 'Kodigehalli 66kV Grid Station',
      trafficCorridor: 'Kodigehalli Flyover – Airport Expressway',
      wasteHub: 'Sahakaranagar Civic Sorting Hub',
      essentialFacilities: ['Aster CMI Hospital', 'Kodigehalli Fire Base'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 51, gridLoadPct: 70, trafficIndexPct: 58, avgSpeedKmh: 27, wasteCollectionPct: 93, overflowBins: 1 },
  },
  {
    id: 'jakkur',
    name: 'Jakkur',
    wardNumber: 'Ward 5',
    wardName: 'Jakkuru',
    bbmpZone: 'Yelahanka',
    lat: 13.0785,
    lng: 77.6066,
    majorRoads: ['Jakkur Aerodrome Rd', 'Thanisandra Rd', 'NH-44 Service Rd'],
    neighbors: ['yelahanka', 'sahakaranagar', 'thanisandra', 'hebbal'],
    infrastructure: {
      waterAsset: 'Jakkur Lake Wetland & Bio-STP Basin',
      electricitySubstation: 'Jakkur 66/11kV Aerodrome Substation',
      trafficCorridor: 'Allalasandra – Jakkur Cross NH-44',
      wasteHub: 'Jakkur Bio-Waste Processing Center',
      essentialFacilities: ['Jakkur Aerodrome Emergency Strip', 'North Trauma Care'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 49, gridLoadPct: 68, trafficIndexPct: 52, avgSpeedKmh: 31, wasteCollectionPct: 93, overflowBins: 0 },
  },
  {
    id: 'bagalur',
    name: 'Bagalur',
    wardNumber: 'North Outer',
    wardName: 'Bagalur Aerospace Park',
    bbmpZone: 'North / Airport',
    lat: 13.1336,
    lng: 77.6695,
    majorRoads: ['Bagalur–Yelahanka Rd', 'KIADB Aerospace Rd', 'Hennur–Bagalur Link'],
    neighbors: ['yelahanka', 'thanisandra', 'devanahalli', 'hennur'],
    infrastructure: {
      waterAsset: 'Bagalur Lake Catchment Canal',
      electricitySubstation: 'KIADB Aerospace 220kV Substation',
      trafficCorridor: 'Bagalur Cross – Airport South Perimeter',
      wasteHub: 'Bagalur North Transfer Park',
      essentialFacilities: ['KIADB Emergency Medical Wing', 'North Aerospace Fire Unit'],
    },
    baseline: { rainfallMm: 8, drainLoadPct: 43, gridLoadPct: 67, trafficIndexPct: 45, avgSpeedKmh: 38, wasteCollectionPct: 94, overflowBins: 0 },
  },
  {
    id: 'banaswadi',
    name: 'Banaswadi',
    wardNumber: 'Ward 27',
    wardName: 'Banaswadi',
    bbmpZone: 'East',
    lat: 13.0104,
    lng: 77.6512,
    majorRoads: ['100 Feet Rd Banaswadi', 'ORR Horamavu Junction', 'Banaswadi Railway Rd'],
    neighbors: ['kalyan-nagar', 'kammanahalli', 'kr-puram', 'frazer-town', 'cv-raman-nagar'],
    infrastructure: {
      waterAsset: 'Banaswadi Railway Underpass Storm Drain',
      electricitySubstation: 'Banaswadi 66/11kV Substation',
      trafficCorridor: 'Banaswadi – Kasturi Nagar ORR',
      wasteHub: 'Subbayyanapalya Transfer Station',
      essentialFacilities: ['Banaswadi Railway Hub', 'Specialist Hospital East'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 63, gridLoadPct: 76, trafficIndexPct: 69, avgSpeedKmh: 20, wasteCollectionPct: 87, overflowBins: 2 },
  },
  {
    id: 'kalyan-nagar',
    name: 'Kalyan Nagar',
    wardNumber: 'Ward 28',
    wardName: 'Horamavu / HRBR',
    bbmpZone: 'East',
    lat: 13.0252,
    lng: 77.6433,
    majorRoads: ['80 Feet Rd HRBR', 'Outer Ring Rd Kalyan Nagar', 'CMR Rd'],
    neighbors: ['kammanahalli', 'banaswadi', 'hennur', 'horamavu'],
    infrastructure: {
      waterAsset: 'HRBR Layout Stormwater Culvert',
      electricitySubstation: 'HRBR 66kV BESCOM Grid',
      trafficCorridor: 'Kalyan Nagar Flyover – ORR',
      wasteHub: 'HRBR 2nd Block Sanitation Hub',
      essentialFacilities: ['Cloudnine HRBR', 'East Traffic Control Desk'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 58, gridLoadPct: 74, trafficIndexPct: 66, avgSpeedKmh: 21, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'kammanahalli',
    name: 'Kammanahalli',
    wardNumber: 'Ward 29',
    wardName: 'Kacharakanahalli',
    bbmpZone: 'East',
    lat: 13.0159,
    lng: 77.6379,
    majorRoads: ['Kammanahalli Main Rd', 'St. Thomas Town Rd', 'Hennur Main Approach'],
    neighbors: ['kalyan-nagar', 'banaswadi', 'frazer-town', 'nagawara'],
    infrastructure: {
      waterAsset: 'Kacharakanahalli Storm Canal',
      electricitySubstation: 'Kammanahalli Feeder Station',
      trafficCorridor: 'Lingarajapuram Flyover – Kammanahalli Rd',
      wasteHub: 'Kammanahalli Commercial Transfer Bay',
      essentialFacilities: ['North-East Health Clinic', 'Banaswadi Fire Station'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 60, gridLoadPct: 75, trafficIndexPct: 67, avgSpeedKmh: 20, wasteCollectionPct: 86, overflowBins: 2 },
  },
  {
    id: 'horamavu',
    name: 'Horamavu',
    wardNumber: 'Ward 25',
    wardName: 'Horamavu',
    bbmpZone: 'Mahadevapura',
    lat: 13.0273,
    lng: 77.6615,
    majorRoads: ['Horamavu Main Rd', 'Agara Lake Rd', 'ORR Ramamurthy Cross'],
    neighbors: ['kalyan-nagar', 'ramamurthy-nagar', 'hennur', 'kr-puram'],
    infrastructure: {
      waterAsset: 'Horamavu Agara Lake Overflow Channel',
      electricitySubstation: 'Horamavu 66kV Receiving Grid',
      trafficCorridor: 'Horamavu Underpass – ORR Service Rd',
      wasteHub: 'Horamavu Agara Sanitation Yard',
      essentialFacilities: ['Zion Medical Center', 'East Perimeter Clinic'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 68, gridLoadPct: 75, trafficIndexPct: 68, avgSpeedKmh: 19, wasteCollectionPct: 85, overflowBins: 2 },
  },
  {
    id: 'ramamurthy-nagar',
    name: 'Ramamurthy Nagar',
    wardNumber: 'Ward 26',
    wardName: 'Ramamurthy Nagar',
    bbmpZone: 'Mahadevapura',
    lat: 13.0163,
    lng: 77.6785,
    majorRoads: ['Ramamurthy Nagar Main Rd', 'TC Palya Rd', 'ORR KR Puram Approach'],
    neighbors: ['kr-puram', 'horamavu', 'banaswadi', 'hoodi'],
    infrastructure: {
      waterAsset: 'Kalkere–Ramamurthy Lake Link Drain',
      electricitySubstation: 'NRI Layout 66kV Substation',
      trafficCorridor: 'Kasturi Nagar – KR Puram Railway Underpass',
      wasteHub: 'TC Palya Waste Transfer Center',
      essentialFacilities: ['Koshys Multispecialty Hospital', 'East Rail Relief Hub'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 65, gridLoadPct: 76, trafficIndexPct: 70, avgSpeedKmh: 19, wasteCollectionPct: 86, overflowBins: 2 },
  },
  {
    id: 'varthur',
    name: 'Varthur',
    wardNumber: 'Ward 149',
    wardName: 'Varthur',
    bbmpZone: 'Mahadevapura',
    lat: 12.9406,
    lng: 77.7469,
    majorRoads: ['Varthur Main Rd', 'SH-35 Gunjur Rd', 'Whitefield–Sarjapur Link'],
    neighbors: ['whitefield', 'marathahalli', 'bellandur', 'sarjapur-road', 'kadugodi'],
    infrastructure: {
      waterAsset: 'Varthur Lake Main Weir & South Feeder',
      electricitySubstation: 'Varthur Kodi 66/11kV Grid Station',
      trafficCorridor: 'Varthur Kodi – Balagere T-Junction',
      wasteHub: 'Gunjur Solid Waste Transfer Hub',
      essentialFacilities: ['Columbia Asia / Manipal Varthur', 'East Lake Command Post'],
    },
    baseline: { rainfallMm: 13, drainLoadPct: 72, gridLoadPct: 77, trafficIndexPct: 74, avgSpeedKmh: 16, wasteCollectionPct: 84, overflowBins: 3 },
  },
  {
    id: 'brookefield',
    name: 'Brookefield / Kundalahalli',
    wardNumber: 'Ward 85',
    wardName: 'Doddanekundi / Kundalahalli',
    bbmpZone: 'Mahadevapura',
    lat: 12.9665,
    lng: 77.7176,
    majorRoads: ['ITPL Main Rd Kundalahalli', 'AECS Layout Rd', 'BEML Layout Rd'],
    neighbors: ['whitefield', 'marathahalli', 'mahadevapura', 'hoodi'],
    infrastructure: {
      waterAsset: 'Kundalahalli Lake Gate & Storm Drain',
      electricitySubstation: 'Brookefield 66kV Tech Corridor Station',
      trafficCorridor: 'Kundalahalli Gate – Graphyte India Flyover',
      wasteHub: 'AECS Layout Compactor Yard',
      essentialFacilities: ['Brookefield Hospital', 'Kundalahalli Metro Station'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 64, gridLoadPct: 81, trafficIndexPct: 75, avgSpeedKmh: 17, wasteCollectionPct: 88, overflowBins: 2 },
  },
  {
    id: 'madiwala',
    name: 'Madiwala',
    wardNumber: 'Ward 172',
    wardName: 'Madivala',
    bbmpZone: 'Bommanahalli',
    lat: 12.9212,
    lng: 77.6175,
    majorRoads: ['Hosur Rd Madiwala', 'BTM 100ft Approach', 'Madiwala Market Rd'],
    neighbors: ['koramangala', 'silk-board', 'btm-layout', 'shanthinagar'],
    infrastructure: {
      waterAsset: 'Madiwala Lake Surplus Weir & Underpass Sump',
      electricitySubstation: 'Madiwala 66kV BESCOM Station',
      trafficCorridor: 'St. John’s – Madiwala Checkpost',
      wasteHub: 'Madiwala Vegetable Market Bio-Composter',
      essentialFacilities: ['St. John’s Emergency', 'Madiwala Intercity Bus Hub'],
    },
    baseline: { rainfallMm: 13, drainLoadPct: 71, gridLoadPct: 79, trafficIndexPct: 78, avgSpeedKmh: 15, wasteCollectionPct: 84, overflowBins: 3 },
  },
  {
    id: 'bannerghatta-road',
    name: 'Bannerghatta Road (Hulimavu)',
    wardNumber: 'Ward 193',
    wardName: 'Arakere / Hulimavu',
    bbmpZone: 'Bommanahalli',
    lat: 12.8780,
    lng: 77.5965,
    majorRoads: ['Bannerghatta Main Rd', 'Meenakshi Mall Stretch', 'NICE Link Hulimavu'],
    neighbors: ['arekere', 'jp-nagar', 'begur', 'btm-layout'],
    infrastructure: {
      waterAsset: 'Hulimavu Lake Outlet & Bannerghatta Box Drain',
      electricitySubstation: 'Hulimavu 220/66kV Substation',
      trafficCorridor: 'IIMB – Meenakshi Temple Metro Corridor',
      wasteHub: 'Gottigere Sanitation Hub',
      essentialFacilities: ['Fortis & Apollo Hospitals BG Rd', 'Pink Line Metro Corridor'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 66, gridLoadPct: 77, trafficIndexPct: 73, avgSpeedKmh: 18, wasteCollectionPct: 87, overflowBins: 2 },
  },
  {
    id: 'begur',
    name: 'Begur',
    wardNumber: 'Ward 192',
    wardName: 'Beguru',
    bbmpZone: 'Bommanahalli',
    lat: 12.8778,
    lng: 77.6285,
    majorRoads: ['Begur–Koppa Rd', 'Hongasandra–Begur Link', 'Hosur Rd Singasandra'],
    neighbors: ['bommanahalli', 'arekere', 'electronic-city', 'bannerghatta-road', 'hsr-layout'],
    infrastructure: {
      waterAsset: 'Begur Lake Basin & South Stormwater Canal',
      electricitySubstation: 'Begur 66kV Receiving Station',
      trafficCorridor: 'Singasandra – Begur Main Arterial',
      wasteHub: 'Begur Ward Processing Facility',
      essentialFacilities: ['South Emergency Relief Post', 'Kudlu Gate Metro Access'],
    },
    baseline: { rainfallMm: 12, drainLoadPct: 65, gridLoadPct: 73, trafficIndexPct: 65, avgSpeedKmh: 21, wasteCollectionPct: 85, overflowBins: 2 },
  },
  {
    id: 'rr-nagar',
    name: 'Rajarajeshwari Nagar',
    wardNumber: 'Ward 160',
    wardName: 'Rajarajeshwari Nagara',
    bbmpZone: 'RR Nagar',
    lat: 12.9279,
    lng: 77.5204,
    majorRoads: ['Mysore Rd RR Nagar Arch', 'BEML Layout Rd', 'Pattanagere Rd'],
    neighbors: ['kengeri', 'nagarbhavi', 'vijayanagar', 'uttarahalli'],
    infrastructure: {
      waterAsset: 'Vrishabhavathi West Basin & BEML Culvert',
      electricitySubstation: 'RR Nagar 66/11kV Substation',
      trafficCorridor: 'RR Nagar Metro – Mysore Road Expressway',
      wasteHub: 'Pattanagere Solid Waste Yard',
      essentialFacilities: ['BGS Gleneagles Global Hospital', 'RR Nagar Metro Station'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 55, gridLoadPct: 72, trafficIndexPct: 59, avgSpeedKmh: 25, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'uttarahalli',
    name: 'Uttarahalli',
    wardNumber: 'Ward 184',
    wardName: 'Uttarahalli',
    bbmpZone: 'RR Nagar',
    lat: 12.9056,
    lng: 77.5456,
    majorRoads: ['Uttarahalli Main Rd', 'Subramanyapura Rd', 'Chikkalasandra Rd'],
    neighbors: ['banashankari', 'rr-nagar', 'kanakapura-road', 'kengeri'],
    infrastructure: {
      waterAsset: 'Dorekere–Uttarahalli Lake Feeder Drain',
      electricitySubstation: 'Uttarahalli 66kV Feeder Station',
      trafficCorridor: 'Kattriguppe – Uttarahalli Circle',
      wasteHub: 'Subramanyapura Sanitation Depot',
      essentialFacilities: ['South-West Maternal Clinic', 'Chikkalasandra Fire Base'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 58, gridLoadPct: 71, trafficIndexPct: 62, avgSpeedKmh: 23, wasteCollectionPct: 89, overflowBins: 1 },
  },
  {
    id: 'kanakapura-road',
    name: 'Kanakapura Road (Konanakunte)',
    wardNumber: 'Ward 195',
    wardName: 'Konanakunte',
    bbmpZone: 'Bommanahalli',
    lat: 12.8825,
    lng: 77.5624,
    majorRoads: ['Kanakapura Main Rd NH-948', 'NICE Rd Kanakapura Cloverleaf', 'Doddakallasandra'],
    neighbors: ['jp-nagar', 'banashankari', 'uttarahalli', 'bannerghatta-road'],
    infrastructure: {
      waterAsset: 'Doddakallasandra Lake Drain & Metro Sump',
      electricitySubstation: 'Konanakunte 66kV Metro Traction & Grid',
      trafficCorridor: 'Yelachenahalli – Silk Institute Green Line',
      wasteHub: 'Anjanapura Dry Waste Hub',
      essentialFacilities: ['Green Line South Metro Hub', 'Astra Hospital Kanakapura Rd'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 57, gridLoadPct: 73, trafficIndexPct: 63, avgSpeedKmh: 24, wasteCollectionPct: 90, overflowBins: 1 },
  },
  {
    id: 'basaveshwaranagar',
    name: 'Basaveshwaranagar',
    wardNumber: 'Ward 100',
    wardName: 'Basaveshwara Nagar',
    bbmpZone: 'West',
    lat: 12.9901,
    lng: 77.5376,
    majorRoads: ['80 Feet Rd West', 'Magadi Rd Approach', 'Shivanagar Main Rd'],
    neighbors: ['rajajinagar', 'vijayanagar', 'mahalakshmi-layout', 'nagarbhavi'],
    infrastructure: {
      waterAsset: 'Kamakshipalya–Basaveshwaranagar Storm Culvert',
      electricitySubstation: 'Basaveshwaranagar 66kV Grid Station',
      trafficCorridor: 'Pavilion Junction – West of Chord Rd',
      wasteHub: 'Basaveshwaranagar Ward Compactor Yard',
      essentialFacilities: ['Panacea Hospital', 'West Civic Emergency Post'],
    },
    baseline: { rainfallMm: 10, drainLoadPct: 53, gridLoadPct: 72, trafficIndexPct: 62, avgSpeedKmh: 23, wasteCollectionPct: 91, overflowBins: 1 },
  },
  {
    id: 'bommasandra',
    name: 'Bommasandra',
    wardNumber: 'South Industrial',
    wardName: 'Bommasandra KIADB / Jigani Link',
    bbmpZone: 'Bommanahalli',
    lat: 12.8169,
    lng: 77.6946,
    majorRoads: ['NH-44 Hosur Expressway', 'Bommasandra Industrial Rd', 'Jigani Link Rd'],
    neighbors: ['electronic-city', 'begur'],
    infrastructure: {
      waterAsset: 'Bommasandra–Hebbagodi Industrial Storm Channel',
      electricitySubstation: 'Bommasandra 220kV KIADB Industrial Grid',
      trafficCorridor: 'Hebbagodi – Bommasandra Metro Terminus',
      wasteHub: 'KIADB South Industrial Transfer Hub',
      essentialFacilities: ['Narayana Health City (NH)', 'Sparsh Bommasandra'],
    },
    baseline: { rainfallMm: 11, drainLoadPct: 60, gridLoadPct: 84, trafficIndexPct: 69, avgSpeedKmh: 22, wasteCollectionPct: 89, overflowBins: 1 },
  },
  {
    id: 'hoskote',
    name: 'Hoskote / Budigere Cross',
    wardNumber: 'East Corridor',
    wardName: 'Budigere / Hoskote NH-75',
    bbmpZone: 'Mahadevapura',
    lat: 13.0706,
    lng: 77.7981,
    majorRoads: ['Old Madras Rd NH-75', 'STRR Expressway', 'Budigere Cross Rd'],
    neighbors: ['kadugodi', 'kr-puram', 'whitefield'],
    infrastructure: {
      waterAsset: 'Hoskote Tank Surplus Canal',
      electricitySubstation: 'Hoskote 220/66kV East Feeder Station',
      trafficCorridor: 'Budigere Cross – Hoskote Toll Plaza',
      wasteHub: 'East Logistics & Dry-Waste Center',
      essentialFacilities: ['MVJ Medical College & Hospital', 'STRR Emergency Base'],
    },
    baseline: { rainfallMm: 9, drainLoadPct: 48, gridLoadPct: 70, trafficIndexPct: 56, avgSpeedKmh: 34, wasteCollectionPct: 92, overflowBins: 1 },
  },
];

// Initial demonstration incidents clearly marked as 'reported' / 'confirmed'
export const INITIAL_CITY_INCIDENTS: CityIncidentRecord[] = [
  {
    id: 'rep-silk-board-water',
    locationId: 'silk-board',
    category: 'water',
    severity: 'high',
    durationHours: 4,
    provenance: 'confirmed',
    title: 'Culvert Runoff Pooling at Silk Board Underpass',
    description: 'Stormwater inflow reached 82% culvert threshold following late-afternoon drizzle.',
    createdAt: 'Today · 16:40 IST',
  },
  {
    id: 'rep-bellandur-waste',
    locationId: 'bellandur',
    category: 'waste',
    severity: 'high',
    durationHours: 6,
    provenance: 'reported',
    title: 'Smart Bin Overflow Near Bellandur Weir Inlet',
    description: 'Commercial packaging bins at 92% fill adjacent to stormwater catchment channel.',
    createdAt: 'Today · 17:05 IST',
  },
  {
    id: 'rep-ecity-power',
    locationId: 'electronic-city',
    category: 'electricity',
    severity: 'moderate',
    durationHours: 3,
    provenance: 'confirmed',
    title: 'Transformer Bay B2 Peak Thermal Watch (88%)',
    description: 'High IT campus cooling load; load-transfer switching staged on standby.',
    createdAt: 'Today · 17:15 IST',
  },
  {
    id: 'rep-krpuram-traffic',
    locationId: 'kr-puram',
    category: 'traffic',
    severity: 'high',
    durationHours: 4,
    provenance: 'confirmed',
    title: 'Tin Factory – Hanging Bridge Peak Bottleneck',
    description: 'Dense commuter merge reducing OMR arterial speed to 17 km/h.',
    createdAt: 'Today · 17:25 IST',
  },
];

// Create a neat hexagon ward boundary around a locality's real lat/lng (~1.6km radius)
export function buildWardBoundaryPolygon(lat: number, lng: number, radiusDeg = 0.0145) {
  const pts: { lat: number; lng: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    pts.push({
      lat: Number((lat + Math.sin(angle) * radiusDeg * 0.85).toFixed(5)),
      lng: Number((lng + Math.cos(angle) * radiusDeg).toFixed(5)),
    });
  }
  return pts;
}

const SEV_WEIGHT: Record<IncidentSeverity, number> = {
  low: 0.55,
  moderate: 1,
  high: 1.6,
  critical: 2.3,
};

// Pure deterministic city-wide cross-sector impact calculator for ANY location in the database
export function computeLocationUrbanSnapshot(
  loc: BengaluruLocationRecord,
  allLocations: BengaluruLocationRecord[],
  allIncidents: CityIncidentRecord[]
): LocationUrbanSnapshot {
  const locMap = new Map(allLocations.map((l) => [l.id, l]));

  const directIncidents = allIncidents.filter((inc) => inc.locationId === loc.id);
  const neighborIncidents = allIncidents.filter((inc) => loc.neighbors.includes(inc.locationId));

  let rainBoost = 0;
  let drainBoost = 0;
  let waterIncidentMax = 0;

  let gridBoost = 0;
  let hasOutage = false;

  let trafficBoost = 0;
  let speedDrop = 0;

  let wasteDrop = 0;
  let extraBins = 0;

  const crossSectorImpacts: CrossSectorImpactNote[] = [];

  const applyIncident = (inc: CityIncidentRecord, weightFactor: number, isSpillover: boolean) => {
    const srcName = locMap.get(inc.locationId)?.name || loc.name;
    const w = SEV_WEIGHT[inc.severity] * weightFactor;
    const derivedProvenance: IncidentProvenance =
      inc.provenance === 'simulated' ? 'simulated' : 'predicted';

    if (inc.category === 'water') {
      rainBoost += Math.round(28 * w);
      drainBoost += Math.round(20 * w);
      waterIncidentMax = Math.max(waterIncidentMax, w);

      // Automatic Water -> Traffic, Electricity & Waste cascade
      trafficBoost += Math.round(16 * w);
      speedDrop += Math.round(6 * w);
      wasteDrop += Math.round(5 * w);

      crossSectorImpacts.push({
        sector: 'traffic',
        sourceSector: 'water',
        targetLocationName: srcName,
        severity: inc.severity,
        provenance: derivedProvenance,
        assetName: loc.infrastructure.trafficCorridor,
        isSpillover,
        reason: isSpillover
          ? `Waterlogging spillover from ${srcName} slowing ${loc.majorRoads[0]} approaches & BMTC buses.`
          : `Surface waterlogging along ${loc.infrastructure.trafficCorridor}; BMTC bus delays est. +${Math.round(12 * w)}m.`,
      });
      crossSectorImpacts.push({
        sector: 'electricity',
        sourceSector: 'water',
        targetLocationName: srcName,
        severity: inc.severity === 'critical' ? 'high' : 'moderate',
        provenance: loc.infrastructure.electricitySubstation ? derivedProvenance : 'possible',
        assetName: loc.infrastructure.electricitySubstation,
        isSpillover,
        reason: loc.infrastructure.electricitySubstation
          ? `Flooding proximity around ${loc.infrastructure.electricitySubstation}; low-lying RMU/feeder cabinet flagged for moisture inspection.`
          : `Possible electrical junction risk near flooded roads requiring field verification.`,
      });
      crossSectorImpacts.push({
        sector: 'waste',
        sourceSector: 'water',
        targetLocationName: srcName,
        severity: inc.severity === 'critical' ? 'high' : 'moderate',
        provenance: derivedProvenance,
        assetName: loc.infrastructure.wasteHub,
        isSpillover,
        reason: `Storm runoff washing kerbside waste toward ${loc.infrastructure.waterAsset} inlets and delaying collection along ${loc.majorRoads[0]}.`,
      });
    } else if (inc.category === 'electricity') {
      gridBoost += Math.round(14 * w);
      if (!isSpillover && (inc.severity === 'high' || inc.severity === 'critical')) {
        hasOutage = true;
      }

      // Automatic Electricity -> Traffic Signals, Water Pumps & Waste Stations cascade
      trafficBoost += Math.round(14 * w);
      speedDrop += Math.round(5 * w);
      drainBoost += Math.round(12 * w);

      crossSectorImpacts.push({
        sector: 'traffic',
        sourceSector: 'electricity',
        targetLocationName: srcName,
        severity: inc.severity,
        provenance: derivedProvenance,
        assetName: loc.infrastructure.trafficCorridor,
        isSpillover,
        reason: isSpillover
          ? `Adjacent grid fault in ${srcName} causing signal diversion surges on ${loc.majorRoads[0]}.`
          : `Feeder disruption from ${loc.infrastructure.electricitySubstation} putting signal controllers into dark/flashing mode & slowing EV transit feeders.`,
      });
      crossSectorImpacts.push({
        sector: 'water',
        sourceSector: 'electricity',
        targetLocationName: srcName,
        severity: inc.severity,
        provenance: loc.infrastructure.waterAsset ? derivedProvenance : 'possible',
        assetName: loc.infrastructure.waterAsset,
        isSpillover,
        reason: `${loc.infrastructure.waterAsset} lift/booster pumps shifted onto DG backup (-35% pumping margin).`,
      });
      crossSectorImpacts.push({
        sector: 'waste',
        sourceSector: 'electricity',
        targetLocationName: srcName,
        severity: 'moderate',
        provenance: 'possible',
        assetName: loc.infrastructure.wasteHub,
        isSpillover,
        reason: `Possible power-backup reliance at ${loc.infrastructure.wasteHub} automated compactors; requires station telemetry check.`,
      });
    } else if (inc.category === 'traffic') {
      trafficBoost += Math.round(19 * w);
      speedDrop += Math.round(8 * w);

      // Automatic Traffic -> Waste Compactors, Water & Electricity Repair Teams
      wasteDrop += Math.round(10 * w);
      extraBins += Math.max(1, Math.round(1 * w));

      crossSectorImpacts.push({
        sector: 'waste',
        sourceSector: 'traffic',
        targetLocationName: srcName,
        severity: inc.severity === 'critical' ? 'high' : 'moderate',
        provenance: derivedProvenance,
        assetName: loc.infrastructure.wasteHub,
        isSpillover,
        reason: isSpillover
          ? `Arterial gridlock spilling over from ${srcName} is delaying BBMP garbage compactors (+${Math.round(18 * w)} min).`
          : `Congestion along ${loc.infrastructure.trafficCorridor} delaying ${loc.infrastructure.wasteHub} collection routes (+${Math.round(18 * w)} min).`,
      });
      crossSectorImpacts.push({
        sector: 'water',
        sourceSector: 'traffic',
        targetLocationName: srcName,
        severity: 'moderate',
        provenance: derivedProvenance,
        assetName: loc.infrastructure.waterAsset,
        isSpillover,
        reason: `Slow-moving traffic along ${loc.majorRoads[0]} delaying BWSSB water tankers & drainage dewatering maintenance crews.`,
      });
      crossSectorImpacts.push({
        sector: 'electricity',
        sourceSector: 'traffic',
        targetLocationName: srcName,
        severity: 'moderate',
        provenance: 'possible',
        assetName: loc.infrastructure.electricitySubstation,
        isSpillover,
        reason: `Possible travel-time delay (+${Math.round(14 * w)} min) for BESCOM emergency maintenance vans accessing ${loc.infrastructure.electricitySubstation}.`,
      });
    } else if (inc.category === 'waste') {
      wasteDrop += Math.round(15 * w);
      extraBins += Math.max(1, Math.round(4 * w));

      // Automatic Waste -> Water Drain Blockage, Traffic Kerbside Spill & Electrical Access
      drainBoost += Math.round(17 * w);
      trafficBoost += Math.round(7 * w);
      speedDrop += Math.round(2 * w);

      crossSectorImpacts.push({
        sector: 'water',
        sourceSector: 'waste',
        targetLocationName: srcName,
        severity: inc.severity,
        provenance: derivedProvenance,
        assetName: loc.infrastructure.waterAsset,
        isSpillover,
        reason: isSpillover
          ? `Downstream waste runoff from ${srcName} elevating storm inlet blockage risk in ${loc.name}.`
          : `Uncollected solid waste near ${loc.infrastructure.wasteHub} obstructing stormwater grates (+28% waterlogging risk during rain).`,
      });
      crossSectorImpacts.push({
        sector: 'traffic',
        sourceSector: 'waste',
        targetLocationName: srcName,
        severity: 'moderate',
        provenance: derivedProvenance,
        assetName: loc.infrastructure.trafficCorridor,
        isSpillover,
        reason: `Accumulated kerbside garbage and stationary compactor stops narrowing lanes & obstructing bus stops along ${loc.majorRoads[0]}.`,
      });
      crossSectorImpacts.push({
        sector: 'electricity',
        sourceSector: 'waste',
        targetLocationName: srcName,
        severity: 'low',
        provenance: 'possible',
        assetName: loc.infrastructure.electricitySubstation,
        isSpillover,
        reason: `Possible access obstruction reported near roadside distribution pillars; verify clearance around ${loc.infrastructure.electricitySubstation}.`,
      });
    }
  };

  directIncidents.forEach((inc) => applyIncident(inc, 1, false));
  // Connected neighboring localities receive 45% spatial spillover
  neighborIncidents.forEach((inc) => applyIncident(inc, 0.45, true));

  const rainfallMm = Math.min(115, loc.baseline.rainfallMm + rainBoost);
  const drainLoadPct = Math.min(99, loc.baseline.drainLoadPct + drainBoost);
  const gridLoadPct = hasOutage ? 0 : Math.min(99, loc.baseline.gridLoadPct + gridBoost);
  const trafficIndexPct = Math.min(98, loc.baseline.trafficIndexPct + trafficBoost);
  const avgSpeedKmh = Math.max(8, loc.baseline.avgSpeedKmh - speedDrop);
  const wasteCollectionPct = Math.max(48, loc.baseline.wasteCollectionPct - wasteDrop);
  const overflowBins = loc.baseline.overflowBins + extraBins;

  const waterloggingDepthM =
    drainLoadPct >= 86 || waterIncidentMax >= 1.5
      ? Number((0.35 + (drainLoadPct - 80) * 0.025).toFixed(2))
      : drainLoadPct >= 70
      ? 0.18
      : 0.03;

  const waterStatus: 'Normal' | 'Watch' | 'Critical' =
    drainLoadPct >= 82 || rainfallMm >= 40 ? 'Critical' : drainLoadPct >= 62 || rainfallMm >= 22 ? 'Watch' : 'Normal';

  const elecStatus: 'Stable' | 'Stressed' | 'Outage' = hasOutage
    ? 'Outage'
    : gridLoadPct >= 85
    ? 'Stressed'
    : 'Stable';

  const trafficStatus: 'Smooth' | 'Moderate' | 'Heavy' =
    trafficIndexPct >= 75 || hasOutage ? 'Heavy' : trafficIndexPct >= 55 ? 'Moderate' : 'Smooth';

  const wasteStatus: 'Nominal' | 'Delayed' | 'Overflow Risk' =
    wasteCollectionPct < 75 || overflowBins >= 4
      ? 'Overflow Risk'
      : wasteCollectionPct < 88 || overflowBins >= 2
      ? 'Delayed'
      : 'Nominal';

  const affectedSignalsCount = hasOutage ? 10 : trafficStatus === 'Heavy' ? 4 : 0;
  const pumpsOnBackup = hasOutage ? 2 : 0;

  const overallRiskScore = Math.min(
    99,
    Math.round(
      drainLoadPct * 0.27 +
        (hasOutage ? 95 : gridLoadPct) * 0.23 +
        trafficIndexPct * 0.28 +
        (100 - wasteCollectionPct + overflowBins * 4) * 0.22
    )
  );

  const overallStatus: 'Nominal' | 'Elevated' | 'Critical' =
    hasOutage || waterStatus === 'Critical' || overallRiskScore >= 72
      ? 'Critical'
      : overallRiskScore >= 52 || crossSectorImpacts.length > 0
      ? 'Elevated'
      : 'Nominal';

  const predictedRisks: LocationUrbanSnapshot['predictedRisks'] = [
    {
      id: `${loc.id}-pred-w`,
      sector: 'water',
      provenance: 'predicted',
      riskLevel: waterStatus === 'Critical' ? 'High' : waterStatus === 'Watch' ? 'Elevated' : 'Moderate',
      headline:
        waterStatus === 'Critical'
          ? `Waterlogging Forecast (${waterloggingDepthM} m)`
          : 'Stormwater Runoff Capacity Watch',
      explanation: `Predicted using drain load (${drainLoadPct}%), rainfall (${rainfallMm} mm/hr), and waste grate clogging risk.`,
    },
    {
      id: `${loc.id}-pred-t`,
      sector: 'traffic',
      provenance: 'predicted',
      riskLevel: trafficStatus === 'Heavy' ? 'High' : 'Elevated',
      headline:
        hasOutage
          ? 'Dark-Signal Junction Spillback'
          : `Corridor Slowdown (${avgSpeedKmh} km/h)`,
      explanation: `Traffic forecast along ${loc.majorRoads.slice(0, 2).join(' & ')} incorporating connected ward spillovers.`,
    },
    {
      id: `${loc.id}-pred-e`,
      sector: 'electricity',
      provenance: 'predicted',
      riskLevel: hasOutage || gridLoadPct >= 85 ? 'High' : 'Moderate',
      headline: hasOutage ? 'Essential Service Backup Strain' : `Substation Thermal Head (${gridLoadPct}%)`,
      explanation: `Monitors ${loc.infrastructure.electricitySubstation} feeding ${loc.infrastructure.essentialFacilities[0] || 'local wards'}.`,
    },
  ];

  const recommendedActions: RecommendedActionSpec[] = [
    {
      id: `${loc.id}-act-water`,
      priority: waterStatus === 'Critical' ? 'Critical' : 'Medium',
      sector: 'water',
      zone: `${loc.name} · ${loc.wardNumber}`,
      title:
        waterStatus === 'Critical'
          ? `Desilt & Pump ${loc.infrastructure.waterAsset}`
          : `Inspect Stormwater Grates along ${loc.majorRoads[0]}`,
      detail: `Target drain load (${drainLoadPct}%) before connected runoff accumulates from ${loc.neighbors.slice(0, 2).join(', ')}.`,
      actionLabel: 'Dispatch Drain Crew',
    },
    {
      id: `${loc.id}-act-traffic`,
      priority: hasOutage || trafficStatus === 'Heavy' ? 'Critical' : 'High',
      sector: 'traffic',
      zone: loc.infrastructure.trafficCorridor,
      title: hasOutage
        ? `Deploy Traffic Wardens & Signal UPS in ${loc.name}`
        : `Enable Adaptive Signal Sync & BMTC Priority on ${loc.majorRoads[0]}`,
      detail: `Current speed ${avgSpeedKmh} km/h; protect ambulance & bus headways (${loc.infrastructure.essentialFacilities[0] || 'CBD'}).`,
      actionLabel: hasOutage ? 'Deploy Wardens' : 'Apply Signal Sync',
    },
    {
      id: `${loc.id}-act-elec-waste`,
      priority: hasOutage || wasteStatus === 'Overflow Risk' ? 'High' : 'Medium',
      sector: hasOutage ? 'electricity' : 'waste',
      zone: hasOutage ? loc.infrastructure.electricitySubstation : loc.infrastructure.wasteHub,
      title: hasOutage
        ? `Restore Ring-Main Bus for ${loc.infrastructure.essentialFacilities[0] || loc.name}`
        : `Clear ${overflowBins} High-Fill Bins at ${loc.infrastructure.wasteHub}`,
      detail: hasOutage
        ? `Verify DG backup on water lift pumps and hospital medical feeders.`
        : `Prevent loose commercial waste from blocking nearby stormwater inlets.`,
      actionLabel: hasOutage ? 'Restore Feeder' : 'Route Compactor',
    },
  ];

  return {
    location: loc,
    water: {
      status: waterStatus,
      rainfallMm,
      drainLoadPct,
      waterloggingDepthM,
      pumpingStatus: hasOutage ? 'DG Backup (-35% Flow)' : 'Grid Primary Nominal',
      drainBlockageRisk: wasteStatus === 'Overflow Risk' ? 'High (Debris)' : 'Moderate',
    },
    electricity: {
      status: elecStatus,
      gridLoadPct,
      outageActive: hasOutage,
      affectedSignalsCount,
      pumpsOnBackup,
      hospitalBackupRisk: hasOutage ? 'Backup Generator Active' : 'Utility Dual-Feed',
    },
    traffic: {
      status: trafficStatus,
      congestionPct: trafficIndexPct,
      avgSpeedKmh,
      transitDelayMin: Math.max(0, Math.round((trafficIndexPct - 48) * 0.45)),
      signalState: hasOutage ? 'OFFLINE / MANUAL WARDENS' : 'Adaptive ITMS Sync',
    },
    waste: {
      status: wasteStatus,
      collectionPct: wasteCollectionPct,
      overflowBins,
      uncollectedReports: overflowBins * 3 + (wasteStatus === 'Delayed' ? 4 : 1),
      compactorDelayMin: Math.max(0, Math.round((trafficIndexPct - 55) * 0.6)),
    },
    activeIncidents: [...directIncidents, ...neighborIncidents.map((inc) => ({
      ...inc,
      provenance: 'predicted' as const,
      title: `Spillover from ${locMap.get(inc.locationId)?.name || inc.locationId}: ${inc.title}`,
    }))],
    crossSectorImpacts: crossSectorImpacts.slice(0, 12),
    predictedRisks,
    recommendedActions,
    overallRiskScore,
    overallStatus,
  };
}
