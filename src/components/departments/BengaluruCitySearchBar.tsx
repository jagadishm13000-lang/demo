import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, Plus, Search, X } from 'lucide-react';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';

interface BengaluruCitySearchBarProps {
  compact?: boolean;
  onSelectResult?: (locationId: string) => void;
}

export function BengaluruCitySearchBar({
  compact = false,
  onSelectResult,
}: BengaluruCitySearchBarProps) {
  const {
    locationSnapshots,
    searchQuery,
    setSearchQuery,
    setSelectedLocationId,
    openLocationDashboard,
    setAddLocationModalOpen,
  } = useCitySimulation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [...locationSnapshots]
        .sort((a, b) => b.overallRiskScore - a.overallRiskScore)
        .slice(0, 10);
    }
    return locationSnapshots
      .filter(({ location }) => {
        return (
          location.name.toLowerCase().includes(q) ||
          location.wardName.toLowerCase().includes(q) ||
          location.wardNumber.toLowerCase().includes(q) ||
          location.bbmpZone.toLowerCase().includes(q) ||
          location.majorRoads.some((r) => r.toLowerCase().includes(q))
        );
      })
      .slice(0, 12);
  }, [locationSnapshots, searchQuery]);

  const handleSelect = (locationId: string) => {
    setSelectedLocationId(locationId);
    openLocationDashboard(locationId);
    onSelectResult?.(locationId);
    setDropdownOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search any area in Bengaluru... (locality, BBMP ward, or road name)"
            aria-label="Search any area in Bengaluru"
            className={`w-full pl-10 pr-9 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all ${
              compact ? 'py-2 text-xs' : 'py-2.5 text-sm shadow-xs'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setDropdownOpen(false);
            setAddLocationModalOpen(true);
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer shrink-0 transition-colors shadow-xs ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs'
          }`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Locality / Ward</span>
        </button>
      </div>

      {/* Live Autocomplete Results Dropdown */}
      {dropdownOpen && (
        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {searchQuery.trim()
                ? `Showing ${matches.length} matching Bengaluru areas across all wards & roads`
                : `Top Priority Areas across ${locationSnapshots.length} Tracked Bengaluru Localities`}
            </span>
            <span className="font-mono text-blue-700 font-semibold">Click to open Location Dashboard</span>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {matches.length === 0 ? (
              <div className="p-4 text-center space-y-2">
                <p className="text-xs text-slate-600">
                  No locality or road matched &ldquo;{searchQuery}&rdquo; in the current directory.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setAddLocationModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add &ldquo;{searchQuery}&rdquo; as a New Locality
                </button>
              </div>
            ) : (
              matches.map((snap) => {
                const { location } = snap;
                const badgeColor =
                  snap.overallStatus === 'Critical'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : snap.overallStatus === 'Elevated'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                return (
                  <button
                    key={location.id}
                    type="button"
                    onClick={() => handleSelect(location.id)}
                    className="w-full text-left px-4 py-2.5 hover:bg-blue-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-900">{location.name}</span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {location.wardNumber} · {location.bbmpZone} Zone
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 pl-5 truncate max-w-xl">
                        Roads: {location.majorRoads.slice(0, 3).join(', ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pl-5 sm:pl-0 shrink-0">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${badgeColor}`}>
                        Risk {snap.overallRiskScore} · {snap.overallStatus}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-600 inline-flex items-center gap-0.5">
                        Inspect <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
