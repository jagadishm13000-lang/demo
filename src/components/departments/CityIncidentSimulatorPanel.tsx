import { useEffect, useState } from 'react';
import {
  Activity,
  Droplets,
  Navigation,
  Play,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';
import { IncidentSeverity, SectorCategory } from '../../data/bengaluruCityLocations.ts';

interface CityIncidentSimulatorPanelProps {
  defaultCategory?: SectorCategory;
  compact?: boolean;
}

const INCIDENT_TYPE_OPTIONS: Record<SectorCategory, string[]> = {
  water: [
    'Heavy Rainfall / Waterlogging',
    'Blocked Stormwater Drain',
    'Lake / Rajakaluve Overflow',
  ],
  electricity: [
    'Power Failure / Feeder Outage',
    '66kV Substation Overload',
    'Transformer Fault',
  ],
  waste: [
    'Garbage Accumulation / Overflow',
    'Drain-Blocking Waste Surge',
    'Collection Route Disruption',
  ],
  traffic: [
    'Severe Traffic Congestion',
    'Road Closure / Bottleneck',
    'Junction Signal Failure',
  ],
};

export function CityIncidentSimulatorPanel({
  defaultCategory = 'water',
  compact = false,
}: CityIncidentSimulatorPanelProps) {
  const {
    locations,
    incidents,
    selectedLocationId,
    simulateIncident,
    removeIncident,
    resetAllSimulations,
    openLocationDashboard,
  } = useCitySimulation();

  const [locationId, setLocationId] = useState<string>(selectedLocationId || 'koramangala');
  const [category, setCategory] = useState<SectorCategory>(defaultCategory);
  const [incidentType, setIncidentType] = useState<string>(INCIDENT_TYPE_OPTIONS[defaultCategory][0]);
  const [severity, setSeverity] = useState<IncidentSeverity>('high');
  const [durationHours, setDurationHours] = useState<number>(6);

  useEffect(() => {
    if (selectedLocationId) {
      setLocationId(selectedLocationId);
    }
  }, [selectedLocationId]);

  const handleCategoryChange = (nextCat: SectorCategory) => {
    setCategory(nextCat);
    setIncidentType(INCIDENT_TYPE_OPTIONS[nextCat][0]);
  };

  const activeSimulated = incidents.filter((inc) => inc.provenance === 'simulated');

  const handleActivate = () => {
    simulateIncident({
      locationId,
      category,
      incidentType,
      severity,
      durationHours,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Interactive Cross-Sector Incident Simulation
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200 font-semibold">
              SIMULATED MODE · {locations.length} WARDS
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Select a Bengaluru locality, department, incident type, and severity to automatically compute cross-sector impacts across all 4 pages.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAllSimulations}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Simulation{activeSimulated.length > 0 ? ` (${activeSimulated.length})` : ''}</span>
        </button>
      </div>

      <div
        className={`grid grid-cols-1 ${
          compact ? 'md:grid-cols-6' : 'sm:grid-cols-2 lg:grid-cols-6'
        } gap-3 items-end`}
      >
        {/* Locality Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Bengaluru Locality
          </label>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} ({loc.wardNumber})
              </option>
            ))}
          </select>
        </div>

        {/* Department Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Department
          </label>
          <select
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value as SectorCategory)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            <option value="water">Water Intelligence</option>
            <option value="electricity">Electricity Intelligence</option>
            <option value="waste">Waste Management</option>
            <option value="traffic">Traffic &amp; Transportation</option>
          </select>
        </div>

        {/* Incident Type Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Incident Type
          </label>
          <select
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            {INCIDENT_TYPE_OPTIONS[category].map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Severity Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Severity
          </label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Duration Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Window
          </label>
          <select
            value={durationHours}
            onChange={(e) => setDurationHours(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            <option value={2}>2 Hours</option>
            <option value={6}>6 Hours</option>
            <option value={12}>12 Hours</option>
            <option value={24}>24 Hours</option>
          </select>
        </div>

        {/* Trigger Button */}
        <div>
          <button
            type="button"
            onClick={handleActivate}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm transition-colors"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Simulate Incident</span>
          </button>
        </div>
      </div>

      {/* Active Simulated Event Chips */}
      {activeSimulated.length > 0 && (
        <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500">Active Simulated Events:</span>
          {activeSimulated.map((inc) => {
            const locName = locations.find((l) => l.id === inc.locationId)?.name || inc.locationId;
            const Icon =
              inc.category === 'water'
                ? Droplets
                : inc.category === 'electricity'
                ? Zap
                : inc.category === 'traffic'
                ? Navigation
                : Trash2;
            return (
              <div
                key={inc.id}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg border border-violet-200 bg-violet-50 text-violet-900 text-[11px] font-medium"
              >
                <Icon className="w-3 h-3 text-violet-700" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => openLocationDashboard(inc.locationId)}
                  className="hover:underline font-semibold cursor-pointer"
                >
                  {locName}: {inc.incidentType || inc.category.toUpperCase()} ({inc.severity}) · {inc.durationHours}h
                </button>
                <button
                  type="button"
                  onClick={() => removeIncident(inc.id)}
                  aria-label={`Remove simulated incident in ${locName}`}
                  className="p-0.5 rounded hover:bg-violet-200/70 text-violet-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
