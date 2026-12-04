import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { AuthProvider } from './context/AuthContext.tsx';
import { CitySimulationProvider } from './context/CitySimulationContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { ProblemSection } from './components/ProblemSection.tsx';
import { DepartmentPortalSection } from './components/departments/DepartmentPortalSection.tsx';
import { AddLocationModal } from './components/departments/AddLocationModal.tsx';
import { LocationWiseDashboardModal } from './components/departments/LocationWiseDashboardModal.tsx';
import { WaterManagementPage } from './components/departments/WaterManagementPage.tsx';
import { ElectricityManagementPage } from './components/departments/ElectricityManagementPage.tsx';
import { TrafficManagementPage } from './components/departments/TrafficManagementPage.tsx';
import { WasteManagementPage } from './components/departments/WasteManagementPage.tsx';
import { SolutionsSection } from './components/SolutionsSection.tsx';
import { CityDashboardSection } from './components/CityDashboardSection.tsx';
import { WorkflowAndNetworkSection } from './components/WorkflowAndNetworkSection.tsx';
import { EcosystemAboutVisionContact } from './components/EcosystemAboutVisionContact.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { GBASevaSindhuBridge } from './components/bridge/GBA-SevaSindhu-Bridge.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { loadPublicCityOverview } from './lib/cityFirestore.ts';
import { CityOverviewPayload, PageId, SectorKey } from './types/city.ts';

const INITIAL_HERO = {
  sectionKey: 'hero',
  headline: 'The city is connected. Its systems should be too.',
  subheadline:
    "UrbanSync AI brings Bengaluru's urban infrastructure into one intelligent ecosystem, helping cities understand, monitor and respond to problems before they escalate.",
  ctaPrimary: 'Explore UrbanSync',
  ctaSecondary: 'Enter City Dashboard',
};

const VALID_PAGES: PageId[] = [
  'home',
  'water',
  'electricity',
  'traffic',
  'waste',
  'bridge',
  'about',
  'intelligence',
  'dashboard',
  'solutions',
  'insights',
  'contact',
  'admin',
];

function getPageFromHash(): PageId {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (VALID_PAGES.includes(raw as PageId)) {
    return raw as PageId;
  }
  if (raw === 'interconnected') return 'intelligence';
  if (raw === 'alerts') return 'insights';
  return 'home';
}

function UrbanSyncShell() {
  const [activePage, setActivePage] = useState<PageId>(() => getPageFromHash());
  const [showIntroCurtain, setShowIntroCurtain] = useState(true);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );

  const [overview, setOverview] = useState<CityOverviewPayload>({
    nodes: [],
    alerts: [],
    telemetry: [],
    insights: [],
    heroContent: INITIAL_HERO,
    integrations: [],
  });
  const [dataError, setDataError] = useState<string | null>(null);
  const [selectedSector, setSelectedSector] = useState<SectorKey>('all');

  const fetchCityOverview = useCallback(async () => {
    setDataError(null);
    try {
      const data = await loadPublicCityOverview();
      setOverview(data);
    } catch (err: unknown) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load Bengaluru telemetry'
      );
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntroCurtain(false), 450);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getPageFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    fetchCityOverview();
    if (!mapsApiKey) {
      fetch('/api/config/maps')
        .then((r) => r.json())
        .then((d) => {
          if (d?.apiKey) setMapsApiKey(d.apiKey);
        })
        .catch(() => {});
    }
  }, [fetchCityOverview, mapsApiKey]);

  // Live background database polling for Digital Twin & Command views
  useEffect(() => {
    if (activePage !== 'home' && activePage !== 'dashboard' && activePage !== 'admin') {
      return;
    }
    const timer = setInterval(() => {
      void fetchCityOverview();
    }, 20000);
    return () => clearInterval(timer);
  }, [activePage, fetchCityOverview]);

  const navigateToPage = useCallback((page: PageId, scrollToId?: string) => {
    setActivePage(page);
    const nextHash = page === 'home' ? '#home' : `#${page}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    if (scrollToId) {
      setTimeout(() => {
        const el = document.getElementById(scrollToId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 180);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectSolution = useCallback(
    (sector: SectorKey) => {
      setSelectedSector(sector);
      navigateToPage('dashboard');
    },
    [navigateToPage]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Scroll Progress Indicator */}
      {activePage !== 'admin' && (
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-500 origin-left z-50 pointer-events-none"
        />
      )}

      {/* Maps Platform Quota Notice Banner */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Animated Initial Loading Curtain */}
      <AnimatePresence>
        {showIntroCurtain && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
            className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-2"
            >
              <p className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                UrbanSync AI
              </p>
              <p className="font-mono text-xs text-blue-600 tracking-wide">
                Bengaluru Infrastructure Intelligence
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar activePage={activePage} onNavigatePage={navigateToPage} />

      {dataError && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 shadow-lg">
          {dataError}
        </div>
      )}

      <AnimatePresence mode="wait">
        {activePage === 'admin' && (
          <motion.main
            key="admin"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <AdminDashboard
              onBackToSite={() => navigateToPage('home')}
              onDataChanged={fetchCityOverview}
            />
          </motion.main>
        )}

        {activePage === 'home' && (
          <motion.main
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <HeroSection
              heroContent={overview.heroContent}
              nodes={overview.nodes}
              alerts={overview.alerts}
              onExploreClick={() => navigateToPage('solutions')}
              onEnterDashboard={() => navigateToPage('dashboard')}
            />
            <DepartmentPortalSection
              onNavigatePage={navigateToPage}
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'water' && (
          <motion.main
            key="water"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <WaterManagementPage
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              onNavigatePage={navigateToPage}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'electricity' && (
          <motion.main
            key="electricity"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <ElectricityManagementPage
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              onNavigatePage={navigateToPage}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'traffic' && (
          <motion.main
            key="traffic"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <TrafficManagementPage
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              onNavigatePage={navigateToPage}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'waste' && (
          <motion.main
            key="waste"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <WasteManagementPage
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              onNavigatePage={navigateToPage}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'bridge' && (
          <motion.main
            key="bridge"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <GBASevaSindhuBridge />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'about' && (
          <motion.main
            key="about"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['about', 'vision', 'footer']}
            />
          </motion.main>
        )}

        {activePage === 'intelligence' && (
          <motion.main
            key="intelligence"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <WorkflowAndNetworkSection />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['ecosystem', 'footer']}
            />
          </motion.main>
        )}

        {activePage === 'dashboard' && (
          <motion.main
            key="dashboard"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <CityDashboardSection
              mapsApiKey={mapsApiKey}
              quotaExceeded={quotaExceeded}
              nodes={overview.nodes}
              alerts={overview.alerts}
              telemetry={overview.telemetry}
              selectedSector={selectedSector}
              onSectorChange={setSelectedSector}
              onJumpToAlerts={() => navigateToPage('insights', 'alerts')}
            />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'solutions' && (
          <motion.main
            key="solutions"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <SolutionsSection onSelectSolution={handleSelectSolution} />
            <ProblemSection />
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['footer']}
            />
          </motion.main>
        )}

        {activePage === 'insights' && (
          <motion.main
            key="insights"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <iframe
              src="/melli-insight.html"
              title="Melli — Master 3D Artistry"
              className="w-full h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)] border-0 block bg-[#e7e3fb]"
            />
          </motion.main>
        )}

        {activePage === 'contact' && (
          <motion.main
            key="contact"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pt-16 md:pt-20"
          >
            <EcosystemAboutVisionContact
              nodes={overview.nodes}
              integrations={overview.integrations}
              onNavigatePage={navigateToPage}
              sections={['contact', 'footer']}
            />
          </motion.main>
        )}
      </AnimatePresence>

      <LocationWiseDashboardModal onNavigatePage={navigateToPage} />
      <AddLocationModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CitySimulationProvider>
          <UrbanSyncShell />
        </CitySimulationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
