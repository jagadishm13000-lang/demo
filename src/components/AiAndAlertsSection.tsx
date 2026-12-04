import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Loader2, Search, ShieldAlert, Sparkles } from 'lucide-react';
import { saveAiInsightInFirestore } from '../lib/cityFirestore.ts';
import { AiInsight, CityAlert, SectorKey } from '../types/city.ts';

interface AiAndAlertsSectionProps {
  insights: AiInsight[];
  alerts: CityAlert[];
  onInsightCreated: (insight: AiInsight) => void;
}

type PriorityFilter = 'all' | 'critical' | 'moderate' | 'low';

const ALERT_FILTERS: { key: SectorKey; label: string }[] = [
  { key: 'all', label: 'All Alerts' },
  { key: 'traffic', label: 'Traffic' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'water', label: 'Water' },
  { key: 'infrastructure', label: 'Infrastructure' },
];

const PRIORITY_FILTERS: { key: PriorityFilter; label: string }[] = [
  { key: 'all', label: 'All Severities' },
  { key: 'critical', label: 'Critical' },
  { key: 'moderate', label: 'Moderate' },
];

export function AiAndAlertsSection({
  insights,
  alerts,
  onInsightCreated,
}: AiAndAlertsSectionProps) {
  const [aiSector, setAiSector] = useState<SectorKey>('all');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [alertCategory, setAlertCategory] = useState<SectorKey>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const matchCategory = alertCategory === 'all' || a.category === alertCategory;
      const matchPriority = priorityFilter === 'all' || a.priority === priorityFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q);
      return matchCategory && matchPriority && matchQuery;
    });
  }, [alerts, alertCategory, priorityFilter, searchQuery]);

  const activeAlert = useMemo(() => {
    return (
      filteredAlerts.find((a) => a.id === selectedAlertId) ??
      filteredAlerts[0] ??
      null
    );
  }, [filteredAlerts, selectedAlertId]);

  const handleGenerateAiInsight = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sector: aiSector }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to synthesize urban insight');
      }
      if (data.insight) {
        const persisted = await saveAiInsightInFirestore(data.insight);
        onInsightCreated(persisted);
      }
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach Gemini synthesis service.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <>
      {/* Section 8: AI-Powered Predictions & Insights */}
      <section
        id="insights"
        className="relative py-20 md:py-28 bg-white border-t border-slate-200 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-sky-100/80 blur-[120px]"
        />

        <div className="relative max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-blue-600 tracking-wide">
                AI-Powered Predictions &amp; Insights · Demonstration Model
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
                From reacting to problems to anticipating them.
              </h2>
              <p className="text-sm md:text-base text-slate-600">
                Sample cross-infrastructure anomaly patterns paired with on-demand Gemini risk synthesis over current Bengaluru demonstration records.
              </p>
            </div>

            {/* Real Gemini Risk Synthesis Trigger */}
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Select focus sector for AI risk synthesis"
                value={aiSector}
                onChange={(e) => setAiSector(e.target.value as SectorKey)}
                className="px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-xs"
              >
                <option value="all">All Bengaluru Sectors</option>
                <option value="traffic">Traffic Corridors</option>
                <option value="electricity">Electricity Grid</option>
                <option value="water">Water Supply</option>
                <option value="infrastructure">Civic Infrastructure</option>
              </select>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={aiLoading}
                onClick={handleGenerateAiInsight}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{aiLoading ? 'Analyzing Telemetry...' : 'Generate AI Risk Insight'}</span>
              </motion.button>
            </div>
          </div>

          {aiError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {aiError}
            </div>
          )}

          {/* Predictive Capabilities Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs text-slate-700">
            {[
              'Traffic Congestion Pattern Analysis',
              'Infrastructure Anomaly Detection',
              'Water Supply Disruption Alerts',
              'Energy Demand Trend Analysis',
              'Predictive Maintenance Insights',
              'Urban Risk Identification',
            ].map((cap, idx) => (
              <motion.div
                key={cap}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                whileHover={{ y: -2 }}
                className="rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-white px-3.5 py-3 flex items-center gap-2 transition-colors shadow-xs"
              >
                <Brain className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
                <span className="leading-snug font-medium">{cap}</span>
              </motion.div>
            ))}
          </div>

          {/* Insight Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {insights.slice(0, 6).map((ins, idx) => {
              const barColor =
                ins.riskLevel === 'high'
                  ? 'from-rose-500 to-amber-500'
                  : ins.riskLevel === 'elevated'
                  ? 'from-amber-500 to-blue-500'
                  : 'from-blue-600 to-sky-500';
              return (
                <motion.article
                  key={ins.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  whileHover={{ y: -3 }}
                  className="rounded-xl border border-slate-200 hover:border-blue-300 bg-white p-6 space-y-4 flex flex-col justify-between shadow-sm transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-4 text-xs">
                      <span className="text-slate-500">{ins.detectedAt}</span>
                      <span
                        className={`font-semibold ${
                          ins.riskLevel === 'high'
                            ? 'text-rose-700'
                            : ins.riskLevel === 'elevated'
                            ? 'text-amber-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {ins.riskLevel === 'high'
                          ? 'High Risk'
                          : ins.riskLevel === 'elevated'
                          ? 'Elevated Risk'
                          : 'Moderate Risk'}{' '}
                        · <span className="font-mono tabular-nums">{ins.confidence}%</span>
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.min(100, Math.max(15, ins.confidence))}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.1 + idx * 0.05, ease: 'easeOut' }}
                        className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                      />
                    </div>

                    <h3 className="font-display text-xl font-semibold text-slate-900">
                      {ins.patternTitle}
                    </h3>

                    <p className="text-xs font-semibold text-blue-600">
                      Affected: {ins.affectedInfrastructure}
                    </p>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {ins.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-xs font-medium text-slate-500 mb-1">Suggested Action</p>
                    <p className="text-sm text-slate-900 leading-relaxed font-medium">
                      {ins.suggestedAction}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 9: Urban Alert Management Center */}
      <section
        id="alerts"
        className="relative py-20 md:py-28 bg-slate-50 border-t border-slate-200 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-[560px] h-[340px] rounded-full bg-blue-100/70 blur-[120px]"
        />

        <div className="relative max-w-[1440px] mx-auto px-5 md:px-10 space-y-10">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-blue-600 tracking-wide">
                Urban Alert Management Center
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                Centralized Incident Triage &amp; Response
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Bengaluru location or incident..."
                  aria-label="Search urban alerts"
                  className="pl-9 pr-4 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 w-64 focus:outline-none focus:ring-2 focus:ring-blue-600 shadow-xs"
                />
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-slate-200 shadow-xs">
                {PRIORITY_FILTERS.map((pf) => {
                  const active = priorityFilter === pf.key;
                  return (
                    <button
                      key={pf.key}
                      type="button"
                      onClick={() => setPriorityFilter(pf.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'text-slate-600 hover:text-slate-950 border border-transparent'
                      }`}
                    >
                      {pf.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-slate-200 shadow-xs">
                {ALERT_FILTERS.map((f) => {
                  const active = alertCategory === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setAlertCategory(f.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Filtered Incident List */}
            <div className="lg:col-span-7 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              {filteredAlerts.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No alerts match the current filter criteria.
                </div>
              ) : (
                filteredAlerts.map((alert) => {
                  const isSelected = activeAlert?.id === alert.id;
                  return (
                    <motion.button
                      key={alert.id}
                      type="button"
                      whileHover={{ x: 3 }}
                      onClick={() => setSelectedAlertId(alert.id)}
                      className={`w-full text-left p-5 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                        isSelected
                          ? 'bg-blue-50/80 border-l-4 border-blue-600'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="capitalize text-blue-600 font-semibold">
                            {alert.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{alert.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{alert.detectedAt}</span>
                        </div>
                        <p className="font-display text-base font-semibold text-slate-900">
                          {alert.title}
                        </p>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <p
                          className={`text-xs font-semibold ${
                            alert.priority === 'critical'
                              ? 'text-rose-700'
                              : alert.priority === 'moderate'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {alert.priority.toUpperCase()}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {alert.status}
                        </p>
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>

            {/* Right: Detailed Incident View */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <AnimatePresence mode="wait">
                {activeAlert ? (
                  <motion.div
                    key={activeAlert.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-blue-600 capitalize">
                          {activeAlert.category} Incident Detail
                        </p>
                        <h3 className="font-display text-xl font-semibold text-slate-900">
                          {activeAlert.title}
                        </h3>
                      </div>
                      <ShieldAlert
                        className={`w-5 h-5 shrink-0 ${
                          activeAlert.priority === 'critical'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-200 pb-4">
                      <div>
                        <p className="text-slate-500">Location</p>
                        <p className="text-slate-900 font-semibold mt-0.5">
                          {activeAlert.location}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Detection Time</p>
                        <p className="font-mono text-slate-900 font-semibold mt-0.5 tabular-nums">
                          {activeAlert.detectedAt}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Priority Level</p>
                        <p className="text-slate-900 font-semibold capitalize mt-0.5">
                          {activeAlert.priority}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Resolution Status</p>
                        <p className="text-slate-900 font-semibold capitalize mt-0.5">
                          {activeAlert.status}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500">Description</p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {activeAlert.description}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500">
                        Affected Urban Systems
                      </p>
                      <p className="text-sm text-blue-700 font-medium">
                        {activeAlert.affectedSystems}
                      </p>
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-blue-700">
                        Suggested Municipal Response
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {activeAlert.suggestedResponse}
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Select an alert to inspect operational details and recommended actions.
                  </p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
