import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiInsights,
  apiIntegrations,
  cityAlerts,
  infrastructureNodes,
  siteContent,
  telemetrySeries,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: nodeCount }] = await db
        .select({ value: count() })
        .from(infrastructureNodes);

      if (nodeCount > 0) return;

      await db
        .insert(infrastructureNodes)
        .values([
          {
            code: 'BLR-TRF-01',
            name: 'Silk Board Multi-Level Junction',
            sector: 'traffic',
            zone: 'Silk Board · HSR Corridor',
            lat: 12.9177,
            lng: 77.6238,
            status: 'critical',
            loadPercent: 91,
            metricLabel: 'Queue Density',
            metricValue: '1,840 veh/hr · 14 km/h avg',
            description:
              'High evening peak saturation across Outer Ring Road and Hosur Road interchange with cascading signal spillover.',
            isDemo: true,
          },
          {
            code: 'BLR-TRF-02',
            name: 'KR Puram Hanging Bridge Corridor',
            sector: 'traffic',
            zone: 'KR Puram · Whitefield Link',
            lat: 13.0012,
            lng: 77.6795,
            status: 'moderate',
            loadPercent: 76,
            metricLabel: 'Corridor Flow',
            metricValue: '1,420 veh/hr · 23 km/h avg',
            description:
              'Metro feeder interchange congestion during eastbound IT corridor shift transitions.',
            isDemo: true,
          },
          {
            code: 'BLR-TRF-03',
            name: 'Hebbal Flyover Northbound Arterial',
            sector: 'traffic',
            zone: 'Hebbal · Airport Expressway',
            lat: 13.0358,
            lng: 77.597,
            status: 'moderate',
            loadPercent: 68,
            metricLabel: 'Expressway Speed',
            metricValue: '31 km/h · 11 min delay',
            description:
              'Steady arterial flow with localized merge friction near Ring Road ramp.',
            isDemo: true,
          },
          {
            code: 'BLR-TRF-04',
            name: 'Marathahalli Outer Ring Road Node',
            sector: 'traffic',
            zone: 'Outer Ring Road · East',
            lat: 12.9592,
            lng: 77.6974,
            status: 'critical',
            loadPercent: 88,
            metricLabel: 'Congestion Index',
            metricValue: '88% saturation · +18 min',
            description:
              'Service-road constriction and bus-bay queuing impacting adjacent tech park egress lanes.',
            isDemo: true,
          },
          {
            code: 'BLR-ELC-01',
            name: 'Hoodi 220kV Receiving Substation',
            sector: 'electricity',
            zone: 'Whitefield · Mahadevapura',
            lat: 12.9916,
            lng: 77.7161,
            status: 'moderate',
            loadPercent: 82,
            metricLabel: 'Transformer Load',
            metricValue: '184 MW / 225 MVA',
            description:
              'Elevated commercial HVAC demand across Whitefield campuses; harmonic load balancing active.',
            isDemo: true,
          },
          {
            code: 'BLR-ELC-02',
            name: 'Indiranagar 66kV Urban Feeder',
            sector: 'electricity',
            zone: 'Indiranagar · 100ft Road',
            lat: 12.9784,
            lng: 77.6408,
            status: 'nominal',
            loadPercent: 61,
            metricLabel: 'Feeder Stability',
            metricValue: '99.4% uptime · 66.1 kV',
            description:
              'Balanced commercial and residential distribution with underground ring-main redundancy.',
            isDemo: true,
          },
          {
            code: 'BLR-ELC-03',
            name: 'Electronic City Phase II Grid Hub',
            sector: 'electricity',
            zone: 'Electronic City',
            lat: 12.8452,
            lng: 77.6602,
            status: 'critical',
            loadPercent: 89,
            metricLabel: 'Phase Imbalance',
            metricValue: '89% peak · Feeder B2 alert',
            description:
              'Localized feeder voltage dip detected during peak industrial cooling cycle.',
            isDemo: true,
          },
          {
            code: 'BLR-WTR-01',
            name: 'TK Halli Stage IV Pumping Relay',
            sector: 'water',
            zone: 'South Cauvery Trunk Line',
            lat: 12.9081,
            lng: 77.5619,
            status: 'nominal',
            loadPercent: 72,
            metricLabel: 'Trunk Pressure',
            metricValue: '4.2 bar · 480 MLD',
            description:
              'Steady pressurized Cauvery transmission feeding southern Bengaluru storage reservoirs.',
            isDemo: true,
          },
          {
            code: 'BLR-WTR-02',
            name: 'Koramangala 4th Block Distribution Main',
            sector: 'water',
            zone: 'Koramangala',
            lat: 12.9352,
            lng: 77.6245,
            status: 'critical',
            loadPercent: 44,
            metricLabel: 'Pressure Anomaly',
            metricValue: '1.8 bar (-38% drop)',
            description:
              'Acoustic flow variance suggests sub-surface joint seepage along 80ft Road arterial main.',
            isDemo: true,
          },
          {
            code: 'BLR-WTR-03',
            name: 'Yeshwanthpur North Reservoir',
            sector: 'water',
            zone: 'Yeshwanthpur · Northwest',
            lat: 13.0285,
            lng: 77.5409,
            status: 'nominal',
            loadPercent: 67,
            metricLabel: 'Reservoir Storage',
            metricValue: '79% capacity · 3.9 bar',
            description:
              'Nominal overnight replenishment schedule serving northwest residential wards.',
            isDemo: true,
          },
          {
            code: 'BLR-INF-01',
            name: 'MG Road – Trinity Civic Utility Corridor',
            sector: 'infrastructure',
            zone: 'Central Business District',
            lat: 12.9756,
            lng: 77.6066,
            status: 'nominal',
            loadPercent: 54,
            metricLabel: 'Asset Health',
            metricValue: '96% structural score',
            description:
              'Smart LED street-lighting grid, pedestrian underpass sensors, and stormwater drains operating nominally.',
            isDemo: true,
          },
          {
            code: 'BLR-INF-02',
            name: 'Bellandur Lake Stormwater Culvert',
            sector: 'infrastructure',
            zone: 'Bellandur · ORR South',
            lat: 12.9279,
            lng: 77.6762,
            status: 'moderate',
            loadPercent: 78,
            metricLabel: 'Drainage Capacity',
            metricValue: '78% siltation threshold',
            description:
              'Pre-monsoon sensor telemetry advises scheduled desilting before peak inflow.',
            isDemo: true,
          },
        ])
        .onConflictDoNothing();

      await db.insert(cityAlerts).values([
        {
          title: 'Silk Board – Outer Ring Road Gridlock Spillover',
          category: 'traffic',
          priority: 'critical',
          status: 'active',
          location: 'Silk Board Junction, HSR Corridor',
          lat: 12.9177,
          lng: 77.6238,
          description:
            'Queue spillover across eastbound ORR lanes is delaying emergency ambulance corridor clearance by an estimated 14 minutes.',
          suggestedResponse:
            'Extend green-phase cycle on ORR-Hosur ramp by 22s and route emergency dispatch via Agara service bypass.',
          affectedSystems: 'Traffic Signals · Emergency Response · BMTC Transit',
          detectedAt: '18:42 IST (Demo)',
          isDemo: true,
        },
        {
          title: 'Sub-Surface Pressure Drop on 80ft Road Main',
          category: 'water',
          priority: 'critical',
          status: 'investigating',
          location: 'Koramangala 4th Block, Bengaluru',
          lat: 12.9352,
          lng: 77.6245,
          description:
            'Telemetry indicates a 38% drop in downstream pressure (1.8 bar vs 2.9 bar baseline) with elevated night-flow acoustic signature.',
          suggestedResponse:
            'Isolate Sector 4B valve chamber, dispatch BWSSB acoustic leak crew, and divert supply via Ejipura bypass line.',
          affectedSystems: 'Water Supply · Road Surface Integrity · Traffic Detours',
          detectedAt: '17:15 IST (Demo)',
          isDemo: true,
        },
        {
          title: 'Feeder B2 Harmonic Load Spike & Voltage Dip',
          category: 'electricity',
          priority: 'critical',
          status: 'active',
          location: 'Electronic City Phase II Substation',
          lat: 12.8452,
          lng: 77.6602,
          description:
            'Transformer load crossed 89% capacity during peak commercial cooling, causing minor flicker on adjacent smart traffic controllers.',
          suggestedResponse:
            'Shift 18 MW non-critical load to Feeder A4 and engage battery UPS failover on Hosur Road intersections.',
          affectedSystems: 'Electricity Grid · Traffic Controllers · Industrial Parks',
          detectedAt: '18:10 IST (Demo)',
          isDemo: true,
        },
        {
          title: 'Bellandur Culvert Pre-Monsoon Siltation Advisory',
          category: 'infrastructure',
          priority: 'moderate',
          status: 'investigating',
          location: 'Bellandur Lake Outfall, ORR South',
          lat: 12.9279,
          lng: 77.6762,
          description:
            'Ultrasonic level monitors show 78% sediment accumulation reducing stormwater runoff capacity ahead of evening squalls.',
          suggestedResponse:
            'Schedule overnight mechanical desilting window (01:00–04:30 IST) to avoid Outer Ring Road lane closure.',
          affectedSystems: 'Stormwater Infrastructure · ORR Surface Traffic',
          detectedAt: '15:30 IST (Demo)',
          isDemo: true,
        },
        {
          title: 'Hoodi 220kV Thermal Margin Advisory',
          category: 'electricity',
          priority: 'moderate',
          status: 'active',
          location: 'Hoodi Receiving Station, Whitefield',
          lat: 12.9916,
          lng: 77.7161,
          description:
            'Ambient winding temperature trending +6°C above seasonal baseline under sustained IT corridor evening draw.',
          suggestedResponse:
            'Activate auxiliary cooling bank 2 and alert commercial microgrids to engage peak-shaving tariffs.',
          affectedSystems: 'Power Distribution · Water Booster Pumps',
          detectedAt: '16:55 IST (Demo)',
          isDemo: true,
        },
        {
          title: 'Indiranagar Underground Duct Inspection Completed',
          category: 'infrastructure',
          priority: 'low',
          status: 'resolved',
          location: '100ft Road, Indiranagar',
          lat: 12.9784,
          lng: 77.6408,
          description:
            'Smart utility duct moisture sensor triggered preventive seal maintenance; full telemetry verified nominal.',
          suggestedResponse: 'No further field intervention required; retain 7-day moisture watch.',
          affectedSystems: 'Fiber Ducts · Underground Power Feeders',
          detectedAt: '11:20 IST (Demo)',
          isDemo: true,
        },
      ]);

      await db.insert(telemetrySeries).values([
        // Traffic (Congestion Index %)
        { sector: 'traffic', timeLabel: '06:00', primaryValue: 28, baselineValue: 25, unit: '% Load', sortOrder: 1 },
        { sector: 'traffic', timeLabel: '09:00', primaryValue: 82, baselineValue: 74, unit: '% Load', sortOrder: 2 },
        { sector: 'traffic', timeLabel: '12:00', primaryValue: 61, baselineValue: 58, unit: '% Load', sortOrder: 3 },
        { sector: 'traffic', timeLabel: '15:00', primaryValue: 67, baselineValue: 62, unit: '% Load', sortOrder: 4 },
        { sector: 'traffic', timeLabel: '18:00', primaryValue: 91, baselineValue: 80, unit: '% Load', sortOrder: 5 },
        { sector: 'traffic', timeLabel: '21:00', primaryValue: 58, baselineValue: 50, unit: '% Load', sortOrder: 6 },
        // Electricity (Demand MW)
        { sector: 'electricity', timeLabel: '06:00', primaryValue: 2450, baselineValue: 2380, unit: 'MW', sortOrder: 1 },
        { sector: 'electricity', timeLabel: '09:00', primaryValue: 3210, baselineValue: 3050, unit: 'MW', sortOrder: 2 },
        { sector: 'electricity', timeLabel: '12:00', primaryValue: 3580, baselineValue: 3420, unit: 'MW', sortOrder: 3 },
        { sector: 'electricity', timeLabel: '15:00', primaryValue: 3740, baselineValue: 3500, unit: 'MW', sortOrder: 4 },
        { sector: 'electricity', timeLabel: '18:00', primaryValue: 3920, baselineValue: 3610, unit: 'MW', sortOrder: 5 },
        { sector: 'electricity', timeLabel: '21:00', primaryValue: 3340, baselineValue: 3180, unit: 'MW', sortOrder: 6 },
        // Water (MLD Distributed)
        { sector: 'water', timeLabel: '06:00', primaryValue: 1460, baselineValue: 1450, unit: 'MLD', sortOrder: 1 },
        { sector: 'water', timeLabel: '09:00', primaryValue: 1380, baselineValue: 1440, unit: 'MLD', sortOrder: 2 },
        { sector: 'water', timeLabel: '12:00', primaryValue: 1290, baselineValue: 1350, unit: 'MLD', sortOrder: 3 },
        { sector: 'water', timeLabel: '15:00', primaryValue: 1310, baselineValue: 1340, unit: 'MLD', sortOrder: 4 },
        { sector: 'water', timeLabel: '18:00', primaryValue: 1245, baselineValue: 1390, unit: 'MLD', sortOrder: 5 },
        { sector: 'water', timeLabel: '21:00', primaryValue: 1410, baselineValue: 1420, unit: 'MLD', sortOrder: 6 },
        // Infrastructure Incidents (Resolved vs Reported Index)
        { sector: 'infrastructure', timeLabel: 'Mon', primaryValue: 19, baselineValue: 14, unit: 'Tickets', sortOrder: 1 },
        { sector: 'infrastructure', timeLabel: 'Tue', primaryValue: 24, baselineValue: 18, unit: 'Tickets', sortOrder: 2 },
        { sector: 'infrastructure', timeLabel: 'Wed', primaryValue: 16, baselineValue: 15, unit: 'Tickets', sortOrder: 3 },
        { sector: 'infrastructure', timeLabel: 'Thu', primaryValue: 28, baselineValue: 20, unit: 'Tickets', sortOrder: 4 },
        { sector: 'infrastructure', timeLabel: 'Fri', primaryValue: 31, baselineValue: 22, unit: 'Tickets', sortOrder: 5 },
        { sector: 'infrastructure', timeLabel: 'Sat', primaryValue: 14, baselineValue: 12, unit: 'Tickets', sortOrder: 6 },
      ]);

      await db.insert(aiInsights).values([
        {
          patternTitle: 'Evening Grid-Traffic Coupling Along ORR East',
          affectedInfrastructure: 'Whitefield Substation · Marathahalli Signal Grid',
          riskLevel: 'high',
          confidence: 91,
          suggestedAction:
            'Pre-switch 14 intersection signal cabinets on ORR to auxiliary battery storage between 18:30 and 20:30 IST.',
          summary:
            'Historical correlation shows that voltage sags above 84% substation load precede traffic signal controller resets along Marathahalli.',
          detectedAt: 'Detected 18:25 IST · Demonstration Model',
          isDemo: true,
        },
        {
          patternTitle: 'Acoustic Seepage Signature Preceding Main Rupture',
          affectedInfrastructure: 'Koramangala 4th Block Water Trunk · 80ft Road',
          riskLevel: 'high',
          confidence: 87,
          suggestedAction:
            'Throttle Sector 4B booster pressure by 15% overnight and schedule non-destructive acoustic sweep before road excavation.',
          summary:
            'Subtle pressure oscillation during low-demand midnight hours matches pre-rupture patterns observed in aging cast-iron mains.',
          detectedAt: 'Detected 17:18 IST · Demonstration Model',
          isDemo: true,
        },
        {
          patternTitle: 'Stormwater Siltation Triggering Arterial Bottlenecks',
          affectedInfrastructure: 'Bellandur Culvert · Agara-Iblur Flyover Approach',
          riskLevel: 'elevated',
          confidence: 84,
          suggestedAction:
            'Dispatch vacuum-desilting unit 48 hours ahead of forecasted 15mm+ rainfall to prevent flash carriageway flooding.',
          summary:
            'Culvert capacity degradation above 75% amplifies traffic delay by 2.4x during moderate evening showers.',
          detectedAt: 'Detected 15:40 IST · Demonstration Model',
          isDemo: true,
        },
        {
          patternTitle: 'Water Pumping Load Shift Opportunity',
          affectedInfrastructure: 'TK Halli Pumping Relay · South Feeder Network',
          riskLevel: 'moderate',
          confidence: 93,
          suggestedAction:
            'Advance reservoir pumping window by 90 minutes to align with off-peak grid tariff and lower transformer stress.',
          summary:
            'Decoupling municipal water pumping from evening commercial demand reduces peak grid strain by ~42 MW.',
          detectedAt: 'Detected 14:10 IST · Demonstration Model',
          isDemo: true,
        },
      ]);

      await db
        .insert(siteContent)
        .values([
          {
            sectionKey: 'hero',
            headline: 'The city is connected. Its systems should be too.',
            subheadline:
              "UrbanSync AI brings Bengaluru's urban infrastructure into one intelligent ecosystem, helping cities understand, monitor and respond to problems before they escalate.",
            ctaPrimary: 'Explore UrbanSync',
            ctaSecondary: 'Enter City Dashboard',
          },
        ])
        .onConflictDoNothing();

      await db.insert(apiIntegrations).values([
        {
          name: 'Bengaluru Traffic Command Adapter (BTP / ICCC)',
          sector: 'traffic',
          endpointUrl: 'https://api-gateway.urbansync.local/v1/traffic/telemetry',
          protocol: 'REST / WebSocket Stream',
          status: 'sandbox',
          refreshIntervalSec: 30,
        },
        {
          name: 'BESCOM Grid Substation Telemetry Bridge',
          sector: 'electricity',
          endpointUrl: 'https://api-gateway.urbansync.local/v1/energy/substations',
          protocol: 'MQTT / GraphQL',
          status: 'ready',
          refreshIntervalSec: 60,
        },
        {
          name: 'BWSSB Water Pressure & Trunk Flow Connector',
          sector: 'water',
          endpointUrl: 'https://api-gateway.urbansync.local/v1/water/trunk-sensors',
          protocol: 'REST Webhook',
          status: 'sandbox',
          refreshIntervalSec: 120,
        },
        {
          name: 'BBMP Civic Asset & Stormwater Registry',
          sector: 'infrastructure',
          endpointUrl: 'https://api-gateway.urbansync.local/v1/civic/incidents',
          protocol: 'GeoJSON / REST',
          status: 'connected',
          refreshIntervalSec: 300,
        },
      ]);
    } catch (err) {
      seedPromise = null;
      throw err;
    }
  })();

  return seedPromise;
}
