import { ArrowUpRight, Droplets, MapPin, Navigation, Trash2, Zap } from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import { PageId } from '../../types/city.ts';
import { BengaluruCitySearchBar } from './BengaluruCitySearchBar.tsx';
import { CityIncidentSimulatorPanel } from './CityIncidentSimulatorPanel.tsx';
import { DepartmentBengaluruMap } from './DepartmentBengaluruMap.tsx';

interface DepartmentPortalSectionProps {
  onNavigatePage: (page: PageId) => void;
  mapsApiKey?: string;
  quotaExceeded?: boolean;
}

export function DepartmentPortalSection({
  onNavigatePage,
  mapsApiKey = '',
  quotaExceeded = false,
}: DepartmentPortalSectionProps) {
  const {
    locationSnapshots,
    selectedLocationId,
    setSelectedLocationId,
    openLocationDashboard,
  } = useCitySimulation();

  const waterAlerts = locationSnapshots.filter((s) => s.water.status === 'Critical').length;
  const peakRain = Math.max(...locationSnapshots.map((s) => s.water.rainfallMm), 11);

  const powerOutages = locationSnapshots.filter((s) => s.electricity.outageActive);
  const heavyTrafficZones = locationSnapshots.filter((s) => s.traffic.status === 'Heavy').length;
  const avgSpeed = Math.round(
    locationSnapshots.reduce((sum, s) => sum + s.traffic.avgSpeedKmh, 0) /
      Math.max(1, locationSnapshots.length)
  );
  const wasteOverflowCount = locationSnapshots.filter(
    (s) => s.waste.status === 'Overflow Risk'
  ).length;
  const avgWasteSla = Math.round(
    locationSnapshots.reduce((sum, s) => sum + s.waste.collectionPct, 0) /
      Math.max(1, locationSnapshots.length)
  );

  const portals: {
    id: 'water' | 'electricity' | 'traffic' | 'waste';
    title: string;
    subtitle: string;
    icon: typeof Droplets;
    liveStat: string;
    cascadeStatus: string;
    stressed: boolean;
  }[] = [
    {
      id: 'water',
      title: 'Water Management',
      subtitle: 'Water Intelligence & Flood Monitoring',
      icon: Droplets,
      liveStat:
        waterAlerts > 0
          ? `${peakRain} mm/hr · ${waterAlerts} Critical Wards`
          : `${peakRain} mm/hr · ${locationSnapshots.length} Wards Watch`,
      cascadeStatus: 'Links rainfall & drain capacity to Traffic & Waste',
      stressed: waterAlerts > 0,
    },
    {
      id: 'electricity',
      title: 'Electricity Management',
      subtitle: 'Power Intelligence & Infrastructure Monitoring',
      icon: Zap,
      liveStat:
        powerOutages.length > 0
          ? `Outage: ${powerOutages[0].location.name}${powerOutages.length > 1 ? ` +${powerOutages.length - 1}` : ''}`
          : `${locationSnapshots.length} Substations Monitored`,
      cascadeStatus: 'Links feeder outages to Traffic signals & Water pumps',
      stressed: powerOutages.length > 0,
    },
    {
      id: 'traffic',
      title: 'Traffic & Transportation',
      subtitle: 'Traffic Intelligence & Mobility Monitoring',
      icon: Navigation,
      liveStat: `${avgSpeed} km/h Avg · ${heavyTrafficZones} Heavy Corridors`,
      cascadeStatus: 'Responds live to rainfall floods & grid signal outages',
      stressed: heavyTrafficZones >= 4 || powerOutages.length > 0,
    },
    {
      id: 'waste',
      title: 'Waste Management',
      subtitle: 'Waste Intelligence & Urban Sanitation',
      icon: Trash2,
      liveStat: `${avgWasteSla}% SLA · ${wasteOverflowCount} Overflow Wards`,
      cascadeStatus: 'Links overflowing bins to Storm Drain waterlogging risk',
      stressed: wasteOverflowCount > 0,
    },
  ];

  return (
    <section
      id="problem"
      aria-label="Bengaluru City-Wide Connected Smart City Intelligence"
      className="py-16 md:py-20 bg-white border-t border-slate-200"
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        {/* Top Title + City-Wide Coverage Summary */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold text-blue-600 tracking-wide uppercase">
              City-Wide BBMP &amp; Infrastructure Network · {locationSnapshots.length} Localities Active
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              One Connected Bengaluru Intelligence Platform
            </h2>
            <p className="text-sm text-slate-600">
              Search any Bengaluru locality, BBMP ward, or road network, inspect all 4 urban sectors in one place, add new wards dynamically, and simulate cross-sector cascades city-wide.
            </p>
          </div>
          <span className="self-start md:self-auto inline-flex items-center gap-1.5 text-[11px] font-mono px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Expandable Ward Graph · Simulated &amp; API-Ready</span>
          </span>
        </div>

        {/* Prominent City-Wide Area Search Bar */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              Search Any Area in Bengaluru (Locality, Ward Number, or Major Road)
            </span>
            <span className="text-[11px] text-slate-500">
              Covering Koramangala, Indiranagar, Whitefield, Yelahanka, Devanahalli, Kengeri &amp; {locationSnapshots.length}+ Wards
            </span>
          </div>
          <BengaluruCitySearchBar />
        </div>

        {/* 4 Department Portal Consoles */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigatePage(p.id)}
                className="group text-left rounded-2xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-400 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                        p.stressed
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {p.stressed ? 'Alert Active' : 'Nominal'}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-blue-600">{p.title}</p>
                    <h3 className="font-display text-lg font-bold text-slate-900 mt-1 group-hover:text-blue-700 transition-colors">
                      {p.subtitle}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{p.cascadeStatus}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 w-full">
                  <span className="font-mono text-xs font-semibold text-slate-800 truncate">
                    {p.liveStat}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Open <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* One City-Wide Interactive Bengaluru Map */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                City-Wide Bengaluru Interactive Infrastructure &amp; Ward Map
              </h3>
              <p className="text-xs text-slate-500">
                Click any locality or ward boundary polygon to inspect live multi-sector health or launch its full Location Dashboard
              </p>
            </div>
          </div>
          <DepartmentBengaluruMap
            department="all"
            apiKey={mapsApiKey}
            quotaExceeded={quotaExceeded}
            snapshots={locationSnapshots}
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onOpenLocationDashboard={openLocationDashboard}
            legendLabels={{
              low: 'Nominal Locality',
              medium: 'Elevated / Watch',
              high: 'Critical Risk / Active Incident',
            }}
          />
        </div>

        {/* City-Wide Incident Simulation Control Panel */}
        <CityIncidentSimulatorPanel />
      </div>
    </section>
  );
}
