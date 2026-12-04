import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiInsights,
  apiIntegrations,
  cityAlerts,
  contactSubmissions,
  infrastructureNodes,
  siteContent,
  telemetrySeries,
  users,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';

export async function getOrCreateUser(uid: string, email: string, displayName: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName,
        role: 'admin',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to upsert user:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}

export async function getCityOverview() {
  try {
    await ensureSeeded();
    const [nodes, alerts, telemetry, insights, content, integrations] = await Promise.all([
      db.select().from(infrastructureNodes).orderBy(asc(infrastructureNodes.id)),
      db.select().from(cityAlerts).orderBy(desc(cityAlerts.id)),
      db.select().from(telemetrySeries).orderBy(asc(telemetrySeries.sortOrder)),
      db.select().from(aiInsights).orderBy(desc(aiInsights.id)),
      db.select().from(siteContent).where(eq(siteContent.sectionKey, 'hero')),
      db.select().from(apiIntegrations).orderBy(asc(apiIntegrations.id)),
    ]);

    return {
      nodes,
      alerts,
      telemetry,
      insights,
      heroContent: content[0] ?? {
        sectionKey: 'hero',
        headline: 'The city is connected. Its systems should be too.',
        subheadline:
          "UrbanSync AI brings Bengaluru's urban infrastructure into one intelligent ecosystem, helping cities understand, monitor and respond to problems before they escalate.",
        ctaPrimary: 'Explore UrbanSync',
        ctaSecondary: 'Enter City Dashboard',
      },
      integrations,
    };
  } catch (error) {
    console.error('Failed to load city overview:', error);
    throw new Error('Unable to load city intelligence dataset.', { cause: error });
  }
}

export async function createContactSubmission(data: {
  name: string;
  email: string;
  organization: string;
  inquiryType: string;
  message: string;
}) {
  try {
    const [created] = await db.insert(contactSubmissions).values(data).returning();
    return created;
  } catch (error) {
    console.error('Failed to save contact submission:', error);
    throw new Error('Unable to submit contact inquiry.', { cause: error });
  }
}

export async function upsertInfrastructureNode(data: {
  id?: number;
  code: string;
  name: string;
  sector: string;
  zone: string;
  lat: number;
  lng: number;
  status: string;
  loadPercent: number;
  metricLabel: string;
  metricValue: string;
  description: string;
  isDemo?: boolean;
}) {
  try {
    if (data.id) {
      const [updated] = await db
        .update(infrastructureNodes)
        .set({
          code: data.code,
          name: data.name,
          sector: data.sector,
          zone: data.zone,
          lat: data.lat,
          lng: data.lng,
          status: data.status,
          loadPercent: data.loadPercent,
          metricLabel: data.metricLabel,
          metricValue: data.metricValue,
          description: data.description,
          isDemo: data.isDemo ?? true,
          updatedAt: new Date(),
        })
        .where(eq(infrastructureNodes.id, data.id))
        .returning();
      return updated;
    }

    const [inserted] = await db
      .insert(infrastructureNodes)
      .values({
        code: data.code,
        name: data.name,
        sector: data.sector,
        zone: data.zone,
        lat: data.lat,
        lng: data.lng,
        status: data.status,
        loadPercent: data.loadPercent,
        metricLabel: data.metricLabel,
        metricValue: data.metricValue,
        description: data.description,
        isDemo: data.isDemo ?? true,
      })
      .onConflictDoUpdate({
        target: infrastructureNodes.code,
        set: {
          name: data.name,
          sector: data.sector,
          zone: data.zone,
          lat: data.lat,
          lng: data.lng,
          status: data.status,
          loadPercent: data.loadPercent,
          metricLabel: data.metricLabel,
          metricValue: data.metricValue,
          description: data.description,
          updatedAt: new Date(),
        },
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error('Failed to save infrastructure node:', error);
    throw new Error('Unable to save infrastructure record.', { cause: error });
  }
}

export async function deleteInfrastructureNode(id: number) {
  try {
    await db.delete(infrastructureNodes).where(eq(infrastructureNodes.id, id));
  } catch (error) {
    console.error('Failed to delete infrastructure node:', error);
    throw new Error('Unable to delete infrastructure record.', { cause: error });
  }
}

export async function upsertCityAlert(data: {
  id?: number;
  title: string;
  category: string;
  priority: string;
  status: string;
  location: string;
  lat?: number;
  lng?: number;
  description: string;
  suggestedResponse: string;
  affectedSystems: string;
  detectedAt: string;
  isDemo?: boolean;
}) {
  try {
    if (data.id) {
      const [updated] = await db
        .update(cityAlerts)
        .set({
          title: data.title,
          category: data.category,
          priority: data.priority,
          status: data.status,
          location: data.location,
          lat: data.lat ?? 12.9716,
          lng: data.lng ?? 77.5946,
          description: data.description,
          suggestedResponse: data.suggestedResponse,
          affectedSystems: data.affectedSystems,
          detectedAt: data.detectedAt,
          isDemo: data.isDemo ?? true,
        })
        .where(eq(cityAlerts.id, data.id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(cityAlerts)
      .values({
        title: data.title,
        category: data.category,
        priority: data.priority,
        status: data.status,
        location: data.location,
        lat: data.lat ?? 12.9716,
        lng: data.lng ?? 77.5946,
        description: data.description,
        suggestedResponse: data.suggestedResponse,
        affectedSystems: data.affectedSystems,
        detectedAt: data.detectedAt,
        isDemo: data.isDemo ?? true,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Failed to save city alert:', error);
    throw new Error('Unable to save urban alert.', { cause: error });
  }
}

export async function deleteCityAlert(id: number) {
  try {
    await db.delete(cityAlerts).where(eq(cityAlerts.id, id));
  } catch (error) {
    console.error('Failed to delete city alert:', error);
    throw new Error('Unable to delete urban alert.', { cause: error });
  }
}

export async function updateTelemetryPoint(data: {
  id: number;
  primaryValue: number;
  baselineValue: number;
}) {
  try {
    const [updated] = await db
      .update(telemetrySeries)
      .set({
        primaryValue: data.primaryValue,
        baselineValue: data.baselineValue,
      })
      .where(eq(telemetrySeries.id, data.id))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update telemetry point:', error);
    throw new Error('Unable to update telemetry point.', { cause: error });
  }
}

export async function updateSiteHeroContent(data: {
  headline: string;
  subheadline: string;
  ctaPrimary: string;
  ctaSecondary: string;
}) {
  try {
    const [updated] = await db
      .insert(siteContent)
      .values({
        sectionKey: 'hero',
        headline: data.headline,
        subheadline: data.subheadline,
        ctaPrimary: data.ctaPrimary,
        ctaSecondary: data.ctaSecondary,
      })
      .onConflictDoUpdate({
        target: siteContent.sectionKey,
        set: {
          headline: data.headline,
          subheadline: data.subheadline,
          ctaPrimary: data.ctaPrimary,
          ctaSecondary: data.ctaSecondary,
          updatedAt: new Date(),
        },
      })
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update site hero content:', error);
    throw new Error('Unable to update homepage content.', { cause: error });
  }
}

export async function insertAiInsight(data: {
  patternTitle: string;
  affectedInfrastructure: string;
  riskLevel: string;
  confidence: number;
  suggestedAction: string;
  summary: string;
  detectedAt: string;
  isDemo: boolean;
}) {
  try {
    const [created] = await db.insert(aiInsights).values(data).returning();
    return created;
  } catch (error) {
    console.error('Failed to insert AI insight:', error);
    throw new Error('Unable to persist AI insight.', { cause: error });
  }
}

export async function getAdminAnalyticsAndRecords() {
  try {
    await ensureSeeded();
    const [allUsers, submissions, integrations] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(contactSubmissions).orderBy(desc(contactSubmissions.createdAt)),
      db.select().from(apiIntegrations).orderBy(asc(apiIntegrations.id)),
    ]);
    return { users: allUsers, submissions, integrations };
  } catch (error) {
    console.error('Failed to load admin records:', error);
    throw new Error('Unable to load admin records.', { cause: error });
  }
}

export async function updateUserRole(userId: number, role: string) {
  try {
    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  } catch (error) {
    console.error('Failed to update user role:', error);
    throw new Error('Unable to update user role.', { cause: error });
  }
}

export async function upsertApiIntegration(data: {
  id?: number;
  name: string;
  sector: string;
  endpointUrl: string;
  protocol: string;
  status: string;
  refreshIntervalSec: number;
}) {
  try {
    if (data.id) {
      const [updated] = await db
        .update(apiIntegrations)
        .set({
          name: data.name,
          sector: data.sector,
          endpointUrl: data.endpointUrl,
          protocol: data.protocol,
          status: data.status,
          refreshIntervalSec: data.refreshIntervalSec,
          updatedAt: new Date(),
        })
        .where(eq(apiIntegrations.id, data.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(apiIntegrations).values(data).returning();
    return created;
  } catch (error) {
    console.error('Failed to save API integration:', error);
    throw new Error('Unable to save API integration.', { cause: error });
  }
}
