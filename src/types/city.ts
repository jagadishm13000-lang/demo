export type SectorKey = 'all' | 'traffic' | 'electricity' | 'water' | 'infrastructure';

export type PageId =
  | 'home'
  | 'water'
  | 'electricity'
  | 'traffic'
  | 'waste'
  | 'bridge'
  | 'about'
  | 'intelligence'
  | 'dashboard'
  | 'solutions'
  | 'insights'
  | 'contact'
  | 'admin';

export interface InfrastructureNode {
  id: number;
  docId?: string;
  code: string;
  name: string;
  sector: 'traffic' | 'electricity' | 'water' | 'infrastructure';
  zone: string;
  lat: number;
  lng: number;
  status: 'nominal' | 'moderate' | 'critical';
  loadPercent: number;
  metricLabel: string;
  metricValue: string;
  description: string;
  isDemo: boolean;
  updatedAt?: string;
}

export interface CityAlert {
  id: number;
  docId?: string;
  title: string;
  category: 'traffic' | 'electricity' | 'water' | 'infrastructure';
  priority: 'critical' | 'moderate' | 'low';
  status: 'active' | 'investigating' | 'resolved';
  location: string;
  lat: number;
  lng: number;
  description: string;
  suggestedResponse: string;
  affectedSystems: string;
  detectedAt: string;
  isDemo: boolean;
}

export interface TelemetryPoint {
  id: number;
  docId?: string;
  sector: 'traffic' | 'electricity' | 'water' | 'infrastructure';
  timeLabel: string;
  primaryValue: number;
  baselineValue: number;
  unit: string;
  sortOrder: number;
}

export interface AiInsight {
  id: number;
  docId?: string;
  patternTitle: string;
  affectedInfrastructure: string;
  riskLevel: 'high' | 'elevated' | 'moderate';
  confidence: number;
  suggestedAction: string;
  summary: string;
  detectedAt: string;
  isDemo: boolean;
}

export interface HeroContent {
  sectionKey: string;
  headline: string;
  subheadline: string;
  ctaPrimary: string;
  ctaSecondary: string;
}

export interface ApiIntegration {
  id: number;
  docId?: string;
  name: string;
  sector: string;
  endpointUrl: string;
  protocol: string;
  status: 'ready' | 'sandbox' | 'connected';
  refreshIntervalSec: number;
}

export interface CityOverviewPayload {
  nodes: InfrastructureNode[];
  alerts: CityAlert[];
  telemetry: TelemetryPoint[];
  insights: AiInsight[];
  heroContent: HeroContent;
  integrations: ApiIntegration[];
}

export interface AdminUserRecord {
  id: number;
  docId?: string;
  uid: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: string;
}

export interface ContactSubmissionRecord {
  id: number;
  docId?: string;
  name: string;
  email: string;
  organization: string;
  inquiryType: string;
  message: string;
  createdAt: string;
}
