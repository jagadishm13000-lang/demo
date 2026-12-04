import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestoreError.ts';
import {
  DEFAULT_HERO_CONTENT,
  DEMO_ALERTS,
  DEMO_INSIGHTS,
  DEMO_INTEGRATIONS,
  DEMO_NODES,
  DEMO_TELEMETRY,
} from '../data/demoSeedData.ts';
import type {
  AdminUserRecord,
  AiInsight,
  ApiIntegration,
  CityAlert,
  CityOverviewPayload,
  ContactSubmissionRecord,
  HeroContent,
  InfrastructureNode,
  TelemetryPoint,
} from '../types/city.ts';

const BOOTSTRAPPED_ADMIN_EMAIL = 'jagadishm25cy@rnsit.ac.in';

function clampString(val: unknown, fallback: string, minLen: number, maxLen: number): string {
  const s = String(val ?? '').trim();
  if (s.length < minLen) return fallback.slice(0, maxLen);
  return s.slice(0, maxLen);
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${prefix}-${Date.now()}`;
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export async function isCurrentUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const existingSnap = await getDoc(userRef);
    const isBootstrap = user.email === BOOTSTRAPPED_ADMIN_EMAIL;

    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        id: Date.now(),
        uid: user.uid,
        email: clampString(user.email, 'operator@urbansync.ai', 3, 180),
        displayName: clampString(user.displayName || user.email.split('@')[0], 'City Operator', 1, 120),
        role: isBootstrap ? 'admin' : 'operator',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (isBootstrap) {
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email: clampString(user.email, BOOTSTRAPPED_ADMIN_EMAIL, 3, 180),
          grantedBy: 'bootstrap',
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedDemoCollectionsIfEmpty(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const admin = await isCurrentUserAdmin(user);
  if (!admin) return;

  try {
    const [nodesSnap, alertsSnap, telSnap, insightsSnap, contentSnap, intgSnap] =
      await Promise.all([
        getDocs(collection(db, 'infrastructure_nodes')),
        getDocs(collection(db, 'city_alerts')),
        getDocs(collection(db, 'telemetry_series')),
        getDocs(collection(db, 'ai_insights')),
        getDoc(doc(db, 'site_content', 'hero')),
        getDocs(collection(db, 'api_integrations')),
      ]);

    const batch = writeBatch(db);
    let ops = 0;

    if (nodesSnap.empty) {
      for (const n of DEMO_NODES) {
        const docId = n.docId || `node-${n.id}`;
        batch.set(doc(db, 'infrastructure_nodes', docId), {
          id: n.id,
          code: n.code,
          name: n.name,
          sector: n.sector,
          zone: n.zone,
          lat: n.lat,
          lng: n.lng,
          status: n.status,
          loadPercent: n.loadPercent,
          metricLabel: n.metricLabel,
          metricValue: n.metricValue,
          description: n.description,
          isDemo: true,
          updatedAt: serverTimestamp(),
        });
        ops++;
      }
    }

    if (alertsSnap.empty) {
      for (const a of DEMO_ALERTS) {
        const docId = a.docId || `alert-${a.id}`;
        batch.set(doc(db, 'city_alerts', docId), {
          id: a.id,
          title: a.title,
          category: a.category,
          priority: a.priority,
          status: a.status,
          location: a.location,
          lat: a.lat,
          lng: a.lng,
          description: a.description,
          suggestedResponse: a.suggestedResponse,
          affectedSystems: a.affectedSystems,
          detectedAt: a.detectedAt,
          isDemo: true,
          createdAt: serverTimestamp(),
        });
        ops++;
      }
    }

    if (telSnap.empty) {
      for (const t of DEMO_TELEMETRY) {
        const docId = t.docId || `tel-${t.id}`;
        batch.set(doc(db, 'telemetry_series', docId), {
          id: t.id,
          sector: t.sector,
          timeLabel: t.timeLabel,
          primaryValue: t.primaryValue,
          baselineValue: t.baselineValue,
          unit: t.unit,
          sortOrder: t.sortOrder,
        });
        ops++;
      }
    }

    if (insightsSnap.empty) {
      for (const ins of DEMO_INSIGHTS) {
        const docId = ins.docId || `insight-${ins.id}`;
        batch.set(doc(db, 'ai_insights', docId), {
          id: ins.id,
          patternTitle: ins.patternTitle,
          affectedInfrastructure: ins.affectedInfrastructure,
          riskLevel: ins.riskLevel,
          confidence: ins.confidence,
          suggestedAction: ins.suggestedAction,
          summary: ins.summary,
          detectedAt: ins.detectedAt,
          isDemo: true,
          createdAt: serverTimestamp(),
        });
        ops++;
      }
    }

    if (!contentSnap.exists()) {
      batch.set(doc(db, 'site_content', 'hero'), {
        sectionKey: 'hero',
        headline: DEFAULT_HERO_CONTENT.headline,
        subheadline: DEFAULT_HERO_CONTENT.subheadline,
        ctaPrimary: DEFAULT_HERO_CONTENT.ctaPrimary,
        ctaSecondary: DEFAULT_HERO_CONTENT.ctaSecondary,
        updatedAt: serverTimestamp(),
      });
      ops++;
    }

    if (intgSnap.empty) {
      for (const intg of DEMO_INTEGRATIONS) {
        const docId = intg.docId || `intg-${intg.id}`;
        batch.set(doc(db, 'api_integrations', docId), {
          id: intg.id,
          name: intg.name,
          sector: intg.sector,
          endpointUrl: intg.endpointUrl,
          protocol: intg.protocol,
          status: intg.status,
          refreshIntervalSec: intg.refreshIntervalSec,
          updatedAt: serverTimestamp(),
        });
        ops++;
      }
    }

    if (ops > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'demo_seed_batch');
  }
}

export async function loadPublicCityOverview(): Promise<CityOverviewPayload> {
  try {
    const [nodesSnap, alertsSnap, telSnap, insightsSnap, heroSnap, intgSnap] =
      await Promise.all([
        getDocs(collection(db, 'infrastructure_nodes')),
        getDocs(collection(db, 'city_alerts')),
        getDocs(collection(db, 'telemetry_series')),
        getDocs(collection(db, 'ai_insights')),
        getDoc(doc(db, 'site_content', 'hero')),
        getDocs(collection(db, 'api_integrations')),
      ]);

    const nodes: InfrastructureNode[] = nodesSnap.empty
      ? DEMO_NODES
      : nodesSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: Number(data.id),
              docId: d.id,
              code: String(data.code),
              name: String(data.name),
              sector: data.sector as InfrastructureNode['sector'],
              zone: String(data.zone),
              lat: Number(data.lat),
              lng: Number(data.lng),
              status: data.status as InfrastructureNode['status'],
              loadPercent: Number(data.loadPercent),
              metricLabel: String(data.metricLabel),
              metricValue: String(data.metricValue),
              description: String(data.description),
              isDemo: Boolean(data.isDemo),
              updatedAt: formatTimestamp(data.updatedAt),
            };
          })
          .sort((a, b) => a.id - b.id);

    const alerts: CityAlert[] = alertsSnap.empty
      ? DEMO_ALERTS
      : alertsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: Number(data.id),
              docId: d.id,
              title: String(data.title),
              category: data.category as CityAlert['category'],
              priority: data.priority as CityAlert['priority'],
              status: data.status as CityAlert['status'],
              location: String(data.location),
              lat: Number(data.lat),
              lng: Number(data.lng),
              description: String(data.description),
              suggestedResponse: String(data.suggestedResponse),
              affectedSystems: String(data.affectedSystems),
              detectedAt: String(data.detectedAt),
              isDemo: Boolean(data.isDemo),
            };
          })
          .sort((a, b) => b.id - a.id);

    const telemetry: TelemetryPoint[] = telSnap.empty
      ? DEMO_TELEMETRY
      : telSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: Number(data.id),
              docId: d.id,
              sector: data.sector as TelemetryPoint['sector'],
              timeLabel: String(data.timeLabel),
              primaryValue: Number(data.primaryValue),
              baselineValue: Number(data.baselineValue),
              unit: String(data.unit),
              sortOrder: Number(data.sortOrder),
            };
          })
          .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

    const insights: AiInsight[] = insightsSnap.empty
      ? DEMO_INSIGHTS
      : insightsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: Number(data.id),
              docId: d.id,
              patternTitle: String(data.patternTitle),
              affectedInfrastructure: String(data.affectedInfrastructure),
              riskLevel: data.riskLevel as AiInsight['riskLevel'],
              confidence: Number(data.confidence),
              suggestedAction: String(data.suggestedAction),
              summary: String(data.summary),
              detectedAt: String(data.detectedAt),
              isDemo: Boolean(data.isDemo),
            };
          })
          .sort((a, b) => b.id - a.id);

    const heroContent: HeroContent = heroSnap.exists()
      ? {
          sectionKey: 'hero',
          headline: String(heroSnap.data().headline),
          subheadline: String(heroSnap.data().subheadline),
          ctaPrimary: String(heroSnap.data().ctaPrimary),
          ctaSecondary: String(heroSnap.data().ctaSecondary),
        }
      : DEFAULT_HERO_CONTENT;

    const integrations: ApiIntegration[] = intgSnap.empty
      ? DEMO_INTEGRATIONS
      : intgSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: Number(data.id),
              docId: d.id,
              name: String(data.name),
              sector: String(data.sector),
              endpointUrl: String(data.endpointUrl),
              protocol: String(data.protocol),
              status: data.status as ApiIntegration['status'],
              refreshIntervalSec: Number(data.refreshIntervalSec),
            };
          })
          .sort((a, b) => a.id - b.id);

    return {
      nodes,
      alerts,
      telemetry,
      insights,
      heroContent,
      integrations,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'city_overview');
  }
}

export async function loadAdminConsoleData(): Promise<
  CityOverviewPayload & {
    users: AdminUserRecord[];
    submissions: ContactSubmissionRecord[];
  }
> {
  await seedDemoCollectionsIfEmpty();
  const overview = await loadPublicCityOverview();

  let usersList: AdminUserRecord[] = [];
  let submissionsList: ContactSubmissionRecord[] = [];

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    usersList = usersSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: Number(data.id),
          docId: d.id,
          uid: String(data.uid),
          email: String(data.email),
          displayName: String(data.displayName),
          role: String(data.role),
          createdAt: formatTimestamp(data.createdAt),
        };
      })
      .sort((a, b) => b.id - a.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }

  try {
    const subsSnap = await getDocs(collection(db, 'contact_submissions'));
    submissionsList = subsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: Number(data.id),
          docId: d.id,
          name: String(data.name),
          email: String(data.email),
          organization: String(data.organization),
          inquiryType: String(data.inquiryType),
          message: String(data.message),
          createdAt: formatTimestamp(data.createdAt),
        };
      })
      .sort((a, b) => b.id - a.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_submissions');
  }

  return {
    ...overview,
    users: usersList,
    submissions: submissionsList,
  };
}

export async function saveInfrastructureNodeInFirestore(input: {
  id?: number;
  docId?: string;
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
}): Promise<void> {
  const validSector = ['traffic', 'electricity', 'water', 'infrastructure'].includes(input.sector)
    ? input.sector
    : 'traffic';
  const validStatus = ['nominal', 'moderate', 'critical'].includes(input.status)
    ? input.status
    : 'nominal';
  const code = clampString(
    input.code.replace(/[^a-zA-Z0-9_-]/g, '-'),
    `BLR-${Date.now().toString().slice(-4)}`,
    2,
    32
  );
  const docId = sanitizeId(input.docId || `node-${code}`, 'node');
  const path = `infrastructure_nodes/${docId}`;

  try {
    const ref = doc(db, 'infrastructure_nodes', docId);
    const existing = await getDoc(ref);
    const payload = {
      code,
      name: clampString(input.name, 'Bengaluru Node', 2, 140),
      sector: validSector,
      zone: clampString(input.zone, 'Bengaluru Central', 2, 120),
      lat: clampNumber(input.lat, 12.9716, -90, 90),
      lng: clampNumber(input.lng, 77.5946, -180, 180),
      status: validStatus,
      loadPercent: Math.round(clampNumber(input.loadPercent, 65, 0, 100)),
      metricLabel: clampString(input.metricLabel, 'Utilization', 1, 80),
      metricValue: clampString(input.metricValue, 'Nominal', 1, 120),
      description: clampString(input.description, 'UrbanSync telemetry node', 1, 600),
      isDemo: input.isDemo ?? true,
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: input.id ?? Date.now(),
        ...payload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteInfrastructureNodeInFirestore(node: InfrastructureNode): Promise<void> {
  const docId = sanitizeId(node.docId || `node-${node.id}`, 'node');
  const path = `infrastructure_nodes/${docId}`;
  try {
    await deleteDoc(doc(db, 'infrastructure_nodes', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCityAlertInFirestore(input: {
  id?: number;
  docId?: string;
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
  detectedAt?: string;
  isDemo?: boolean;
}): Promise<void> {
  const validCategory = ['traffic', 'electricity', 'water', 'infrastructure'].includes(input.category)
    ? input.category
    : 'traffic';
  const validPriority = ['critical', 'moderate', 'low'].includes(input.priority)
    ? input.priority
    : 'moderate';
  const validStatus = ['active', 'investigating', 'resolved'].includes(input.status)
    ? input.status
    : 'active';

  const numericId = input.id ?? Date.now();
  const docId = sanitizeId(input.docId || `alert-${numericId}`, 'alert');
  const path = `city_alerts/${docId}`;

  try {
    const ref = doc(db, 'city_alerts', docId);
    const existing = await getDoc(ref);
    const baseFields = {
      title: clampString(input.title, 'Urban Incident Alert', 2, 180),
      category: validCategory,
      priority: validPriority,
      status: validStatus,
      location: clampString(input.location, 'Bengaluru', 2, 160),
      lat: clampNumber(input.lat, 12.9716, -90, 90),
      lng: clampNumber(input.lng, 77.5946, -180, 180),
      description: clampString(input.description, 'Urban telemetry alert detected.', 2, 800),
      suggestedResponse: clampString(input.suggestedResponse, 'Dispatch municipal inspection crew.', 2, 600),
      affectedSystems: clampString(input.affectedSystems, 'Urban Operations', 2, 240),
      detectedAt: clampString(input.detectedAt, 'Just now (Demo)', 2, 80),
      isDemo: input.isDemo ?? true,
    };

    if (existing.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        id: numericId,
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCityAlertInFirestore(alert: CityAlert): Promise<void> {
  const docId = sanitizeId(alert.docId || `alert-${alert.id}`, 'alert');
  const path = `city_alerts/${docId}`;
  try {
    await deleteDoc(doc(db, 'city_alerts', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateTelemetryPointInFirestore(point: TelemetryPoint): Promise<void> {
  const docId = sanitizeId(point.docId || `tel-${point.id}`, 'tel');
  const path = `telemetry_series/${docId}`;
  try {
    await updateDoc(doc(db, 'telemetry_series', docId), {
      primaryValue: clampNumber(point.primaryValue, 0, 0, 1000000),
      baselineValue: clampNumber(point.baselineValue, 0, 0, 1000000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveHeroContentInFirestore(hero: HeroContent): Promise<void> {
  const path = 'site_content/hero';
  try {
    await setDoc(doc(db, 'site_content', 'hero'), {
      sectionKey: 'hero',
      headline: clampString(hero.headline, DEFAULT_HERO_CONTENT.headline, 2, 220),
      subheadline: clampString(hero.subheadline, DEFAULT_HERO_CONTENT.subheadline, 2, 500),
      ctaPrimary: clampString(hero.ctaPrimary, DEFAULT_HERO_CONTENT.ctaPrimary, 1, 60),
      ctaSecondary: clampString(hero.ctaSecondary, DEFAULT_HERO_CONTENT.ctaSecondary, 1, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAiInsightInFirestore(insight: Omit<AiInsight, 'id'>): Promise<AiInsight> {
  const numericId = Date.now();
  const docId = `insight-${numericId}`;
  const path = `ai_insights/${docId}`;
  const validRisk: AiInsight['riskLevel'] = ['high', 'elevated', 'moderate'].includes(insight.riskLevel)
    ? insight.riskLevel
    : 'elevated';

  const record: AiInsight = {
    id: numericId,
    docId,
    patternTitle: clampString(insight.patternTitle, 'Cross-Sector Stress Pattern', 2, 200),
    affectedInfrastructure: clampString(insight.affectedInfrastructure, 'Bengaluru Corridor', 2, 220),
    riskLevel: validRisk,
    confidence: Math.round(clampNumber(insight.confidence, 86, 0, 100)),
    suggestedAction: clampString(insight.suggestedAction, 'Monitor corridor telemetry.', 2, 600),
    summary: clampString(insight.summary, 'Synthesized urban infrastructure insight.', 2, 800),
    detectedAt: clampString(insight.detectedAt, 'AI Synthesis (Demo)', 2, 80),
    isDemo: insight.isDemo ?? true,
  };

  try {
    const canPersist = await isCurrentUserAdmin(auth.currentUser);
    if (canPersist) {
      await setDoc(doc(db, 'ai_insights', docId), {
        id: record.id,
        patternTitle: record.patternTitle,
        affectedInfrastructure: record.affectedInfrastructure,
        riskLevel: record.riskLevel,
        confidence: record.confidence,
        suggestedAction: record.suggestedAction,
        summary: record.summary,
        detectedAt: record.detectedAt,
        isDemo: record.isDemo,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return record;
}

export async function saveApiIntegrationInFirestore(intg: ApiIntegration): Promise<void> {
  const docId = sanitizeId(intg.docId || `intg-${intg.id}`, 'intg');
  const path = `api_integrations/${docId}`;
  const validSector = ['traffic', 'electricity', 'water', 'infrastructure'].includes(intg.sector)
    ? intg.sector
    : 'traffic';
  const validStatus = ['ready', 'sandbox', 'connected'].includes(intg.status)
    ? intg.status
    : 'sandbox';

  try {
    await updateDoc(doc(db, 'api_integrations', docId), {
      name: clampString(intg.name, 'UrbanSync Adapter', 2, 160),
      sector: validSector,
      endpointUrl: clampString(intg.endpointUrl, 'https://api-gateway.urbansync.local/v1/feed', 8, 240),
      protocol: clampString(intg.protocol, 'REST', 2, 60),
      status: validStatus,
      refreshIntervalSec: Math.round(clampNumber(intg.refreshIntervalSec, 60, 5, 86400)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleUserRoleInFirestore(
  targetUser: AdminUserRecord,
  nextRole: 'admin' | 'operator'
): Promise<void> {
  const actor = auth.currentUser;
  if (!actor) throw new Error('Authentication required.');
  const userPath = `users/${targetUser.uid}`;
  const adminPath = `admins/${targetUser.uid}`;

  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });

    if (nextRole === 'admin') {
      await setDoc(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: clampString(targetUser.email, 'operator@urbansync.ai', 3, 180),
        grantedBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    } else if (targetUser.uid !== actor.uid) {
      await deleteDoc(doc(db, 'admins', targetUser.uid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} | ${adminPath}`);
  }
}

export async function bulkImportDatasetInFirestore(
  target: 'nodes' | 'alerts',
  records: Record<string, unknown>[]
): Promise<number> {
  let importedCount = 0;

  if (target === 'nodes') {
    for (const r of records) {
      if (!r.code || !r.name || !r.sector) continue;
      await saveInfrastructureNodeInFirestore({
        code: String(r.code),
        name: String(r.name),
        sector: String(r.sector),
        zone: String(r.zone || 'Bengaluru Central'),
        lat: Number(r.lat ?? 12.9716),
        lng: Number(r.lng ?? 77.5946),
        status: String(r.status || 'nominal'),
        loadPercent: Number(r.loadPercent ?? 65),
        metricLabel: String(r.metricLabel || 'Utilization'),
        metricValue: String(r.metricValue || 'Nominal'),
        description: String(r.description || 'Imported dataset record'),
        isDemo: true,
      });
      importedCount++;
    }
  } else {
    for (const r of records) {
      if (!r.title || !r.category) continue;
      await saveCityAlertInFirestore({
        id: Date.now() + importedCount,
        title: String(r.title),
        category: String(r.category),
        priority: String(r.priority || 'moderate'),
        status: String(r.status || 'active'),
        location: String(r.location || 'Bengaluru'),
        lat: Number(r.lat ?? 12.9716),
        lng: Number(r.lng ?? 77.5946),
        description: String(r.description || 'Imported alert record'),
        suggestedResponse: String(r.suggestedResponse || 'Dispatch inspection team'),
        affectedSystems: String(r.affectedSystems || 'Urban Operations'),
        detectedAt: String(r.detectedAt || 'Imported Dataset (Demo)'),
        isDemo: true,
      });
      importedCount++;
    }
  }

  return importedCount;
}

export async function submitContactInquiryToFirestore(data: {
  name: string;
  email: string;
  organization: string;
  inquiryType: string;
  message: string;
}): Promise<void> {
  const numericId = Date.now();
  const docId = `sub-${numericId}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `contact_submissions/${docId}`;

  try {
    await setDoc(doc(db, 'contact_submissions', docId), {
      id: numericId,
      name: clampString(data.name, 'Citizen Partner', 1, 120),
      email: clampString(data.email, 'partner@urbansync.ai', 3, 180),
      organization: clampString(data.organization || 'Independent / Municipal', 'Independent / Municipal', 1, 160),
      inquiryType: clampString(data.inquiryType || 'Collaboration', 'Collaboration', 2, 80),
      message: clampString(data.message, 'Partnership inquiry.', 2, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
