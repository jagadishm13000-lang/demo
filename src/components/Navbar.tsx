import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Lock, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { PageId } from '../types/city.ts';

interface NavbarProps {
  activePage: PageId;
  onNavigatePage: (page: PageId) => void;
}

const NAV_ITEMS: { label: string; page: PageId; index: string }[] = [
  { label: 'Home', page: 'home', index: '01' },
  { label: 'Water', page: 'water', index: '02' },
  { label: 'Electricity', page: 'electricity', index: '03' },
  { label: 'Traffic', page: 'traffic', index: '04' },
  { label: 'Waste', page: 'waste', index: '05' },
  { label: 'GBA Bridge', page: 'bridge', index: '06' },
  { label: 'About', page: 'about', index: '07' },
  { label: 'Intelligence', page: 'intelligence', index: '08' },
  { label: 'Dashboard', page: 'dashboard', index: '09' },
  { label: 'Solutions', page: 'solutions', index: '10' },
  { label: 'Insights', page: 'insights', index: '11' },
  { label: 'Contact', page: 'contact', index: '12' },
];

export function Navbar({ activePage, onNavigatePage }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePageSelect = (page: PageId) => {
    setMenuOpen(false);
    onNavigatePage(page);
  };

  const showGlassBar = scrolled || activePage !== 'home';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          showGlassBar
            ? 'bg-white/94 backdrop-blur-xl border-b border-slate-200 shadow-sm shadow-slate-900/5'
            : 'bg-white/88 backdrop-blur-xl border-b border-slate-200/75 shadow-xs shadow-slate-900/5'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-8 h-16 md:h-20 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handlePageSelect('home')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"
          >
            UrbanSync AI
          </button>

          {/* Zone 2: Clean Multi-Page Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-3 xl:gap-5 text-xs xl:text-[13px] font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handlePageSelect(item.page)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                    isActive ? 'text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                  {isActive ? (
                    <motion.span
                      layoutId="navActiveUnderline"
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-gradient-to-r from-blue-600 to-sky-500 rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  ) : (
                    <span className="absolute left-0 right-0 bottom-0 h-px bg-blue-600/70 scale-x-0 group-hover:scale-x-100 transition-transform origin-left duration-200" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open full navigation menu"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Animated Architectural Navigation Overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-slate-50/98 backdrop-blur-2xl flex flex-col justify-between p-6 md:p-12 overflow-y-auto"
          >
            <div className="max-w-[1440px] w-full mx-auto flex items-center justify-between border-b border-slate-200 pb-6">
              <button
                type="button"
                onClick={() => handlePageSelect('home')}
                className="font-display text-xl font-bold tracking-tight text-slate-900 cursor-pointer"
              >
                UrbanSync AI
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shadow-xs"
              >
                <span>Close</span>
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 py-10 items-end">
              <div className="lg:col-span-8 flex flex-col gap-3">
                {NAV_ITEMS.map((item, idx) => {
                  const isActive = activePage === item.page;
                  return (
                    <motion.button
                      key={item.page}
                      type="button"
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 * idx, duration: 0.3 }}
                      onClick={() => handlePageSelect(item.page)}
                      className={`group flex items-baseline gap-5 text-left py-2 border-b transition-colors cursor-pointer ${
                        isActive
                          ? 'border-blue-600/60'
                          : 'border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      <span className="font-mono text-xs text-blue-600 tabular-nums">
                        {item.index}
                      </span>
                      <span
                        className={`font-display text-2xl sm:text-4xl font-semibold transition-colors ${
                          isActive
                            ? 'text-blue-600'
                            : 'text-slate-800 group-hover:text-blue-600'
                        }`}
                      >
                        {item.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="lg:col-span-4 space-y-6 border-t lg:border-t-0 lg:border-l border-slate-200 pt-8 lg:pt-0 lg:pl-10">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">
                    Bengaluru Command Region
                  </p>
                  <p className="font-mono text-sm text-slate-900 font-semibold tabular-nums">
                    12.9716° N · 77.5946° E
                  </p>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Connecting traffic corridors, electricity grids, Cauvery water distribution, and civic assets into a single operational lens.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <button
                    type="button"
                    onClick={() => handlePageSelect('admin')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer shadow-sm"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    <span>{user ? 'Open Admin Console' : 'Admin Sign In'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageSelect('dashboard')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 font-medium text-sm transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Enter City Dashboard</span>
                    <ArrowUpRight className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="max-w-[1440px] w-full mx-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
              <span>UrbanSync AI · Connecting Systems. Predicting Problems.</span>
              <span>Demonstration Intelligence Platform · Bengaluru</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
