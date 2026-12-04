import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Database,
  FileUp,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  bulkImportDatasetInFirestore,
  deleteCityAlertInFirestore,
  deleteInfrastructureNodeInFirestore,
  loadAdminConsoleData,
  saveApiIntegrationInFirestore,
  saveCityAlertInFirestore,
  saveHeroContentInFirestore,
  saveInfrastructureNodeInFirestore,
  toggleUserRoleInFirestore,
  updateTelemetryPointInFirestore,
} from '../lib/cityFirestore.ts';
import {
  AdminUserRecord,
  ApiIntegration,
  CityAlert,
  ContactSubmissionRecord,
  HeroContent,
  InfrastructureNode,
  TelemetryPoint,
} from '../types/city.ts';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onDataChanged: () => void;
}

type AdminTab =
  | 'analytics'
  | 'nodes'
  | 'alerts'
  | 'telemetry'
  | 'content'
  | 'upload'
  | 'integrations';

export function AdminDashboard({ onBackToSite, onDataChanged }: AdminDashboardProps) {
  const { user, isAdmin, loading, authError, signInWithGoogle, logout } = useAuth();

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [fetching, setFetching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [nodes, setNodes] = useState<InfrastructureNode[]>([]);
  const [alerts, setAlerts] = useState<CityAlert[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);
  const [integrations, setIntegrations] = useState<ApiIntegration[]>([]);
  const [platformUsers, setPlatformUsers] = useState<AdminUserRecord[]>([]);
  const [submissions, setSubmissions] = useState<ContactSubmissionRecord[]>([]);
  const [heroForm, setHeroForm] = useState<HeroContent>({
    sectionKey: 'hero',
    headline: '',
    subheadline: '',
    ctaPrimary: '',
    ctaSecondary: '',
  });

  // New Node Form
  const [newNode, setNewNode] = useState({
    code: '',
    name: '',
    sector: 'traffic',
    zone: 'Bengaluru Central',
    lat: '12.9716',
    lng: '77.5946',
    status: 'nominal',
    loadPercent: '65',
    metricLabel: 'Corridor Flow',
    metricValue: '28 km/h',
    description: '',
  });

  // New Alert Form
  const [newAlert, setNewAlert] = useState({
    title: '',
    category: 'traffic',
    priority: 'moderate',
    status: 'active',
    location: 'Outer Ring Road, Bengaluru',
    description: '',
    suggestedResponse: '',
    affectedSystems: 'Traffic Signals · Transit',
  });

  // Upload state
  const [uploadTarget, setUploadTarget] = useState<'nodes' | 'alerts'>('nodes');
  const [uploadText, setUploadText] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setFetching(true);
    setErrorMessage(null);
    try {
      const data = await loadAdminConsoleData();
      setNodes(data.nodes || []);
      setAlerts(data.alerts || []);
      setTelemetry(data.telemetry || []);
      setIntegrations(data.integrations || []);
      setPlatformUsers(data.users || []);
      setSubmissions(data.submissions || []);
      if (data.heroContent) setHeroForm(data.heroContent);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load admin data');
    } finally {
      setFetching(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (user && isAdmin) {
      loadAdminData();
    }
  }, [user, isAdmin, loadAdminData]);

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await saveInfrastructureNodeInFirestore({
        ...newNode,
        lat: Number(newNode.lat),
        lng: Number(newNode.lng),
        loadPercent: Number(newNode.loadPercent),
      });
      setStatusMessage(`Infrastructure node ${newNode.code} saved to Firestore.`);
      setNewNode({
        code: '',
        name: '',
        sector: 'traffic',
        zone: 'Bengaluru Central',
        lat: '12.9716',
        lng: '77.5946',
        status: 'nominal',
        loadPercent: '65',
        metricLabel: 'Corridor Flow',
        metricValue: '28 km/h',
        description: '',
      });
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save node');
    }
  };

  const handleDeleteNode = async (node: InfrastructureNode) => {
    setStatusMessage(null);
    try {
      await deleteInfrastructureNodeInFirestore(node);
      setStatusMessage('Infrastructure node removed.');
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete node');
    }
  };

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await saveCityAlertInFirestore({
        ...newAlert,
        detectedAt: `${new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })} IST (Admin Entry)`,
      });
      setStatusMessage('Urban alert created.');
      setNewAlert({
        title: '',
        category: 'traffic',
        priority: 'moderate',
        status: 'active',
        location: 'Outer Ring Road, Bengaluru',
        description: '',
        suggestedResponse: '',
        affectedSystems: 'Traffic Signals · Transit',
      });
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create alert');
    }
  };

  const handleToggleAlertStatus = async (alert: CityAlert) => {
    const nextStatus = alert.status === 'resolved' ? 'active' : 'resolved';
    try {
      await saveCityAlertInFirestore({ ...alert, status: nextStatus });
      setStatusMessage(`Alert marked as ${nextStatus}.`);
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update alert');
    }
  };

  const handleDeleteAlert = async (alert: CityAlert) => {
    try {
      await deleteCityAlertInFirestore(alert);
      setStatusMessage('Alert deleted.');
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete alert');
    }
  };

  const handleUpdateTelemetry = async (point: TelemetryPoint) => {
    try {
      await updateTelemetryPointInFirestore(point);
      setStatusMessage(`Updated ${point.sector} telemetry at ${point.timeLabel}.`);
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update telemetry');
    }
  };

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveHeroContentInFirestore(heroForm);
      setStatusMessage('Homepage hero content saved.');
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save hero content');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleUploadDataset = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const parsed = JSON.parse(uploadText);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      const importedCount = await bulkImportDatasetInFirestore(uploadTarget, records);
      setStatusMessage(`Imported ${importedCount} ${uploadTarget} records into Firestore.`);
      setUploadText('');
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Invalid JSON format or upload error.'
      );
    }
  };

  const handleToggleUserRole = async (u: AdminUserRecord) => {
    const nextRole = u.role === 'admin' ? 'operator' : 'admin';
    try {
      await toggleUserRoleInFirestore(u, nextRole);
      setStatusMessage(`Updated ${u.email} role to ${nextRole}.`);
      await loadAdminData();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  const handleToggleIntegrationStatus = async (intg: ApiIntegration) => {
    const order: ApiIntegration['status'][] = ['sandbox', 'ready', 'connected'];
    const next = order[(order.indexOf(intg.status) + 1) % order.length];
    try {
      await saveApiIntegrationInFirestore({ ...intg, status: next });
      setStatusMessage(`Integration ${intg.name} set to ${next}.`);
      await loadAdminData();
      onDataChanged();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update integration');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 flex items-center justify-center text-sm text-slate-600">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-20 px-5 flex items-center justify-center">
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 space-y-6 shadow-md">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-blue-600">
              UrbanSync AI · Secure Operations Access
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Admin Command Console
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in with Google to manage Bengaluru infrastructure nodes, alerts, telemetry curves, homepage copy, and external API adapters.
            </p>
          </div>

          {authError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 text-xs font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Public Site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user && !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 pt-28 pb-20 px-5 flex items-center justify-center">
        <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 space-y-5 shadow-md">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-amber-600">
              UrbanSync AI · Restricted Operations Console
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Administrator Access Required
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Signed in as <span className="font-semibold text-slate-800">{user.email}</span>. Administrator authorization is required to modify Bengaluru infrastructure datasets.
            </p>
          </div>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => logout()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Return to Public Site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-20">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-8">
        {/* Top Admin Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to UrbanSync AI Website</span>
            </button>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-900">
              UrbanSync AI Admin Console
            </h1>
            <p className="text-xs text-slate-500">
              Authenticated as {user.email} · Firestore Dataset Management
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadAdminData}
              disabled={fetching}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-800 cursor-pointer shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetching ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-white border border-slate-200 w-fit shadow-xs">
          {[
            { id: 'analytics', label: 'Analytics & Inquiries' },
            { id: 'nodes', label: 'Infrastructure Nodes' },
            { id: 'alerts', label: 'Urban Alerts' },
            { id: 'telemetry', label: 'Telemetry Data' },
            { id: 'content', label: 'Homepage Content' },
            { id: 'upload', label: 'Dataset Upload' },
            { id: 'integrations', label: 'APIs & Users' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {statusMessage && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {errorMessage}
          </div>
        )}

        {/* TAB 1: ANALYTICS & CONTACT SUBMISSIONS */}
        {tab === 'analytics' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Infrastructure Nodes', value: nodes.length },
                { label: 'Active Urban Alerts', value: alerts.filter((a) => a.status !== 'resolved').length },
                { label: 'Telemetry Data Points', value: telemetry.length },
                { label: 'Partner Inquiries', value: submissions.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-1 shadow-xs"
                >
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Contact &amp; Collaboration Submissions
              </h2>
              {submissions.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No partnership inquiries submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {submissions.map((s) => (
                    <div key={s.id} className="py-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          {s.name} · {s.organization}
                        </span>
                        <span className="text-blue-600 font-medium">{s.inquiryType}</span>
                      </div>
                      <p className="text-xs text-slate-500">{s.email}</p>
                      <p className="text-sm text-slate-700 pt-1">{s.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INFRASTRUCTURE NODES */}
        {tab === 'nodes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddNode}
              className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Add / Update Node
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Code (BLR-TRF-09)"
                  value={newNode.code}
                  onChange={(e) => setNewNode({ ...newNode, code: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <select
                  value={newNode.sector}
                  onChange={(e) => setNewNode({ ...newNode, sector: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="traffic">Traffic</option>
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                  <option value="infrastructure">Infrastructure</option>
                </select>
              </div>
              <input
                required
                placeholder="Node Name (e.g., Tin Factory Junction)"
                value={newNode.name}
                onChange={(e) => setNewNode({ ...newNode, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                required
                placeholder="Zone (e.g., East Bengaluru)"
                value={newNode.zone}
                onChange={(e) => setNewNode({ ...newNode, zone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  step="0.0001"
                  placeholder="Latitude"
                  value={newNode.lat}
                  onChange={(e) => setNewNode({ ...newNode, lat: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  required
                  type="number"
                  step="0.0001"
                  placeholder="Longitude"
                  value={newNode.lng}
                  onChange={(e) => setNewNode({ ...newNode, lng: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newNode.status}
                  onChange={(e) => setNewNode({ ...newNode, status: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="nominal">Nominal</option>
                  <option value="moderate">Moderate</option>
                  <option value="critical">Critical</option>
                </select>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Load %"
                  value={newNode.loadPercent}
                  onChange={(e) => setNewNode({ ...newNode, loadPercent: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Metric Label"
                  value={newNode.metricLabel}
                  onChange={(e) => setNewNode({ ...newNode, metricLabel: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <input
                  required
                  placeholder="Metric Value"
                  value={newNode.metricValue}
                  onChange={(e) => setNewNode({ ...newNode, metricValue: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Operational description..."
                value={newNode.description}
                onChange={(e) => setNewNode({ ...newNode, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Save Infrastructure Node</span>
              </button>
            </form>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium">Node</th>
                      <th className="px-4 py-3 font-medium">Sector</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Load</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {nodes.map((n) => (
                      <tr key={n.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-slate-600 tabular-nums">
                          {n.code}
                        </td>
                        <td className="px-4 py-3 text-slate-900 font-medium">{n.name}</td>
                        <td className="px-4 py-3 capitalize text-blue-600 font-medium">{n.sector}</td>
                        <td className="px-4 py-3 capitalize text-slate-700">{n.status}</td>
                        <td className="px-4 py-3 font-mono text-right tabular-nums text-slate-800">
                          {n.loadPercent}%
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteNode(n)}
                            aria-label={`Delete ${n.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: URBAN ALERTS */}
        {tab === 'alerts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddAlert}
              className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs"
            >
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Create Urban Alert
              </h2>
              <input
                required
                placeholder="Alert Title"
                value={newAlert.title}
                onChange={(e) => setNewAlert({ ...newAlert, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newAlert.category}
                  onChange={(e) => setNewAlert({ ...newAlert, category: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="traffic">Traffic</option>
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                  <option value="infrastructure">Infrastructure</option>
                </select>
                <select
                  value={newAlert.priority}
                  onChange={(e) => setNewAlert({ ...newAlert, priority: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="critical">Critical</option>
                  <option value="moderate">Moderate</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <input
                required
                placeholder="Incident Location"
                value={newAlert.location}
                onChange={(e) => setNewAlert({ ...newAlert, location: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                required
                placeholder="Affected Systems"
                value={newAlert.affectedSystems}
                onChange={(e) => setNewAlert({ ...newAlert, affectedSystems: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <textarea
                required
                rows={3}
                placeholder="Incident description..."
                value={newAlert.description}
                onChange={(e) => setNewAlert({ ...newAlert, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <textarea
                required
                rows={2}
                placeholder="Suggested municipal response..."
                value={newAlert.suggestedResponse}
                onChange={(e) => setNewAlert({ ...newAlert, suggestedResponse: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Publish Alert</span>
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-blue-600 font-medium capitalize">
                      {a.category} · {a.priority} · {a.status}
                    </p>
                    <p className="font-display text-base font-semibold text-slate-900">
                      {a.title}
                    </p>
                    <p className="text-xs text-slate-500">{a.location}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleAlertStatus(a)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      {a.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlert(a)}
                      aria-label={`Delete alert ${a.title}`}
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: TELEMETRY SERIES */}
        {tab === 'telemetry' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Edit Traffic, Electricity, Water &amp; Infrastructure Telemetry Series
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Sector</th>
                    <th className="px-4 py-3 font-medium">Time / Day</th>
                    <th className="px-4 py-3 font-medium">Primary Value</th>
                    <th className="px-4 py-3 font-medium">Baseline Value</th>
                    <th className="px-4 py-3 font-medium">Unit</th>
                    <th className="px-4 py-3 font-medium text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {telemetry.map((pt) => (
                    <tr key={pt.id}>
                      <td className="px-4 py-2.5 capitalize text-blue-600 font-medium">{pt.sector}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-900">{pt.timeLabel}</td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          value={pt.primaryValue}
                          onChange={(e) =>
                            setTelemetry((prev) =>
                              prev.map((item) =>
                                item.id === pt.id
                                  ? { ...item, primaryValue: Number(e.target.value) }
                                  : item
                              )
                            )
                          }
                          className="w-24 px-2.5 py-1 rounded bg-slate-50 border border-slate-300 font-mono text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          value={pt.baselineValue}
                          onChange={(e) =>
                            setTelemetry((prev) =>
                              prev.map((item) =>
                                item.id === pt.id
                                  ? { ...item, baselineValue: Number(e.target.value) }
                                  : item
                              )
                            )
                          }
                          className="w-24 px-2.5 py-1 rounded bg-slate-50 border border-slate-300 font-mono text-slate-700 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-slate-500">{pt.unit}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleUpdateTelemetry(pt)}
                          className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: HOMEPAGE CONTENT */}
        {tab === 'content' && (
          <form
            onSubmit={handleSaveHero}
            className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Edit Homepage Hero Content
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Main Headline</label>
              <input
                required
                value={heroForm.headline}
                onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Supporting Subheadline</label>
              <textarea
                rows={3}
                required
                value={heroForm.subheadline}
                onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Primary CTA</label>
                <input
                  required
                  value={heroForm.ctaPrimary}
                  onChange={(e) => setHeroForm({ ...heroForm, ctaPrimary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Secondary CTA</label>
                <input
                  required
                  value={heroForm.ctaSecondary}
                  onChange={(e) => setHeroForm({ ...heroForm, ctaSecondary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
            >
              Save Homepage Content
            </button>
          </form>
        )}

        {/* TAB 6: DATASET UPLOAD */}
        {tab === 'upload' && (
          <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-xs">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Upload Structured JSON Dataset
              </h2>
              <p className="text-xs text-slate-500">
                Upload a `.json` file or paste an array of Bengaluru nodes or alerts to ingest into Firestore.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <select
                value={uploadTarget}
                onChange={(e) => setUploadTarget(e.target.value as 'nodes' | 'alerts')}
                className="px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="nodes">Infrastructure Nodes Dataset</option>
                <option value="alerts">Urban Alerts Dataset</option>
              </select>

              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 cursor-pointer">
                <FileUp className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>Select JSON File</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setUploadText(
                    JSON.stringify(
                      uploadTarget === 'nodes'
                        ? [
                            {
                              code: 'BLR-TRF-10',
                              name: 'Tin Factory Multi-Modal Hub',
                              sector: 'traffic',
                              zone: 'KR Puram · Old Madras Road',
                              lat: 12.9964,
                              lng: 77.6606,
                              status: 'moderate',
                              loadPercent: 79,
                              metricLabel: 'Junction Flow',
                              metricValue: '19 km/h avg',
                              description: 'Uploaded demonstration corridor node.',
                            },
                          ]
                        : [
                            {
                              title: 'Sample Outer Ring Road Drainage Sensor Alert',
                              category: 'infrastructure',
                              priority: 'moderate',
                              status: 'active',
                              location: 'Ecospace Flyover, ORR',
                              description: 'Uploaded drainage test alert.',
                              suggestedResponse: 'Inspect grate inlet before peak commute.',
                              affectedSystems: 'Stormwater · Traffic',
                            },
                          ],
                      null,
                      2
                    )
                  )
                }
                className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Insert Sample JSON Template
              </button>
            </div>

            <textarea
              rows={9}
              value={uploadText}
              onChange={(e) => setUploadText(e.target.value)}
              placeholder='[{"code":"BLR-TRF-10","name":"..."}]'
              className="w-full p-4 rounded-lg bg-slate-50 border border-slate-300 font-mono text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <button
              type="button"
              onClick={handleUploadDataset}
              disabled={!uploadText.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shadow-xs"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>Import Dataset into Firestore</span>
            </button>
          </div>
        )}

        {/* TAB 7: API INTEGRATIONS & PLATFORM USERS */}
        {tab === 'integrations' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                External Data API Integrations
              </h2>
              <div className="divide-y divide-slate-200">
                {integrations.map((intg) => (
                  <div
                    key={intg.id}
                    className="py-3.5 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{intg.name}</p>
                      <p className="font-mono text-[11px] text-slate-500 truncate">
                        {intg.protocol} · {intg.endpointUrl}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleIntegrationStatus(intg)}
                      className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-mono font-medium text-blue-700 capitalize shrink-0 cursor-pointer"
                    >
                      {intg.status}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Platform Users &amp; Roles
              </h2>
              <div className="divide-y divide-slate-200">
                {platformUsers.map((u) => (
                  <div
                    key={u.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {u.displayName}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUserRole(u)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 capitalize shrink-0 cursor-pointer"
                    >
                      Role: {u.role}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
