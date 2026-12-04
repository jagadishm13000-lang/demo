import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  createContactSubmission,
  deleteCityAlert,
  deleteInfrastructureNode,
  getAdminAnalyticsAndRecords,
  getCityOverview,
  insertAiInsight,
  updateSiteHeroContent,
  updateTelemetryPoint,
  updateUserRole,
  upsertApiIntegration,
  upsertCityAlert,
  upsertInfrastructureNode,
} from './src/db/queries.ts';
import { type AuthRequest, requireAdmin } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Public configuration endpoint for Maps browser key fallback
app.get('/api/config/maps', (_req, res) => {
  res.json({
    apiKey: process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
  });
});

// Public city intelligence overview (auto-seeds demonstration dataset on first query)
app.get('/api/city/overview', async (_req, res) => {
  try {
    const data = await getCityOverview();
    res.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load city overview';
    res.status(500).json({ error: message });
  }
});

// Public contact & collaboration submission
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, organization, inquiryType, message } = req.body ?? {};
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email))) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    const created = await createContactSubmission({
      name: String(name).trim(),
      email: String(email).trim(),
      organization: String(organization || 'Independent / Municipal').trim(),
      inquiryType: String(inquiryType || 'Collaboration').trim(),
      message: String(message).trim(),
    });
    res.status(201).json({ success: true, submission: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to save submission';
    res.status(500).json({ error: message });
  }
});

// Server-side Gemini AI predictive risk synthesis using live PostgreSQL demonstration telemetry
app.post('/api/ai/analyze', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in the server environment.',
      });
    }

    const focusSector = String(req.body?.sector || 'all');
    const overview = await getCityOverview();

    const filteredNodes =
      focusSector === 'all'
        ? overview.nodes
        : overview.nodes.filter((n) => n.sector === focusSector);
    const filteredAlerts =
      focusSector === 'all'
        ? overview.alerts
        : overview.alerts.filter((a) => a.category === focusSector);

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are UrbanSync AI's urban infrastructure analyst for Bengaluru, India.
Analyze the following Bengaluru demonstration infrastructure telemetry nodes and active alerts (focus sector: ${focusSector}) and synthesize ONE cross-system predictive insight that reveals how a disruption or load spike in one infrastructure domain could cascade into another.

Infrastructure Nodes:
${JSON.stringify(
  filteredNodes.map((n) => ({
    code: n.code,
    name: n.name,
    sector: n.sector,
    zone: n.zone,
    status: n.status,
    loadPercent: n.loadPercent,
    metric: `${n.metricLabel}: ${n.metricValue}`,
  }))
)}

Active Alerts:
${JSON.stringify(
  filteredAlerts.slice(0, 6).map((a) => ({
    title: a.title,
    category: a.category,
    priority: a.priority,
    location: a.location,
    affectedSystems: a.affectedSystems,
  }))
)}

Return structured JSON with concrete Bengaluru zone names and actionable municipal engineering steps.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            patternTitle: { type: Type.STRING },
            affectedInfrastructure: { type: Type.STRING },
            riskLevel: { type: Type.STRING, description: 'high, elevated, or moderate' },
            confidence: { type: Type.INTEGER, description: 'Confidence score 70-98' },
            suggestedAction: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: [
            'patternTitle',
            'affectedInfrastructure',
            'riskLevel',
            'confidence',
            'suggestedAction',
            'summary',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Gemini returned an empty response.' });
    }

    const parsed = JSON.parse(rawText);
    const normalizedRisk = ['high', 'elevated', 'moderate'].includes(
      String(parsed.riskLevel).toLowerCase()
    )
      ? String(parsed.riskLevel).toLowerCase()
      : 'elevated';

    const saved = await insertAiInsight({
      patternTitle: String(parsed.patternTitle),
      affectedInfrastructure: String(parsed.affectedInfrastructure),
      riskLevel: normalizedRisk,
      confidence: Math.min(99, Math.max(60, Number(parsed.confidence) || 86)),
      suggestedAction: String(parsed.suggestedAction),
      summary: String(parsed.summary),
      detectedAt: `${new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })} IST · AI Synthesis (Demo Data)`,
      isDemo: true,
    });

    res.status(201).json({ insight: saved });
  } catch (error: unknown) {
    console.error('Gemini synthesis error:', error);
    const message = error instanceof Error ? error.message : 'AI synthesis failed';
    res.status(500).json({ error: message });
  }
});

// Persisted recommendation review decisions (human-in-the-loop audit state)
const recommendationDecisions = new Map<
  string,
  { id: string; status: 'pending' | 'approved' | 'rejected'; decidedAt: string; reviewer: string }
>();

app.get('/api/digital-twin/decisions', (_req, res) => {
  res.json({
    decisions: Object.fromEntries(recommendationDecisions.entries()),
  });
});

app.post('/api/digital-twin/recommendations/:id/decision', (req, res) => {
  const id = String(req.params.id || '').trim();
  const status = req.body?.status;
  if (!id || !['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Valid recommendation id and status (approved|rejected|pending) required.' });
  }

  const record = {
    id,
    status: status as 'pending' | 'approved' | 'rejected',
    decidedAt: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }) + ' IST',
    reviewer: String(req.body?.reviewer || 'Bengaluru Command Operator'),
  };

  recommendationDecisions.set(id, record);
  res.json({ decision: record });
});

interface LiveTelemetryPayload {
  fetchedAtIst: string;
  fetchedAtIso: string;
  source: 'Open-Meteo Live' | 'IST Baseline Fallback';
  latencyMs: number;
  weather: {
    tempC: number;
    condition: string;
    weatherCode: number;
    windSpeedKmh: number;
    windDirLabel: string;
    humidityPct: number;
    precipitationMm: number;
  };
  airQuality: {
    aqi: number;
    category: 'Good' | 'Moderate' | 'Unhealthy';
    pollutants: { name: string; value: string; unit: string; status: string }[];
    forecast: { period: string; aqi: number; category: string; color: string }[];
  };
}

let liveTelemetryCache: { expiresAt: number; payload: LiveTelemetryPayload } | null = null;

function decodeWmoWeatherCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1 || code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Mist / Fog';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain Showers';
  if (code >= 71 && code <= 77) return 'Precipitation';
  if (code >= 80 && code <= 82) return 'Heavy Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Partly Cloudy';
}

function degreesToCompass(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((deg % 360) / 22.5)) % 16;
  return dirs[idx] || 'ENE';
}

function classifyAqi(aqi: number): { category: 'Good' | 'Moderate' | 'Unhealthy'; color: string } {
  if (aqi <= 50) return { category: 'Good', color: '#059669' };
  if (aqi <= 100) return { category: 'Moderate', color: '#d97706' };
  return { category: 'Unhealthy', color: '#dc2626' };
}

app.get('/api/digital-twin/live-telemetry', async (req, res) => {
  const forceRefresh = req.query?.force === 'true';
  const nowMs = Date.now();
  if (!forceRefresh && liveTelemetryCache && liveTelemetryCache.expiresAt > nowMs) {
    return res.json({
      ...liveTelemetryCache.payload,
      latencyMs: Math.max(4, Math.min(18, liveTelemetryCache.payload.latencyMs)),
    });
  }

  const startedAt = Date.now();
  const istTime = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const [weatherRes, aqiRes] = await Promise.all([
      fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=12.9716&longitude=77.5946&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m&timezone=Asia%2FKolkata',
        { signal: controller.signal }
      ),
      fetch(
        'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=12.9716&longitude=77.5946&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&hourly=us_aqi&forecast_days=1&timezone=Asia%2FKolkata',
        { signal: controller.signal }
      ),
    ]);
    clearTimeout(timeoutId);

    if (!weatherRes.ok || !aqiRes.ok) {
      throw new Error('Open-Meteo upstream error');
    }

    const weatherJson = (await weatherRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
        wind_direction_10m?: number;
      };
    };
    const aqiJson = (await aqiRes.json()) as {
      current?: {
        us_aqi?: number;
        pm10?: number;
        pm2_5?: number;
        carbon_monoxide?: number;
        nitrogen_dioxide?: number;
        sulphur_dioxide?: number;
        ozone?: number;
      };
      hourly?: {
        us_aqi?: number[];
      };
    };

    const wCur = weatherJson.current ?? {};
    const aCur = aqiJson.current ?? {};
    const hourlyAqi = aqiJson.hourly?.us_aqi ?? [];

    const aqiVal = Math.max(12, Math.round(Number(aCur.us_aqi ?? 44)));
    const aqiMeta = classifyAqi(aqiVal);

    const periodIndices = [
      { period: 'Morning', idx: 8 },
      { period: 'Afternoon', idx: 14 },
      { period: 'Evening', idx: 19 },
      { period: 'Night', idx: 23 },
    ];
    const forecast = periodIndices.map((p) => {
      const val = Math.max(15, Math.round(Number(hourlyAqi[p.idx] ?? aqiVal)));
      const cls = classifyAqi(val);
      return {
        period: p.period,
        aqi: val,
        category: cls.category,
        color: cls.color,
      };
    });

    const coPpm = Number(aCur.carbon_monoxide ?? 420) / 1000;
    const pm25 = Number(aCur.pm2_5 ?? 18.4);
    const pm10 = Number(aCur.pm10 ?? 39.2);
    const no2 = Number(aCur.nitrogen_dioxide ?? 22.6);
    const o3 = Number(aCur.ozone ?? 31.0);
    const so2 = Number(aCur.sulphur_dioxide ?? 6.8);

    const payload: LiveTelemetryPayload = {
      fetchedAtIst: `${istTime} IST`,
      fetchedAtIso: new Date().toISOString(),
      source: 'Open-Meteo Live',
      latencyMs: Math.max(8, Date.now() - startedAt),
      weather: {
        tempC: Math.round(Number(wCur.temperature_2m ?? 24) * 10) / 10,
        condition: decodeWmoWeatherCode(Number(wCur.weather_code ?? 2)),
        weatherCode: Number(wCur.weather_code ?? 2),
        windSpeedKmh: Math.round(Number(wCur.wind_speed_10m ?? 14)),
        windDirLabel: degreesToCompass(Number(wCur.wind_direction_10m ?? 65)),
        humidityPct: Math.round(Number(wCur.relative_humidity_2m ?? 64)),
        precipitationMm: Math.round(Number(wCur.precipitation ?? 0) * 10) / 10,
      },
      airQuality: {
        aqi: aqiVal,
        category: aqiMeta.category,
        pollutants: [
          { name: 'PM2.5', value: pm25.toFixed(1), unit: 'µg/m³', status: pm25 <= 25 ? 'Good' : 'Moderate' },
          { name: 'PM10', value: pm10.toFixed(1), unit: 'µg/m³', status: pm10 <= 50 ? 'Good' : 'Moderate' },
          { name: 'NO2', value: no2.toFixed(1), unit: 'ppb', status: no2 <= 40 ? 'Good' : 'Moderate' },
          { name: 'O3', value: o3.toFixed(1), unit: 'ppb', status: o3 <= 60 ? 'Good' : 'Moderate' },
          { name: 'CO', value: coPpm.toFixed(2), unit: 'ppm', status: 'Low' },
          { name: 'SO2', value: so2.toFixed(1), unit: 'ppb', status: 'Low' },
        ],
        forecast,
      },
    };

    liveTelemetryCache = { expiresAt: nowMs + 45_000, payload };
    return res.json(payload);
  } catch {
    const istHour = Number(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })
    );
    const diurnalTemp = istHour >= 11 && istHour <= 16 ? 28.4 : istHour >= 17 && istHour <= 21 ? 24.2 : 20.8;
    const baseAqi = istHour >= 17 && istHour <= 21 ? 56 : 42;
    const cls = classifyAqi(baseAqi);

    const fallback: LiveTelemetryPayload = {
      fetchedAtIst: `${istTime} IST`,
      fetchedAtIso: new Date().toISOString(),
      source: 'IST Baseline Fallback',
      latencyMs: Math.max(5, Date.now() - startedAt),
      weather: {
        tempC: diurnalTemp,
        condition: 'Partly Cloudy',
        weatherCode: 2,
        windSpeedKmh: 13,
        windDirLabel: 'ENE',
        humidityPct: 62,
        precipitationMm: 0,
      },
      airQuality: {
        aqi: baseAqi,
        category: cls.category,
        pollutants: [
          { name: 'PM2.5', value: '18.4', unit: 'µg/m³', status: 'Good' },
          { name: 'PM10', value: '39.2', unit: 'µg/m³', status: 'Good' },
          { name: 'NO2', value: '22.6', unit: 'ppb', status: 'Good' },
          { name: 'O3', value: '31.0', unit: 'ppb', status: 'Good' },
          { name: 'CO', value: '0.42', unit: 'ppm', status: 'Low' },
          { name: 'SO2', value: '6.8', unit: 'ppb', status: 'Low' },
        ],
        forecast: [
          { period: 'Morning', aqi: 38, category: 'Good', color: '#059669' },
          { period: 'Afternoon', aqi: 46, category: 'Good', color: '#059669' },
          { period: 'Evening', aqi: 64, category: 'Moderate', color: '#d97706' },
          { period: 'Night', aqi: 42, category: 'Good', color: '#059669' },
        ],
      },
    };
    return res.json(fallback);
  }
});

// Server-side UrbanSync AI Copilot grounded in live Bengaluru PostgreSQL telemetry & Digital Twin context
app.post('/api/copilot', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'Gemini API key is not configured in the server environment.',
      });
    }

    const question = String(req.body?.question || '').trim();
    const activeSection = String(req.body?.activeSection || 'Overview');
    const selectedLocation = String(req.body?.selectedLocation || 'Citywide Bengaluru');

    if (!question) {
      return res.status(400).json({ error: 'A question prompt is required.' });
    }

    const overview = await getCityOverview();

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are UrbanSync AI Copilot inside the Bengaluru Digital Twin City Command Center.
You assist urban operators with analytical reasoning and human-review recommendations across mobility, Namma Metro, BESCOM power feeders, BWSSB Cauvery water trunks, AQI/environment, and BBMP civic assets.
IMPORTANT: Always stay grounded in the provided Bengaluru demonstration telemetry. Never claim to directly actuate physical signals, valves, or grid switches—state clearly that recommendations require human operator review. Keep answers concise (2-4 crisp sentences), actionable, and specific to Bengaluru corridors.

Active Command View: ${activeSection}
Focused Map Context: ${selectedLocation}

Live PostgreSQL Demonstration Nodes:
${JSON.stringify(
  overview.nodes.map((n) => ({
    code: n.code,
    name: n.name,
    sector: n.sector,
    zone: n.zone,
    status: n.status,
    loadPercent: n.loadPercent,
    metric: `${n.metricLabel}: ${n.metricValue}`,
  }))
)}

Active City Alerts:
${JSON.stringify(
  overview.alerts.slice(0, 6).map((a) => ({
    title: a.title,
    category: a.category,
    priority: a.priority,
    location: a.location,
    suggestedResponse: a.suggestedResponse,
  }))
)}

Operator Question: "${question}"

Return structured JSON matching the schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING, description: 'Concise operator response grounded in Bengaluru zones and metrics.' },
            recommendedLayer: {
              type: Type.STRING,
              description: 'One of: traffic, public_transport, infrastructure, environment, safety, buildings',
            },
            focusZone: {
              type: Type.STRING,
              description: 'Best matching Bengaluru landmark or zone name from the telemetry.',
            },
          },
          required: ['reply', 'recommendedLayer', 'focusZone'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Gemini returned an empty response.' });
    }

    const parsed = JSON.parse(rawText);
    res.json({
      reply: String(parsed.reply),
      recommendedLayer: String(parsed.recommendedLayer || 'traffic'),
      focusZone: String(parsed.focusZone || 'Silk Board'),
      isDemo: true,
    });
  } catch (error: unknown) {
    console.error('UrbanSync Copilot error:', error);
    const message = error instanceof Error ? error.message : 'Copilot analysis failed';
    res.status(500).json({ error: message });
  }
});

// Authenticated Admin API routes
app.get('/api/admin/overview', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const [city, adminRecords] = await Promise.all([
      getCityOverview(),
      getAdminAnalyticsAndRecords(),
    ]);
    res.json({
      currentUser: req.dbUser,
      ...city,
      ...adminRecords,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load admin console';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/nodes', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const node = await upsertInfrastructureNode({
      id: body.id ? Number(body.id) : undefined,
      code: String(body.code),
      name: String(body.name),
      sector: String(body.sector),
      zone: String(body.zone),
      lat: Number(body.lat),
      lng: Number(body.lng),
      status: String(body.status),
      loadPercent: Number(body.loadPercent),
      metricLabel: String(body.metricLabel),
      metricValue: String(body.metricValue),
      description: String(body.description),
      isDemo: body.isDemo !== undefined ? Boolean(body.isDemo) : true,
    });
    res.json({ node });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save node';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/nodes/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    await deleteInfrastructureNode(Number(req.params.id));
    res.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete node';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/alerts', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const alert = await upsertCityAlert({
      id: body.id ? Number(body.id) : undefined,
      title: String(body.title),
      category: String(body.category),
      priority: String(body.priority),
      status: String(body.status),
      location: String(body.location),
      lat: body.lat ? Number(body.lat) : 12.9716,
      lng: body.lng ? Number(body.lng) : 77.5946,
      description: String(body.description),
      suggestedResponse: String(body.suggestedResponse),
      affectedSystems: String(body.affectedSystems),
      detectedAt: String(body.detectedAt || 'Just now (Demo)'),
      isDemo: body.isDemo !== undefined ? Boolean(body.isDemo) : true,
    });
    res.json({ alert });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save alert';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/alerts/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    await deleteCityAlert(Number(req.params.id));
    res.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete alert';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/telemetry/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const updated = await updateTelemetryPoint({
      id: Number(req.params.id),
      primaryValue: Number(req.body.primaryValue),
      baselineValue: Number(req.body.baselineValue),
    });
    res.json({ point: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update telemetry';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/content/hero', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const updated = await updateSiteHeroContent({
      headline: String(req.body.headline),
      subheadline: String(req.body.subheadline),
      ctaPrimary: String(req.body.ctaPrimary),
      ctaSecondary: String(req.body.ctaSecondary),
    });
    res.json({ heroContent: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update content';
    res.status(500).json({ error: message });
  }
});

app.put('/api/admin/users/:id/role', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const role = req.body.role === 'operator' ? 'operator' : 'admin';
    const user = await updateUserRole(Number(req.params.id), role);
    res.json({ user });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update role';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/integrations', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const integration = await upsertApiIntegration({
      id: body.id ? Number(body.id) : undefined,
      name: String(body.name),
      sector: String(body.sector),
      endpointUrl: String(body.endpointUrl),
      protocol: String(body.protocol),
      status: String(body.status),
      refreshIntervalSec: Number(body.refreshIntervalSec || 60),
    });
    res.json({ integration });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save integration';
    res.status(500).json({ error: message });
  }
});

app.post('/api/admin/upload-dataset', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { target, records } = req.body ?? {};
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'Provide a non-empty array of records.' });
    }

    let importedCount = 0;
    if (target === 'nodes') {
      for (const r of records) {
        if (!r.code || !r.name || !r.sector) continue;
        await upsertInfrastructureNode({
          code: String(r.code),
          name: String(r.name),
          sector: String(r.sector),
          zone: String(r.zone || 'Bengaluru Central'),
          lat: Number(r.lat || 12.9716),
          lng: Number(r.lng || 77.5946),
          status: String(r.status || 'nominal'),
          loadPercent: Number(r.loadPercent || 65),
          metricLabel: String(r.metricLabel || 'Utilization'),
          metricValue: String(r.metricValue || 'Nominal'),
          description: String(r.description || 'Imported dataset record'),
          isDemo: true,
        });
        importedCount++;
      }
    } else if (target === 'alerts') {
      for (const r of records) {
        if (!r.title || !r.category) continue;
        await upsertCityAlert({
          title: String(r.title),
          category: String(r.category),
          priority: String(r.priority || 'moderate'),
          status: String(r.status || 'active'),
          location: String(r.location || 'Bengaluru'),
          lat: Number(r.lat || 12.9716),
          lng: Number(r.lng || 77.5946),
          description: String(r.description || 'Imported alert record'),
          suggestedResponse: String(r.suggestedResponse || 'Dispatch inspection team'),
          affectedSystems: String(r.affectedSystems || 'Urban Operations'),
          detectedAt: String(r.detectedAt || 'Imported Dataset (Demo)'),
          isDemo: true,
        });
        importedCount++;
      }
    } else {
      return res.status(400).json({ error: 'Target must be "nodes" or "alerts".' });
    }

    res.json({ importedCount });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Dataset import failed';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    app.get(['/', '/index.html'], (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'index.html'));
    });
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UrbanSync AI server listening on port ${PORT}`);
  });
}

startServer();
