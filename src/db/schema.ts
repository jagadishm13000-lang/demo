import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('City Operator'),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const infrastructureNodes = pgTable('infrastructure_nodes', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  sector: text('sector').notNull(), // 'traffic' | 'electricity' | 'water' | 'infrastructure'
  zone: text('zone').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  status: text('status').notNull(), // 'nominal' | 'moderate' | 'critical'
  loadPercent: integer('load_percent').notNull(),
  metricLabel: text('metric_label').notNull(),
  metricValue: text('metric_value').notNull(),
  description: text('description').notNull(),
  isDemo: boolean('is_demo').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cityAlerts = pgTable('city_alerts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'traffic' | 'electricity' | 'water' | 'infrastructure'
  priority: text('priority').notNull(), // 'critical' | 'moderate' | 'low'
  status: text('status').notNull(), // 'active' | 'investigating' | 'resolved'
  location: text('location').notNull(),
  lat: doublePrecision('lat').notNull().default(12.9716),
  lng: doublePrecision('lng').notNull().default(77.5946),
  description: text('description').notNull(),
  suggestedResponse: text('suggested_response').notNull(),
  affectedSystems: text('affected_systems').notNull(),
  detectedAt: text('detected_at').notNull(),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const telemetrySeries = pgTable('telemetry_series', {
  id: serial('id').primaryKey(),
  sector: text('sector').notNull(), // 'traffic' | 'electricity' | 'water' | 'infrastructure'
  timeLabel: text('time_label').notNull(),
  primaryValue: integer('primary_value').notNull(),
  baselineValue: integer('baseline_value').notNull(),
  unit: text('unit').notNull(),
  sortOrder: integer('sort_order').notNull(),
});

export const aiInsights = pgTable('ai_insights', {
  id: serial('id').primaryKey(),
  patternTitle: text('pattern_title').notNull(),
  affectedInfrastructure: text('affected_infrastructure').notNull(),
  riskLevel: text('risk_level').notNull(), // 'high' | 'elevated' | 'moderate'
  confidence: integer('confidence').notNull(),
  suggestedAction: text('suggested_action').notNull(),
  summary: text('summary').notNull(),
  detectedAt: text('detected_at').notNull(),
  isDemo: boolean('is_demo').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteContent = pgTable('site_content', {
  id: serial('id').primaryKey(),
  sectionKey: text('section_key').notNull().unique(),
  headline: text('headline').notNull(),
  subheadline: text('subheadline').notNull(),
  ctaPrimary: text('cta_primary').notNull(),
  ctaSecondary: text('cta_secondary').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactSubmissions = pgTable('contact_submissions', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  organization: text('organization').notNull(),
  inquiryType: text('inquiry_type').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const apiIntegrations = pgTable('api_integrations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  sector: text('sector').notNull(),
  endpointUrl: text('endpoint_url').notNull(),
  protocol: text('protocol').notNull(),
  status: text('status').notNull(), // 'ready' | 'sandbox' | 'connected'
  refreshIntervalSec: integer('refresh_interval_sec').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
