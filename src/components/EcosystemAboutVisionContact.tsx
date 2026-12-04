import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, CheckCircle2, Globe2, Lock, Mail, MapPin, Send } from 'lucide-react';
import { submitContactInquiryToFirestore } from '../lib/cityFirestore.ts';
import { ApiIntegration, InfrastructureNode, PageId } from '../types/city.ts';

type EcosystemSectionKey = 'ecosystem' | 'about' | 'vision' | 'contact' | 'footer';

interface EcosystemAboutVisionContactProps {
  nodes: InfrastructureNode[];
  integrations: ApiIntegration[];
  onNavigatePage: (page: PageId) => void;
  sections?: EcosystemSectionKey[];
}

const FUTURE_IMG = '/src/assets/images/future_bengaluru_vision_1794892298324.jpg';

const DATASET_CATALOG = [
  {
    name: 'Traffic Datasets',
    metrics: 'Arterial speed, junction queue depth, BMTC corridor headways',
    cadence: '30s streaming ready',
  },
  {
    name: 'Energy Datasets',
    metrics: '66kV/220kV substation load, feeder harmonics, commercial peak curves',
    cadence: '60s telemetry adapter',
  },
  {
    name: 'Water Datasets',
    metrics: 'Cauvery trunk pressure (bar), MLD delivery, acoustic leak variance',
    cadence: '120s sensor sync',
  },
  {
    name: 'Public Utility Datasets',
    metrics: 'Stormwater culverts, smart street lighting, underground utility ducts',
    cadence: '5m GIS registry',
  },
  {
    name: 'Historical Trends',
    metrics: 'Seasonal monsoon drainage curves, multi-quarter peak load baselines',
    cadence: 'Daily analytical rollup',
  },
];

export function EcosystemAboutVisionContact({
  nodes,
  integrations,
  onNavigatePage,
  sections = ['ecosystem', 'about', 'vision', 'contact', 'footer'],
}: EcosystemAboutVisionContactProps) {
  const show = (key: EcosystemSectionKey) => sections.includes(key);
  const [visionImgError, setVisionImgError] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [inquiryType, setInquiryType] = useState('Municipal Collaboration');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sectorDistribution = [
    {
      sector: 'Traffic',
      avgLoad: Math.round(
        nodes
          .filter((n) => n.sector === 'traffic')
          .reduce((a, b) => a + b.loadPercent, 0) /
          Math.max(1, nodes.filter((n) => n.sector === 'traffic').length)
      ),
    },
    {
      sector: 'Electricity',
      avgLoad: Math.round(
        nodes
          .filter((n) => n.sector === 'electricity')
          .reduce((a, b) => a + b.loadPercent, 0) /
          Math.max(1, nodes.filter((n) => n.sector === 'electricity').length)
      ),
    },
    {
      sector: 'Water',
      avgLoad: Math.round(
        nodes
          .filter((n) => n.sector === 'water')
          .reduce((a, b) => a + b.loadPercent, 0) /
          Math.max(1, nodes.filter((n) => n.sector === 'water').length)
      ),
    },
    {
      sector: 'Civic Assets',
      avgLoad: Math.round(
        nodes
          .filter((n) => n.sector === 'infrastructure')
          .reduce((a, b) => a + b.loadPercent, 0) /
          Math.max(1, nodes.filter((n) => n.sector === 'infrastructure').length)
      ),
    },
  ];

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setSubmitError('Please fill in your name, email address, and message.');
      return;
    }

    setSubmitting(true);
    try {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        throw new Error('Please provide a valid email address.');
      }
      await submitContactInquiryToFirestore({
        name: name.trim(),
        email: email.trim(),
        organization: organization.trim() || 'Independent / Municipal',
        inquiryType,
        message: message.trim(),
      });
      setSubmitSuccess(
        'Your inquiry has been recorded in UrbanSync AI. Our Bengaluru coordination team will follow up shortly.'
      );
      setName('');
      setEmail('');
      setOrganization('');
      setMessage('');
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to send inquiry right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Section 10: Data & Insights Ecosystem */}
      {show('ecosystem') && (
      <section className="py-20 md:py-28 bg-white border-t border-slate-200">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              Data &amp; Insights Ecosystem
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Open, Editable Datasets Built for Real API Integration
            </h2>
            <p className="text-sm md:text-base text-slate-600">
              All demonstration records sit inside a structured Firestore data layer ready for external civic APIs, municipal feeds, and CSV/JSON ingestion.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-3">
              {DATASET_CATALOG.map((ds) => (
                <div
                  key={ds.name}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-white transition-colors p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {ds.name}
                    </h3>
                    <p className="text-xs text-slate-600">{ds.metrics}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
                    {ds.cadence}
                  </span>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-6 shadow-sm">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Cross-Sector Load Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Average utilization across seeded Bengaluru nodes (% · Demo)
                </p>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectorDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                    <XAxis dataKey="sector" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#0f172a',
                      }}
                    />
                    <Bar
                      dataKey="avgLoad"
                      name="Average Load %"
                      fill="#2563eb"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Configured API Integration Adapters ({integrations.length})
                </p>
                {integrations.map((intg) => (
                  <div
                    key={intg.id}
                    className="flex items-center justify-between gap-3 text-xs py-1"
                  >
                    <span className="text-slate-800 font-medium truncate">{intg.name}</span>
                    <span className="font-mono text-blue-600 font-semibold capitalize shrink-0">
                      {intg.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Section 11: About UrbanSync */}
      {show('about') && (
      <section
        id="about"
        className="py-20 md:py-28 bg-slate-50 border-t border-slate-200"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              About UrbanSync AI
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              Understanding cities. Connecting the future.
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              UrbanSync AI is an integrated urban infrastructure intelligence initiative designed first for Bengaluru—India&apos;s fastest-growing technology metropolis.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                title: 'What is UrbanSync?',
                body: 'A centralized smart-city software layer that ingests traffic, electricity, water, and public infrastructure signals into a unified operational view.',
              },
              {
                title: 'The Problem We Solve',
                body: 'Eliminating departmental blind spots where isolated agencies discover cascading road, power, and water failures only after city-wide disruption.',
              },
              {
                title: 'Our Vision',
                body: 'Cities that anticipate infrastructure stress hours before failure, safeguarding commuter mobility, grid reliability, and essential water delivery.',
              },
              {
                title: 'Our Mission',
                body: 'Equip urban planners, engineers, and civic authorities with transparent data models, visual command tools, and AI-assisted decision support.',
              },
              {
                title: 'Why Interconnected Infrastructure Matters',
                body: 'A single substation fault disrupts traffic signals and water boosters simultaneously. Unified visibility protects the physical links between systems.',
              },
              {
                title: 'Our Approach',
                body: 'Modular API adapters, human-in-the-loop AI predictions, and editable Firestore registries that distinguish demonstration baselines from live feeds.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 hover:border-blue-300 transition-colors bg-white p-6 space-y-2 shadow-xs"
              >
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Section 12: Future Vision */}
      {show('vision') && (
      <section className="relative py-24 md:py-36 overflow-hidden border-t border-slate-200 bg-white">
        <div className="absolute inset-0">
          {!visionImgError ? (
            <img
              src={FUTURE_IMG}
              alt="Future sustainable Bengaluru smart-city corridor visualization"
              referrerPolicy="no-referrer"
              onError={() => setVisionImgError(true)}
              className="w-full h-full object-cover opacity-25 brightness-110"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-50 via-white to-blue-50" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-50/95 via-white/85 to-slate-50/95" />
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold text-blue-600 tracking-wide">
              Future Vision · Roadmap Beyond Pilot
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              Building the next generation of smart cities.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: 'AI-Powered Traffic Management',
                desc: 'Dynamic green-wave optimization across arterial corridors and transit signal priority.',
              },
              {
                title: 'Predictive Infrastructure Maintenance',
                desc: 'Acoustic, thermal, and vibration diagnostics scheduling civic repairs before asset breakdown.',
              },
              {
                title: 'Integrated Water Management',
                desc: 'Automated pressure balancing across Cauvery distribution zones to curtail non-revenue water loss.',
              },
              {
                title: 'Smart Energy Monitoring',
                desc: 'Load-aware substation coordination integrating rooftop solar, EV chargers, and microgrids.',
              },
              {
                title: 'Real-Time Civic Intelligence',
                desc: 'Unified situational awareness bridging field engineers, municipal planners, and citizen advisories.',
              },
              {
                title: 'Multi-City Urban Intelligence',
                desc: 'Replicating Bengaluru’s interconnected infrastructure blueprint across emerging Indian metro regions.',
              },
            ].map((track, idx) => (
              <div
                key={track.title}
                className="rounded-xl border border-slate-200 hover:border-blue-400 bg-white/95 backdrop-blur-md p-6 space-y-2 transition-all duration-200 hover:-translate-y-1 shadow-sm hover:shadow-md"
              >
                <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {track.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{track.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Section 13: Contact and Collaboration */}
      {show('contact') && (
      <section
        id="contact"
        className="py-20 md:py-28 bg-slate-50 border-t border-slate-200"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-blue-600 tracking-wide">
                Contact &amp; Collaboration
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                Partner with UrbanSync AI
              </h2>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                Connect with our urban intelligence engineering team for municipal pilots, utility API integrations, and research collaborations in Bengaluru.
              </p>
            </div>

            <div className="space-y-4 pt-2 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-blue-600 mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Bengaluru Intelligence Lab</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Indiranagar 100ft Road, Bengaluru 560038, Karnataka, India
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-blue-600 mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Partnerships &amp; Civic Desk</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    connect@urbansync.ai · partnerships@urbansync.ai
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Globe2 className="w-4 h-4 text-blue-600 mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Open Telemetry Architecture</p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    REST, GeoJSON, and MQTT ingestion adapters ready for civic integration
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleContactSubmit}
              className="rounded-xl border border-slate-200 bg-white p-6 md:p-8 space-y-5 shadow-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Rao"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="text-xs font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@agency.gov.in"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label htmlFor="contact-org" className="text-xs font-medium text-slate-700">
                    Organization / Agency
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Bengaluru Mobility Research Group"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-type" className="text-xs font-medium text-slate-700">
                    Inquiry Type
                  </label>
                  <select
                    id="contact-type"
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  >
                    <option value="Municipal Collaboration">Municipal Collaboration</option>
                    <option value="Strategic Partnership">Strategic Partnership</option>
                    <option value="Data & API Integration">Data &amp; API Integration</option>
                    <option value="Academic / Urban Research">Academic / Urban Research</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="text-xs font-medium text-slate-700">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details on your infrastructure domain, dataset format, or collaboration goals..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              {submitError && (
                <p className="text-xs text-rose-600">{submitError}</p>
              )}

              {submitSuccess && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : 'Submit Collaboration Inquiry'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>
      )}

      {/* Section 14: Quiet Architectural Footer */}
      {show('footer') && (
      <footer className="bg-slate-100 border-t border-slate-200 py-14">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <p className="font-display text-xl font-bold text-slate-900">UrbanSync AI</p>
              <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
                Connecting Systems. Predicting Problems. Building Smarter Cities. Integrated urban infrastructure intelligence engineered initially for Bengaluru.
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-xs">
              <p className="font-semibold text-slate-900">Navigation</p>
              <ul className="space-y-2 text-slate-600">
                {(
                  [
                    { label: 'Home', page: 'home' },
                    { label: 'About UrbanSync', page: 'about' },
                    { label: 'Solutions', page: 'solutions' },
                    { label: 'Contact', page: 'contact' },
                  ] as const
                ).map((l) => (
                  <li key={l.page}>
                    <button
                      type="button"
                      onClick={() => onNavigatePage(l.page)}
                      className="hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      {l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-xs">
              <p className="font-semibold text-slate-900">Platform</p>
              <ul className="space-y-2 text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('dashboard')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    Live Dashboard
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('intelligence')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    City Intelligence
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('insights')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    AI Predictions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigatePage('admin')}
                    className="inline-flex items-center gap-1 text-blue-600 font-medium hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Admin Console</span>
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">Data Transparency</p>
              <p className="leading-relaxed">
                All infrastructure telemetry, alerts, and map coordinates shown on this site are demonstration datasets for Bengaluru pilot modeling and are not live municipal feeds.
              </p>
              <div className="flex items-center gap-4 pt-1 text-slate-700">
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePage('contact');
                  }}
                  className="inline-flex items-center gap-1 hover:text-blue-600"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                </a>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePage('contact');
                  }}
                  className="inline-flex items-center gap-1 hover:text-blue-600"
                >
                  <span>X / Twitter</span>
                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>© 2026 UrbanSync AI. All rights reserved.</span>
            <span>Privacy Policy · Demonstration Telemetry Notice · Bengaluru</span>
          </div>
        </div>
      </footer>
      )}
    </>
  );
}
