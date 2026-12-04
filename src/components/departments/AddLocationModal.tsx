import { FormEvent, useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import {
  BbmpZone,
  BengaluruLocationRecord,
} from '../../data/bengaluruCityLocations.ts';
import { useCitySimulation } from '../../context/CitySimulationContext.tsx';

const BBMP_ZONES: BbmpZone[] = [
  'South',
  'East',
  'West',
  'Mahadevapura',
  'Bommanahalli',
  'Yelahanka',
  'Dasarahalli',
  'RR Nagar',
  'North / Airport',
];

export function AddLocationModal() {
  const {
    locations,
    addLocationModalOpen,
    setAddLocationModalOpen,
    addCustomLocation,
  } = useCitySimulation();

  const [name, setName] = useState('');
  const [wardNumber, setWardNumber] = useState('');
  const [wardName, setWardName] = useState('');
  const [bbmpZone, setBbmpZone] = useState<BbmpZone>('East');
  const [majorRoadsText, setMajorRoadsText] = useState('');
  const [neighborId, setNeighborId] = useState('indiranagar');
  const [lat, setLat] = useState('12.9716');
  const [lng, setLng] = useState('77.6412');
  const [error, setError] = useState<string | null>(null);

  if (!addLocationModalOpen) return null;

  const handleClose = () => {
    setError(null);
    setAddLocationModalOpen(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Please enter a Bengaluru locality or neighborhood name.');
      return;
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < 12.6 ||
      parsedLat > 13.4 ||
      parsedLng < 77.3 ||
      parsedLng > 77.95
    ) {
      setError('Coordinates should be within Bengaluru metropolitan bounds (Lat 12.6–13.4, Lng 77.3–77.95).');
      return;
    }

    const slug = `${cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const roads = majorRoadsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const anchorNeighbor = locations.find((l) => l.id === neighborId);
    const neighborList = anchorNeighbor ? [anchorNeighbor.id] : ['mg-road'];

    const newLocation: BengaluruLocationRecord = {
      id: slug,
      name: cleanName,
      wardNumber: wardNumber.trim() || `Ward ${199 + locations.length}`,
      wardName: wardName.trim() || cleanName,
      bbmpZone,
      lat: Number(parsedLat.toFixed(4)),
      lng: Number(parsedLng.toFixed(4)),
      majorRoads: roads.length > 0 ? roads : [`${cleanName} Main Road`, `${bbmpZone} Ring Connector`],
      neighbors: neighborList,
      infrastructure: {
        waterAsset: `${cleanName} Ward Stormwater Sump & Inlet`,
        electricitySubstation: `${cleanName} 66/11kV BESCOM Distribution Hub`,
        trafficCorridor: `${cleanName} Junction – ${roads[0] || 'Main Arterial'}`,
        wasteHub: `${cleanName} Dry-Waste & Compactor Hub`,
        essentialFacilities: [`${cleanName} Primary Health Center`, `${cleanName} Fire & Transit Point`],
      },
      baseline: {
        rainfallMm: 10,
        drainLoadPct: 54,
        gridLoadPct: 71,
        trafficIndexPct: 58,
        avgSpeedKmh: 24,
        wasteCollectionPct: 90,
        overflowBins: 1,
      },
      isCustom: true,
    };

    addCustomLocation(newLocation);
    setName('');
    setWardNumber('');
    setWardName('');
    setMajorRoadsText('');
    setError(null);
    setAddLocationModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Bengaluru Locality or BBMP Ward"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Add New Bengaluru Locality / BBMP Ward
              </h2>
              <p className="text-xs text-slate-500">
                Dynamically register any area into the shared city-wide infrastructure graph
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Locality / Area Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Domlur, Sanjay Nagar, Sadashivanagar"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                BBMP Zone
              </label>
              <select
                value={bbmpZone}
                onChange={(e) => setBbmpZone(e.target.value as BbmpZone)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              >
                {BBMP_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z} Zone
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ward Number (Optional)
              </label>
              <input
                type="text"
                value={wardNumber}
                onChange={(e) => setWardNumber(e.target.value)}
                placeholder="e.g. Ward 112"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ward Official Name (Optional)
              </label>
              <input
                type="text"
                value={wardName}
                onChange={(e) => setWardName(e.target.value)}
                placeholder="e.g. Domlur Sub-Division"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Major Roads / Corridors (Comma-separated)
            </label>
            <input
              type="text"
              value={majorRoadsText}
              onChange={(e) => setMajorRoadsText(e.target.value)}
              placeholder="e.g. Inner Ring Road, Old Airport Road, 100ft Link"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Connected Hub (Spillover Link)
              </label>
              <select
                value={neighborId}
                onChange={(e) => {
                  const id = e.target.value;
                  setNeighborId(id);
                  const found = locations.find((l) => l.id === id);
                  if (found) {
                    setLat((found.lat + 0.012).toFixed(4));
                    setLng((found.lng + 0.012).toFixed(4));
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Latitude (N)
              </label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Longitude (E)
              </label>
              <input
                type="number"
                step="0.0001"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Locality &amp; Open Dashboard</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
