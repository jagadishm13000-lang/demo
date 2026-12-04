import { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  CheckCircle2,
  Droplets,
  HelpCircle,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import {
  CrossSectorImpactNote,
  IncidentProvenance,
  IncidentSeverity,
  LocationUrbanSnapshot,
  SectorCategory,
} from '../../data/bengaluruCityLocations.ts';
import { PageId } from '../../types/city.ts';

interface CrossSectorImpactSectionProps {
  department: SectorCategory;
  onNavigatePage: (page: PageId) => void;
}

const SECTION_META: Record<
  SectorCategory,
  {
    title: string;
    subtitle: string;
    originLabel: string;
    otherSectors: SectorCategory[];
  }
> = {
  water: {
    title: 'Cross-Sector Impact of Waterlogging',
    subtitle:
      'Live rule-based dependency trace showing how stormwater accumulation or blocked drains cascade into Traffic, Electricity, Waste, and Public Transportation.',
    originLabel: 'Water Intelligence',
    otherSectors: ['traffic', 'electricity', 'waste'],
  },
  electricity: {
    title: 'Cross-Sector Impact of Power Failure',
    subtitle:
      'Live rule-based dependency trace showing how substation faults or outages ripple across Traffic Signals, Water Pumping Stations, Waste Facilities, and Electric Transit.',
    originLabel: 'Electricity Intelligence',
    otherSectors: ['traffic', 'water', 'waste'],
  },
  waste: {
    title: 'Cross-Sector Impact of Waste Accumulation',
    subtitle:
      'Live rule-based dependency trace showing how overflowing bins or delayed waste collection clog Storm Drains, narrow Roads, obstruct Electrical Access, and affect Bus Stops.',
    originLabel: 'Waste Management',
    otherSectors: ['water', 'traffic', 'electricity'],
  },
  traffic: {
    title: 'Cross-Sector Impact of Traffic Congestion',
    subtitle:
      'Live rule-based dependency trace showing how corridor bottlenecks delay Water Maintenance/Tankers, BESCOM Repair Crews, Waste Compactors, and BMTC Bus Routes.',
    originLabel: 'Traffic & Transportation',
    otherSectors: ['water', 'electricity', 'waste'],
  },
};

const SECTOR_VISUALS: Record<
  SectorCategory | 'transportation',
  {
    label: string;
    icon: typeof Droplets;
    accentBorder: string;
    accentBg: string;
    accentText: string;
    badgeBg: string;
  }
> = {
  water: {
    label: 'Water Systems',
    icon: Droplets,
    accentBorder: 'border-cyan-400/40',
    accentBg: 'bg-cyan-500/10',
    accentText: 'text-cyan-300',
    badgeBg: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
  },
  electricity: {
    label: 'Electricity Grid',
    icon: Zap,
    accentBorder: 'border-amber-400/40',
    accentBg: 'bg-amber-500/10',
    accentText: 'text-amber-300',
    badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  waste: {
    label: 'Waste Management',
    icon: Trash2,
    accentBorder: 'border-emerald-400/40',
    accentBg: 'bg-emerald-500/10',
    accentText: 'text-emerald-300',
    badgeBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  traffic: {
    label: 'Traffic Corridors',
    icon: Navigation,
    accentBorder: 'border-rose-400/40',
    accentBg: 'bg-rose-500/10',
    accentText: 'text-rose-300',
    badgeBg: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  },
  transportation: {
    label: 'Public Transportation',
    icon: Bus,
    accentBorder: 'border-violet-400/40',
    accentBg: 'bg-violet-500/10',
    accentText: 'text-violet-300',
    badgeBg: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
  },
};

function formatProvenanceBadge(
  prov: IncidentProvenance | 'possible' | 'baseline'
): { label: string; className: string } {
  switch (prov) {
    case 'confirmed':
      return {
        label: 'Confirmed Incident',
        className: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
      };
    case 'reported':
      return {
        label: 'Reported Incident',
        className: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
      };
    case 'simulated':
      return {
        label: 'Simulated Incident',
        className: 'bg-violet-500/25 text-violet-200 border-violet-400/50',
      };
    case 'predicted':
      return {
        label: 'Predicted Impact',
        className: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
      };
    case 'possible':
      return {
        label: 'Possible Impact · Verify',
        className: 'bg-slate-700/70 text-slate-200 border-slate-500/60',
      };
    default:
      return {
        label: 'Baseline Monitoring',
        className: 'bg-slate-800 text-slate-300 border-slate-600',
      };
  }
}

function severityPillClass(sev: IncidentSeverity | 'nominal') {
  if (sev === 'critical') return 'bg-rose-500/20 text-rose-200 border-rose-400/50';
  if (sev === 'high') return 'bg-orange-500/20 text-orange-200 border-orange-400/50';
  if (sev === 'moderate') return 'bg-amber-500/20 text-amber-200 border-amber-400/50';
  if (sev === 'low') return 'bg-sky-500/20 text-sky-200 border-sky-400/50';
  return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40';
}

function scoreLocalityForDepartment(snap: LocationUrbanSnapshot, dept: SectorCategory): number {
  const hasDirectDeptIncident = snap.activeIncidents.some(
    (inc) => inc.category === dept && !inc.title.startsWith('Spillover from')
  );
  const incBonus = hasDirectDeptIncident ? 200 : 0;
  if (dept === 'water') return incBonus + snap.water.drainLoadPct + snap.water.rainfallMm;
  if (dept === 'electricity') {
    return incBonus + (snap.electricity.outageActive ? 180 : snap.electricity.gridLoadPct);
  }
  if (dept === 'waste') return incBonus + snap.waste.overflowBins * 14 + (100 - snap.waste.collectionPct);
  return incBonus + snap.traffic.congestionPct;
}

export function CrossSectorImpactSection({
  department,
  onNavigatePage,
}: CrossSectorImpactSectionProps) {
  const {
    locationSnapshots,
    snapshotById,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
    dispatchedActionIds,
    toggleActionDispatch,
  } = useCitySimulation();

  const meta = SECTION_META[department];

  // Resolve focused Bengaluru locality: user's selectedLocationId, or highest-priority locality for this department
  const activeSnap = useMemo(() => {
    if (selectedLocationId && snapshotById[selectedLocationId]) {
      return snapshotById[selectedLocationId];
    }
    const ranked = [...locationSnapshots].sort(
      (a, b) => scoreLocalityForDepartment(b, department) - scoreLocalityForDepartment(a, department)
    );
    return ranked[0] || locationSnapshots[0];
  }, [selectedLocationId, snapshotById, locationSnapshots, department]);

  const loc = activeSnap.location;

  // Identify primary incident for this department at this location (or neighbor spillover, or live telemetry baseline)
  const primaryIncident = useMemo(() => {
    const direct = activeSnap.activeIncidents.find(
      (inc) => inc.category === department && !inc.title.startsWith('Spillover from')
    );
    if (direct) return direct;
    const anyDept = activeSnap.activeIncidents.find((inc) => inc.category === department);
    if (anyDept) return anyDept;
    return activeSnap.activeIncidents[0] || null;
  }, [activeSnap, department]);

  const originProvenance: IncidentProvenance | 'baseline' = primaryIncident
    ? primaryIncident.provenance
    : 'baseline';

  const originSeverity: IncidentSeverity | 'nominal' = useMemo(() => {
    if (primaryIncident && primaryIncident.category === department) return primaryIncident.severity;
    if (department === 'water') {
      return activeSnap.water.status === 'Critical'
        ? 'high'
        : activeSnap.water.status === 'Watch'
        ? 'moderate'
        : 'low';
    }
    if (department === 'electricity') {
      return activeSnap.electricity.outageActive
        ? 'critical'
        : activeSnap.electricity.status === 'Stressed'
        ? 'high'
        : 'low';
    }
    if (department === 'waste') {
      return activeSnap.waste.status === 'Overflow Risk'
        ? 'high'
        : activeSnap.waste.status === 'Delayed'
        ? 'moderate'
        : 'low';
    }
    return activeSnap.traffic.status === 'Heavy'
      ? 'high'
      : activeSnap.traffic.status === 'Moderate'
      ? 'moderate'
      : 'low';
  }, [primaryIncident, activeSnap, department]);

  const originTitle = useMemo(() => {
    if (primaryIncident && primaryIncident.category === department) {
      return primaryIncident.title;
    }
    if (department === 'water') {
      return `${activeSnap.water.status} Stormwater Load (${activeSnap.water.rainfallMm} mm/hr · ${activeSnap.water.drainLoadPct}% drain capacity) in ${loc.name}`;
    }
    if (department === 'electricity') {
      return activeSnap.electricity.outageActive
        ? `Power Failure at ${loc.infrastructure.electricitySubstation} (${loc.name})`
        : `${activeSnap.electricity.status} BESCOM Load (${activeSnap.electricity.gridLoadPct}%) at ${loc.infrastructure.electricitySubstation}`;
    }
    if (department === 'waste') {
      return `${activeSnap.waste.overflowBins} Overflowing Bins (${activeSnap.waste.collectionPct}% SLA) near ${loc.infrastructure.wasteHub}`;
    }
    return `${activeSnap.traffic.status} Traffic Flow (${activeSnap.traffic.congestionPct}% index · ${activeSnap.traffic.avgSpeedKmh} km/h) along ${loc.infrastructure.trafficCorridor}`;
  }, [primaryIncident, department, activeSnap, loc]);

  // Build deterministic downstream impact cards for each of the 3 other departments + Transportation
  const downstreamCards = useMemo(() => {
    interface DownstreamImpactCard {
      key: string;
      sector: SectorCategory | 'transportation';
      title: string;
      severity: IncidentSeverity | 'nominal';
      provenance: IncidentProvenance | 'possible' | 'baseline';
      assetLabel: string;
      description: string;
      navTarget: PageId;
    }

    const buildSectorCard = (target: SectorCategory): DownstreamImpactCard => {
      // Prefer direct cross-sector note from this department at this location
      const matchingNote: CrossSectorImpactNote | undefined =
        activeSnap.crossSectorImpacts.find(
          (c) => c.sector === target && c.sourceSector === department
        ) || activeSnap.crossSectorImpacts.find((c) => c.sector === target);

      if (matchingNote) {
        return {
          key: target,
          sector: target,
          title: SECTOR_VISUALS[target].label,
          severity: matchingNote.severity,
          provenance: matchingNote.provenance,
          assetLabel: matchingNote.assetName
            ? `Known Asset: ${matchingNote.assetName}`
            : 'Possible impact — field verification required',
          description: matchingNote.reason,
          navTarget: target as PageId,
        };
      }

      // Deterministic rule fallback per source department -> target department using real location telemetry & infrastructure
      if (department === 'water') {
        if (target === 'traffic') {
          return {
            key: target,
            sector: target,
            title: 'Traffic Congestion & Closures',
            severity: activeSnap.water.status === 'Critical' ? 'high' : 'low',
            provenance: activeSnap.water.status === 'Critical' ? 'predicted' : 'possible',
            assetLabel: `Known Asset: ${loc.infrastructure.trafficCorridor}`,
            description:
              activeSnap.water.status === 'Critical'
                ? `Surface waterlogging (${activeSnap.water.waterloggingDepthM} m) slowing ${loc.majorRoads[0]} and adjacent underpasses.`
                : `Low-lying stretches along ${loc.majorRoads[0]} may face localized wet-pavement slowdowns if rainfall intensifies.`,
            navTarget: 'traffic' as PageId,
          };
        }
        if (target === 'electricity') {
          return {
            key: target,
            sector: target,
            title: 'Electrical Infrastructure Risk',
            severity: activeSnap.water.status === 'Critical' ? 'moderate' : 'low',
            provenance: 'possible' as const,
            assetLabel: loc.infrastructure.electricitySubstation
              ? `Flagged for Inspection: ${loc.infrastructure.electricitySubstation}`
              : 'Possible risk — verification needed',
            description: `Moisture/flooding exposure around low-lying RMUs fed by ${loc.infrastructure.electricitySubstation} requires preventive BESCOM inspection.`,
            navTarget: 'electricity' as PageId,
          };
        }
        return {
          key: target,
          sector: target,
          title: 'Waste Wash & Drain Blockage',
          severity: activeSnap.waste.overflowBins >= 3 ? 'high' : 'moderate',
          provenance: activeSnap.waste.overflowBins >= 3 ? 'predicted' : 'possible',
          assetLabel: `Known Asset: ${loc.infrastructure.wasteHub}`,
          description:
            activeSnap.waste.overflowBins >= 3
              ? `Active bin overflow (${activeSnap.waste.overflowBins} bins) near ${loc.infrastructure.wasteHub} increases plastic blockage at storm grates.`
              : `Possible uncollected street waste wash toward ${loc.infrastructure.waterAsset} inlets; verify kerbside clearance.`,
          navTarget: 'waste' as PageId,
        };
      }

      if (department === 'electricity') {
        if (target === 'traffic') {
          return {
            key: target,
            sector: target,
            title: 'Traffic Signals & Junctions',
            severity: activeSnap.electricity.outageActive ? 'critical' : 'low',
            provenance: activeSnap.electricity.outageActive ? 'predicted' : 'possible',
            assetLabel: `Known Corridor: ${loc.infrastructure.trafficCorridor}`,
            description: activeSnap.electricity.outageActive
              ? `${activeSnap.electricity.affectedSignalsCount} signalized junctions on ${loc.majorRoads[0]} switched to flashing/manual control.`
              : `Junction controllers along ${loc.majorRoads[0]} depend on ${loc.infrastructure.electricitySubstation} feeder stability.`,
            navTarget: 'traffic' as PageId,
          };
        }
        if (target === 'water') {
          return {
            key: target,
            sector: target,
            title: 'Water Pumping & Lift Stations',
            severity: activeSnap.electricity.outageActive ? 'high' : 'low',
            provenance: activeSnap.electricity.outageActive ? 'predicted' : 'possible',
            assetLabel: `Known Asset: ${loc.infrastructure.waterAsset}`,
            description: activeSnap.electricity.outageActive
              ? `${activeSnap.electricity.pumpsOnBackup} pumping units at ${loc.infrastructure.waterAsset} operating on diesel backup (-35% capacity).`
              : `Booster & dewatering pumps at ${loc.infrastructure.waterAsset} require uninterrupted primary grid feed during rain.`,
            navTarget: 'water' as PageId,
          };
        }
        return {
          key: target,
          sector: target,
          title: 'Waste Facilities & Compactors',
          severity: 'low',
          provenance: 'possible' as const,
          assetLabel: `Possible Dependency: ${loc.infrastructure.wasteHub}`,
          description: `Possible impact on electric weighbridges & stationary compactors at ${loc.infrastructure.wasteHub} if feeder outage extends (needs station confirmation).`,
          navTarget: 'waste' as PageId,
        };
      }

      if (department === 'waste') {
        if (target === 'water') {
          return {
            key: target,
            sector: target,
            title: 'Drainage Blockage & Flood Hazard',
            severity: activeSnap.waste.status === 'Overflow Risk' ? 'high' : 'moderate',
            provenance: activeSnap.waste.status === 'Overflow Risk' ? 'predicted' : 'possible',
            assetLabel: `Known Asset: ${loc.infrastructure.waterAsset}`,
            description: `Accumulated litter near ${loc.infrastructure.wasteHub} risks obstructing ${loc.infrastructure.waterAsset} storm grates, escalating flood risk in rain.`,
            navTarget: 'water' as PageId,
          };
        }
        if (target === 'traffic') {
          return {
            key: target,
            sector: target,
            title: 'Road Obstruction & Slowdowns',
            severity: activeSnap.waste.overflowBins >= 3 ? 'moderate' : 'low',
            provenance: activeSnap.waste.overflowBins >= 3 ? 'predicted' : 'possible',
            assetLabel: `Known Corridor: ${loc.infrastructure.trafficCorridor}`,
            description: `Kerbside garbage overflow and stopped compactor loading bays narrow carriageways along ${loc.majorRoads[0]}.`,
            navTarget: 'traffic' as PageId,
          };
        }
        return {
          key: target,
          sector: target,
          title: 'Electrical Maintenance Access',
          severity: 'low',
          provenance: 'possible' as const,
          assetLabel: `Possible Impact: ${loc.infrastructure.electricitySubstation}`,
          description: `Possible access obstruction around roadside feeder pillars; verify maintenance clearance near ${loc.infrastructure.electricitySubstation}.`,
          navTarget: 'electricity' as PageId,
        };
      }

      // source department === 'traffic'
      if (target === 'water') {
        return {
          key: target,
          sector: target,
          title: 'Water Tanker & Drain Crew Delays',
          severity: activeSnap.traffic.status === 'Heavy' ? 'moderate' : 'low',
          provenance: activeSnap.traffic.status === 'Heavy' ? 'predicted' : 'possible',
          assetLabel: `Target Asset: ${loc.infrastructure.waterAsset}`,
          description:
            activeSnap.traffic.status === 'Heavy'
              ? `Heavy congestion (${activeSnap.traffic.avgSpeedKmh} km/h) delays mobile pump units and BWSSB tankers heading to ${loc.infrastructure.waterAsset}.`
              : `Emergency dewatering dispatches along ${loc.majorRoads[0]} depend on corridor clearance.`,
          navTarget: 'water' as PageId,
        };
      }
      if (target === 'electricity') {
        return {
          key: target,
          sector: target,
          title: 'BESCOM Repair Team Dispatch',
          severity: activeSnap.traffic.status === 'Heavy' ? 'moderate' : 'low',
          provenance: 'possible' as const,
          assetLabel: `Target Asset: ${loc.infrastructure.electricitySubstation}`,
          description: `Possible delay (+${Math.max(8, activeSnap.traffic.transitDelayMin)} min) for BESCOM fault-restoration vans moving through ${loc.infrastructure.trafficCorridor}.`,
          navTarget: 'electricity' as PageId,
        };
      }
      return {
        key: target,
        sector: target,
        title: 'Garbage Collection Vehicle Delays',
        severity: activeSnap.waste.compactorDelayMin > 8 ? 'high' : 'moderate',
        provenance: activeSnap.waste.compactorDelayMin > 8 ? 'predicted' : 'possible',
        assetLabel: `Known Hub: ${loc.infrastructure.wasteHub}`,
        description: `Corridor bottlenecks add +${activeSnap.waste.compactorDelayMin} min delay to BBMP collection compactors servicing ${loc.infrastructure.wasteHub}.`,
        navTarget: 'waste' as PageId,
      };
    };

    const threeSectors: DownstreamImpactCard[] = meta.otherSectors.map(buildSectorCard);

    // 4th downstream card: Public Transportation (BMTC / EV Buses / Stops)
    const transitDelay = activeSnap.traffic.transitDelayMin;
    const transportCard: DownstreamImpactCard = (() => {
      if (department === 'water') {
        return {
          key: 'transportation' as const,
          sector: 'transportation' as const,
          title: 'Transportation (BMTC Buses & Stops)',
          severity: (activeSnap.water.status === 'Critical' ? 'high' : 'moderate') as IncidentSeverity,
          provenance: (activeSnap.water.status === 'Critical' ? 'predicted' : 'possible') as IncidentProvenance | 'possible',
          assetLabel: `Corridor Bus Stops: ${loc.majorRoads.slice(0, 2).join(', ')}`,
          description:
            activeSnap.water.status === 'Critical'
              ? `Waterlogging along ${loc.majorRoads[0]} delays BMTC feeder routes (+${Math.max(12, transitDelay)} min) and floods curbside boarding bays.`
              : `Possible localized BMTC boarding bay splash/delay along ${loc.majorRoads[0]} during intense showers.`,
          navTarget: 'traffic' as PageId,
        };
      }
      if (department === 'electricity') {
        return {
          key: 'transportation' as const,
          sector: 'transportation' as const,
          title: 'Electric Public Transit Infrastructure',
          severity: (activeSnap.electricity.outageActive ? 'high' : 'low') as IncidentSeverity,
          provenance: (activeSnap.electricity.outageActive ? 'predicted' : 'possible') as IncidentProvenance | 'possible',
          assetLabel: `Transit Corridor: ${loc.infrastructure.trafficCorridor}`,
          description: activeSnap.electricity.outageActive
            ? `Depot EV fast-chargers and junction priority beacons along ${loc.majorRoads[0]} require auxiliary power routing (+${Math.max(10, transitDelay)} min headway impact).`
            : `Possible EV feeder charging slowdown near ${loc.infrastructure.electricitySubstation} if grid load exceeds 90%.`,
          navTarget: 'traffic' as PageId,
        };
      }
      if (department === 'waste') {
        return {
          key: 'transportation' as const,
          sector: 'transportation' as const,
          title: 'Transportation & Bus Stop Access',
          severity: (activeSnap.waste.overflowBins >= 4 ? 'moderate' : 'low') as IncidentSeverity,
          provenance: 'possible' as const,
          assetLabel: `Possible Impact: ${loc.majorRoads[0]} Bus Bays`,
          description: `Possible spillover of overflowing kerbside bins onto passenger waiting bays and bus pull-in lanes near ${loc.infrastructure.wasteHub} (verify site clearance).`,
          navTarget: 'traffic' as PageId,
        };
      }
      return {
        key: 'transportation' as const,
        sector: 'transportation' as const,
        title: 'Transportation (BMTC & Commuter Routes)',
        severity: (activeSnap.traffic.status === 'Heavy' ? 'high' : 'moderate') as IncidentSeverity,
        provenance: 'predicted' as const,
        assetLabel: `Known Corridor: ${loc.infrastructure.trafficCorridor}`,
        description: `Queue spillback along ${loc.majorRoads.slice(0, 2).join(' & ')} reduces schedule adherence for BMTC buses by +${Math.max(6, transitDelay)} min.`,
        navTarget: 'traffic' as PageId,
      };
    })();

    return [...threeSectors, transportCard];
  }, [activeSnap, department, loc, meta.otherSectors]);

  // Explicit 2-question summary answers
  const answerWhatHappening = useMemo(() => {
    if (department === 'water') {
      return `In ${loc.name} (${loc.wardNumber}), ${loc.infrastructure.waterAsset} is at ${activeSnap.water.drainLoadPct}% storm drain capacity with ${activeSnap.water.rainfallMm} mm/hr rainfall and est. ${activeSnap.water.waterloggingDepthM} m pooling (${activeSnap.water.status}).`;
    }
    if (department === 'electricity') {
      return activeSnap.electricity.outageActive
        ? `In ${loc.name} (${loc.wardNumber}), ${loc.infrastructure.electricitySubstation} has an active feeder outage putting ${activeSnap.electricity.affectedSignalsCount} traffic signals and ${activeSnap.electricity.pumpsOnBackup} pumping units on backup.`
        : `In ${loc.name} (${loc.wardNumber}), ${loc.infrastructure.electricitySubstation} is running at ${activeSnap.electricity.gridLoadPct}% thermal load (${activeSnap.electricity.status}).`;
    }
    if (department === 'waste') {
      return `In ${loc.name} (${loc.wardNumber}), ${loc.infrastructure.wasteHub} reports ${activeSnap.waste.overflowBins} overflowing smart bins (${activeSnap.waste.uncollectedReports} pending alerts) and ${activeSnap.waste.collectionPct}% SLA (${activeSnap.waste.status}).`;
    }
    return `In ${loc.name} (${loc.wardNumber}), ${loc.infrastructure.trafficCorridor} is experiencing ${activeSnap.traffic.congestionPct}% congestion at ${activeSnap.traffic.avgSpeedKmh} km/h average speed (${activeSnap.traffic.signalState}).`;
  }, [department, loc, activeSnap]);

  const answerOtherDepartments = useMemo(() => {
    return downstreamCards
      .map((c) => `${c.title} (${formatProvenanceBadge(c.provenance).label}): ${c.description}`)
      .join(' ');
  }, [downstreamCards]);

  const quickLocalities = useMemo(() => {
    const baseIds = ['koramangala', 'whitefield', 'silk-board', 'indiranagar', 'bellandur', 'electronic-city', 'hebbal'];
    const base = baseIds
      .map((id) => snapshotById[id])
      .filter((s): s is LocationUrbanSnapshot => Boolean(s));
    if (!base.some((s) => s.location.id === activeSnap.location.id)) {
      return [activeSnap, ...base.slice(0, 6)];
    }
    return base;
  }, [snapshotById, activeSnap]);

  return (
    <section
      aria-label={meta.title}
      className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-slate-950 via-[#0b1936] to-slate-900 p-5 md:p-7 text-slate-100 shadow-xl space-y-6"
    >
      {/* Header & Synchronized Locality Picker */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-cyan-500/20 pb-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 font-semibold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Interconnected Smart City Matrix
            </span>
            <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-md border font-semibold ${formatProvenanceBadge(originProvenance).className}`}>
              {formatProvenanceBadge(originProvenance).label}
            </span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
            {meta.title}
          </h2>
          <p className="text-xs md:text-sm text-slate-300 leading-relaxed">{meta.subtitle}</p>
        </div>

        {/* Synchronized Bengaluru Locality Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <div className="space-y-1">
            <label
              htmlFor={`cross-sector-loc-${department}`}
              className="block text-[10px] font-mono uppercase tracking-wider text-cyan-300"
            >
              Active Bengaluru Locality (Shared Across All 4 Pages)
            </label>
            <div className="flex items-center gap-2">
              <select
                id={`cross-sector-loc-${department}`}
                value={activeSnap.location.id}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-cyan-400/35 bg-slate-900/90 text-xs font-semibold text-white focus:outline-none focus:border-cyan-300"
              >
                {locationSnapshots.map((s) => (
                  <option key={s.location.id} value={s.location.id}>
                    {s.location.name} ({s.location.wardNumber})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => openLocationDashboard(activeSnap.location.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                <span>Ward Detail</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Locality Switch Pills + Live 4-Department Status for Selected Locality */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-slate-400 mr-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            Quick Focus:
          </span>
          {quickLocalities.map((s) => {
            const active = s.location.id === activeSnap.location.id;
            return (
              <button
                key={s.location.id}
                type="button"
                onClick={() => setSelectedLocationId(s.location.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-cyan-400/50 hover:text-white'
                }`}
              >
                {s.location.name}
              </button>
            );
          })}
        </div>

        {/* 4-Department Unified Status Strip for the Selected Locality */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigatePage('water')}
            className="text-left rounded-xl border border-cyan-400/30 bg-slate-900/70 hover:bg-slate-900 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
              <span className="inline-flex items-center gap-1 font-bold">
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                Water ({loc.name})
              </span>
              <span>{activeSnap.water.status}</span>
            </div>
            <p className="text-xs font-semibold text-white mt-1 tabular-nums">
              {activeSnap.water.drainLoadPct}% Drain · {activeSnap.water.rainfallMm} mm/hr
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('electricity')}
            className="text-left rounded-xl border border-amber-400/30 bg-slate-900/70 hover:bg-slate-900 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
              <span className="inline-flex items-center gap-1 font-bold">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                Electricity ({loc.name})
              </span>
              <span>{activeSnap.electricity.status}</span>
            </div>
            <p className="text-xs font-semibold text-white mt-1 tabular-nums">
              {activeSnap.electricity.outageActive
                ? `OUTAGE (${activeSnap.electricity.affectedSignalsCount} signals off)`
                : `${activeSnap.electricity.gridLoadPct}% Feeder Load`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('waste')}
            className="text-left rounded-xl border border-emerald-400/30 bg-slate-900/70 hover:bg-slate-900 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
              <span className="inline-flex items-center gap-1 font-bold">
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Waste ({loc.name})
              </span>
              <span>{activeSnap.waste.status}</span>
            </div>
            <p className="text-xs font-semibold text-white mt-1 tabular-nums">
              {activeSnap.waste.collectionPct}% SLA · {activeSnap.waste.overflowBins} Overflow Bins
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('traffic')}
            className="text-left rounded-xl border border-rose-400/30 bg-slate-900/70 hover:bg-slate-900 p-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-rose-300">
              <span className="inline-flex items-center gap-1 font-bold">
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                Traffic ({loc.name})
              </span>
              <span>{activeSnap.traffic.status}</span>
            </div>
            <p className="text-xs font-semibold text-white mt-1 tabular-nums">
              {activeSnap.traffic.congestionPct}% Index · {activeSnap.traffic.avgSpeedKmh} km/h
            </p>
          </button>
        </div>
      </div>

      {/* Explicit 2-Question Executive Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-blue-400/30 bg-blue-950/50 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
            <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>1. What is happening in {meta.originLabel}?</span>
          </div>
          <p className="text-xs md:text-sm text-slate-100 leading-relaxed">{answerWhatHappening}</p>
        </div>

        <div className="rounded-xl border border-cyan-400/30 bg-slate-900/80 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>2. What is happening to the other departments because of this incident?</span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed line-clamp-3">{answerOtherDepartments}</p>
        </div>
      </div>

      {/* VISUAL CASCADE FLOW DIAGRAM WITH ANIMATED CONNECTION LINES */}
      <div className="rounded-2xl border border-cyan-500/25 bg-slate-950/65 p-4 md:p-6 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-cyan-300">
          <span>INTERCONNECTED CASCADE FLOW DIAGRAM</span>
          <span className="text-slate-400">
            Original Incident → Affected Location → Connected Departments &amp; Transit → Recommended Actions
          </span>
        </div>

        {/* Node 1 & 2: Original Incident + Affected Location */}
        <motion.div
          key={`${activeSnap.location.id}-${department}-${originTitle}`}
          initial={{ opacity: 0.7, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-xl border border-blue-400/45 bg-gradient-to-r from-blue-950/90 via-slate-900/95 to-cyan-950/80 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
        >
          <div className="md:col-span-7 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-500/25 text-blue-200 border border-blue-400/40 font-bold">
                Original Incident
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border font-bold ${severityPillClass(
                  originSeverity
                )}`}
              >
                Severity: {originSeverity}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                  formatProvenanceBadge(originProvenance).className
                }`}
              >
                {formatProvenanceBadge(originProvenance).label}
              </span>
            </div>
            <h3 className="text-sm md:text-base font-bold text-white">{originTitle}</h3>
            {primaryIncident?.description && (
              <p className="text-xs text-slate-300">{primaryIncident.description}</p>
            )}
          </div>

          <div className="md:col-span-5 rounded-lg border border-cyan-400/25 bg-slate-950/60 p-3 space-y-1">
            <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold block">
              Affected Location &amp; Spillover Neighbors
            </span>
            <p className="text-xs font-bold text-white">
              {loc.name} ({loc.wardNumber}) · {loc.bbmpZone} Zone
            </p>
            <p className="text-[11px] text-slate-300">
              Corridors: {loc.majorRoads.slice(0, 2).join(', ')}
            </p>
            <p className="text-[11px] font-mono text-cyan-200">
              Connected Neighbors: {loc.neighbors.slice(0, 3).join(', ')}
            </p>
          </div>
        </motion.div>

        {/* Animated SVG Cascade Connection Lines */}
        <div className="hidden lg:block w-full h-14 -my-1" aria-hidden="true">
          <svg viewBox="0 0 1000 64" className="w-full h-full overflow-visible" preserveAspectRatio="none">
            <defs>
              <linearGradient id={`cascadeLineGrad-${department}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            {[125, 375, 625, 875].map((targetX, idx) => (
              <g key={targetX}>
                <path
                  d={`M 500 0 C 500 32, ${targetX} 26, ${targetX} 62`}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.2)"
                  strokeWidth="2"
                />
                <path
                  d={`M 500 0 C 500 32, ${targetX} 26, ${targetX} 62`}
                  fill="none"
                  stroke={`url(#cascadeLineGrad-${department})`}
                  strokeWidth="2.5"
                  strokeDasharray="8 6"
                  strokeLinecap="round"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="28"
                    to="0"
                    dur={`${1.1 + idx * 0.12}s`}
                    repeatCount="indefinite"
                  />
                </path>
                <circle cx={targetX} cy="60" r="3.5" fill="#22d3ee" />
              </g>
            ))}
            <circle cx="500" cy="4" r="4.5" fill="#38bdf8" />
          </svg>
        </div>

        {/* Mobile/Tablet connector arrow */}
        <div className="flex lg:hidden items-center justify-center py-1 text-cyan-400 text-xs font-mono">
          ↓ Animated Cross-Sector Cascade ↓
        </div>

        {/* Connected Department & Transportation Impact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {downstreamCards.map((card) => {
            const visual = SECTOR_VISUALS[card.sector];
            const Icon = visual.icon;
            const prov = formatProvenanceBadge(card.provenance);
            return (
              <motion.div
                key={card.key}
                initial={{ opacity: 0.85, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-xl border ${visual.accentBorder} ${visual.accentBg} p-4 flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${visual.accentText}`}>
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{card.title}</span>
                    </span>
                    <span
                      className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border font-bold shrink-0 ${severityPillClass(
                        card.severity
                      )}`}
                    >
                      {card.severity}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border font-semibold ${prov.className}`}>
                      {prov.label}
                    </span>
                  </div>

                  <p className="text-xs text-slate-100 leading-relaxed">{card.description}</p>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <p className="text-[10.5px] font-mono text-slate-300">{card.assetLabel}</p>
                  <button
                    type="button"
                    onClick={() => onNavigatePage(card.navTarget)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-cyan-300 hover:text-white cursor-pointer transition-colors"
                  >
                    <span>
                      Open{' '}
                      {card.navTarget === 'traffic'
                        ? 'Traffic & Transportation'
                        : card.navTarget.charAt(0).toUpperCase() + card.navTarget.slice(1)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Recommended Cross-Sector Actions Footer */}
        <div className="pt-4">
          <div className="rounded-xl border border-cyan-500/25 bg-slate-900/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-cyan-300 uppercase">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                Recommended Inter-Department Actions for {loc.name}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Synchronized across Water · Electricity · Waste · Traffic
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {activeSnap.recommendedActions.map((act) => {
                const dispatched = dispatchedActionIds.includes(act.id);
                return (
                  <div
                    key={act.id}
                    className="rounded-lg border border-slate-700/80 bg-slate-950/70 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                        <span className="uppercase font-bold text-cyan-300">{act.sector}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border ${
                            act.priority === 'Critical'
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                              : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                          }`}
                        >
                          {act.priority}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-white">{act.title}</p>
                      <p className="text-[11px] text-slate-300">{act.detail}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleActionDispatch(act.id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        dispatched
                          ? 'bg-emerald-600 text-white'
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      }`}
                    >
                      {dispatched && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{dispatched ? 'Crew Dispatched' : act.actionLabel}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
