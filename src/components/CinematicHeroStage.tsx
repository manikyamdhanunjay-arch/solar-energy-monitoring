import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Menu,
  Pause,
  Play,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { BatteryTelemetry, CarbonMetrics, PowerFlowSnapshot, Site, User } from '../types/solar';
import { BATTERY_STORAGE_IMAGE, SITE_MEDIA } from '../lib/siteMedia';

export type NavSection = 'overview' | 'analytics' | 'devices' | 'alerts' | 'reports';

const NAV_TABS: { id: NavSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'devices', label: 'Devices' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'reports', label: 'Reports' },
];

const VIEW_HEADERS: Record<
  Exclude<NavSection, 'overview'>,
  { kicker: string; title: string; subtitle: string }
> = {
  analytics: {
    kicker: 'Historical Yield & Carbon',
    title: 'Performance Analytics',
    subtitle:
      'Compare multi-day photovoltaic harvest, site demand, battery throughput, and verified CO₂ avoidance.',
  },
  devices: {
    kicker: 'Fleet Assets & Gateway API',
    title: 'Solar Sites & Field Devices',
    subtitle:
      'Inspect live inverter and battery telemetry, provision new field hardware, and test gateway ingestion rules.',
  },
  alerts: {
    kicker: 'Fault Escalation & Logbook',
    title: 'Alerts & Field Maintenance',
    subtitle:
      'Acknowledge real-time operational anomalies and maintain a verifiable technician intervention record.',
  },
  reports: {
    kicker: 'Audit & Sustainability Ledger',
    title: 'Energy & Carbon Reports',
    subtitle:
      'Generate site-wise period summaries, export structured CSV ledgers, and download the architecture specification.',
  },
};

interface CinematicHeroStageProps {
  sites: Site[];
  activeSite: Site;
  activeNav: NavSection;
  users: User[];
  currentUser: User;
  openAlertsCount: number;
  snapshot: PowerFlowSnapshot;
  battery: BatteryTelemetry;
  carbon: CarbonMetrics;
  isLiveStreaming: boolean;
  onSelectNav: (nav: NavSection) => void;
  onSelectSite: (siteId: string) => void;
  onSelectUser: (userId: string) => void;
  onToggleLive: () => void;
}

export function CinematicHeroStage({
  sites,
  activeSite,
  activeNav,
  users,
  currentUser,
  openAlertsCount,
  snapshot,
  battery,
  carbon,
  isLiveStreaming,
  onSelectNav,
  onSelectSite,
  onSelectUser,
  onToggleLive,
}: CinematicHeroStageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeIndex = Math.max(
    0,
    sites.findIndex((s) => s.siteId === activeSite.siteId)
  );
  const media = SITE_MEDIA[activeSite.siteId] ?? SITE_MEDIA['SITE-A'];

  function handleStepSite(delta: number) {
    const nextIdx = (activeIndex + delta + sites.length) % sites.length;
    onSelectSite(sites[nextIdx].siteId);
  }

  function scrollToElement(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const isOverview = activeNav === 'overview';
  const progressPct = ((activeIndex + 1) / Math.max(1, sites.length)) * 100;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-3 sm:pt-5">
      <section
        aria-label="HelioGrid solar showcase and navigation"
        className={`relative w-full rounded-[24px] sm:rounded-[30px] overflow-hidden shadow-[0_24px_64px_-20px_rgba(15,23,42,0.28)] transition-[min-height] duration-300 ${
          isOverview
            ? 'min-h-[600px] lg:min-h-[660px] xl:min-h-[700px] flex flex-col justify-between'
            : 'min-h-[220px] sm:min-h-[250px] flex flex-col justify-between'
        }`}
      >
        {/* Cross-fading full-bleed sunlit photography backdrop */}
        <div className={`absolute inset-0 bg-gradient-to-br ${media.fallbackGradient}`}>
          <AnimatePresence mode="sync">
            <motion.img
              key={media.imageUrl}
              src={media.imageUrl}
              alt={`${activeSite.siteName} solar photovoltaic installation in ${activeSite.location}`}
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </AnimatePresence>

          {/* Measured directional contrast scrims for crisp WCAG AA white typography */}
          <div
            className={`absolute inset-0 ${
              isOverview
                ? 'bg-gradient-to-r from-[#081224]/78 via-[#081224]/36 to-[#081224]/18'
                : 'bg-gradient-to-r from-[#081224]/82 via-[#081224]/56 to-[#081224]/35'
            }`}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#081224]/72 via-transparent to-[#081224]/34"
            aria-hidden="true"
          />
        </div>

        {/* Floating 3-Zone Frosted-Glass Top Bar (Wayfare Signature) */}
        <header className="relative z-20 px-5 sm:px-8 lg:px-10 pt-5 sm:pt-7 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              onSelectNav('overview');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-white font-bold text-[19px] tracking-[-0.025em] whitespace-nowrap shrink-0 group"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="w-8 h-8 rounded-full bg-white/95 text-[#0F172A] flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" fill="#007AFF" />
                <path
                  d="M12 2.5V5.2M12 18.8V21.5M2.5 12H5.2M18.8 12H21.5M5.3 5.3L7.2 7.2M16.8 16.8L18.7 18.7M18.7 5.3L16.8 7.2M7.2 16.8L5.3 18.7"
                  stroke="#0F172A"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>HelioGrid</span>
          </a>

          {/* Zone 2: Center Floating Glass Capsule Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 p-1.5 rounded-full glass-surface shadow-[0_8px_32px_rgba(0,0,0,0.14)]"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeNav === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectNav(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-5 py-2 rounded-full text-[13.5px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive ? 'text-[#0F172A] font-semibold' : 'text-white/90 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="wayfare-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
                      className="absolute inset-0 bg-white rounded-full shadow-[0_2px_10px_rgba(15,23,42,0.14)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  {tab.id === 'alerts' && openAlertsCount > 0 && (
                    <span
                      data-testid="sidebar-open-alert-count"
                      className={`relative z-10 font-mono text-[10.5px] font-bold tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                        isActive
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-[#E11D48] text-white'
                      }`}
                    >
                      {openAlertsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Right Frosted-Glass Operator Role Switcher + Mobile Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 h-10 pl-3.5 pr-2.5 rounded-full glass-surface text-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
              <UserIcon className="w-3.5 h-3.5 text-white/85 shrink-0" aria-hidden="true" />
              <label htmlFor="role-switcher" className="sr-only">
                Active Operator Role
              </label>
              <select
                id="role-switcher"
                value={currentUser.userId}
                onChange={(e) => onSelectUser(e.target.value)}
                className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer pr-1 max-w-[170px] truncate [&>option]:text-slate-900 [&>option]:bg-white"
              >
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.role} — {u.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden w-10 h-10 rounded-full glass-surface text-white flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Frosted-Glass Menu Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-30 mx-5 mt-3 p-3 rounded-[20px] bg-[#0F172A]/85 backdrop-blur-xl border border-white/20 lg:hidden space-y-2"
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {NAV_TABS.map((tab) => {
                  const isActive = activeNav === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        onSelectNav(tab.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`px-3.5 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-white text-[#0F172A]'
                          : 'text-white/85 hover:bg-white/10'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.id === 'alerts' && openAlertsCount > 0 && (
                        <span className="font-mono text-[10px] font-bold bg-[#E11D48] text-white px-1.5 py-0.5 rounded-full leading-none">
                          {openAlertsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="sm:hidden pt-2 border-t border-white/15">
                <label htmlFor="mobile-role-switcher" className="block text-[11px] text-white/65 mb-1">
                  Operator Role
                </label>
                <select
                  id="mobile-role-switcher"
                  value={currentUser.userId}
                  onChange={(e) => onSelectUser(e.target.value)}
                  className="w-full h-9 px-3 rounded-full bg-white/15 border border-white/25 text-xs text-white [&>option]:text-slate-900"
                >
                  {users.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.role} — {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Stage Body */}
        {isOverview ? (
          <div className="relative z-10 px-5 sm:px-8 lg:px-10 pb-6 sm:pb-9 pt-10 lg:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
            {/* Left Focal Typography + Primary Cobalt Pill CTA */}
            <div className="lg:col-span-5 space-y-5 pb-1">
              <motion.div
                key={activeSite.siteId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <div className="flex items-center gap-1.5 text-[13px] font-medium text-white/90">
                  <MapPin className="w-3.5 h-3.5 text-white/80 shrink-0" aria-hidden="true" />
                  <span>{media.regionLabel}</span>
                  <span aria-hidden="true" className="text-white/50">·</span>
                  <span className="font-mono text-xs tabular-nums text-white/85">
                    {activeSite.capacityKw} kW PV
                  </span>
                </div>

                <h1 className="text-[40px] sm:text-[52px] xl:text-[62px] font-extrabold text-white tracking-[-0.035em] leading-[0.98] drop-shadow-[0_4px_20px_rgba(0,0,0,0.22)]">
                  {media.heroTitleLine1}
                  <br />
                  {media.heroTitleLine2}
                </h1>

                <p className="text-[14.5px] sm:text-[15.5px] text-white/88 leading-relaxed max-w-[430px]">
                  Generating{' '}
                  <strong className="font-mono font-semibold text-white tabular-nums">
                    {snapshot.solarGenerationKw.toFixed(1)} kW
                  </strong>{' '}
                  under{' '}
                  <span className="font-mono tabular-nums text-white">
                    {snapshot.irradianceWm2.toFixed(0)} W/m²
                  </span>{' '}
                  sunlight, with{' '}
                  <strong className="font-mono font-semibold text-white tabular-nums">
                    {battery.socPercent.toFixed(0)}%
                  </strong>{' '}
                  LFP reserve and{' '}
                  <strong className="font-mono font-semibold text-white tabular-nums">
                    {carbon.co2AvoidedTodayKg.toFixed(0)} kg
                  </strong>{' '}
                  CO₂ avoided today.
                </p>
              </motion.div>

              {/* Signature Cobalt CTA + Circular Glass Secondary Action */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToElement('telemetry-workspace')}
                  className="inline-flex items-center gap-2.5 h-12 px-6 rounded-full bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] text-white text-[14px] font-semibold shadow-[0_12px_28px_rgba(0,122,255,0.42)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Inspect Telemetry</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onToggleLive}
                  aria-label={isLiveStreaming ? 'Pause live telemetry stream' : 'Resume live telemetry stream'}
                  title={isLiveStreaming ? 'Pause live telemetry stream' : 'Resume live telemetry stream'}
                  className="w-12 h-12 rounded-full glass-surface hover:bg-white/25 active:scale-[0.96] text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                >
                  {isLiveStreaming ? (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Play className="w-4 h-4 translate-x-[1px]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Right Interactive Portrait Card Carousel + Editorial Index Bar */}
            <div className="lg:col-span-7 flex flex-col gap-5">
              <div
                aria-label="Solar plant site switcher cards"
                className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5"
              >
                {sites.map((site) => {
                  const cardMedia = SITE_MEDIA[site.siteId] ?? SITE_MEDIA['SITE-A'];
                  const isSelected = site.siteId === activeSite.siteId;
                  return (
                    <button
                      key={site.siteId}
                      type="button"
                      onClick={() => onSelectSite(site.siteId)}
                      aria-pressed={isSelected}
                      className={`group relative h-[185px] sm:h-[230px] rounded-[20px] overflow-hidden text-left transition-all duration-300 cursor-pointer focus-visible:ring-2 focus-visible:ring-white ${
                        isSelected
                          ? 'border-[2px] border-white shadow-[0_20px_42px_rgba(0,0,0,0.38)] -translate-y-1.5'
                          : 'border-[1.5px] border-white/40 hover:border-white/80 hover:-translate-y-1 shadow-[0_12px_28px_rgba(0,0,0,0.24)]'
                      }`}
                    >
                      <img
                        src={cardMedia.imageUrl}
                        alt={site.siteName}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                        aria-hidden="true"
                      />
                      <div className="absolute inset-x-1.5 bottom-1.5 rounded-[14px] bg-slate-950/42 backdrop-blur-md border border-white/25 px-2.5 py-2">
                        <span className="block text-[10.5px] font-medium text-white/82 leading-tight">
                          {site.location.split(',')[0]}
                        </span>
                        <span className="block text-[13.5px] font-bold text-white leading-snug mt-0.5">
                          {cardMedia.shortTitle}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* 4th Portrait Card: LFP Storage & Carbon Spotlight */}
                <button
                  type="button"
                  onClick={() => scrollToElement('battery-carbon-section')}
                  className="group relative h-[185px] sm:h-[230px] rounded-[20px] overflow-hidden text-left border-[1.5px] border-white/40 hover:border-white/80 hover:-translate-y-1 shadow-[0_12px_28px_rgba(0,0,0,0.24)] transition-all duration-300 cursor-pointer"
                >
                  <img
                    src={BATTERY_STORAGE_IMAGE}
                    alt="LFP Battery Storage Pavilion"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute inset-x-1.5 bottom-1.5 rounded-[14px] bg-slate-950/42 backdrop-blur-md border border-white/25 px-2.5 py-2">
                    <span className="block text-[10.5px] font-medium text-white/82 font-mono tabular-nums leading-tight">
                      {battery.socPercent.toFixed(0)}% SOC
                    </span>
                    <span className="block text-[13.5px] font-bold text-white leading-snug mt-0.5">
                      LFP Reserve
                    </span>
                  </div>
                </button>
              </div>

              {/* Bottom Carousel Navigation Bar (< > + Progress Line + 01 / 03) */}
              <div className="flex items-center gap-4 pt-0.5">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStepSite(-1)}
                    aria-label="Previous solar site"
                    className="w-10 h-10 rounded-full glass-surface hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepSite(1)}
                    aria-label="Next solar site"
                    className="w-10 h-10 rounded-full glass-surface hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 h-[2px] bg-white/25 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-white rounded-full"
                    animate={{ width: `${progressPct}%` }}
                    transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                  />
                </div>

                <div className="flex items-baseline gap-1 shrink-0 font-mono tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-white leading-none">
                    0{activeIndex + 1}
                  </span>
                  <span className="text-xs font-medium text-white/65">
                    / 0{sites.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Compact Atmospheric Header Banner for Secondary Views */
          <div className="relative z-10 px-5 sm:px-8 lg:px-10 pb-7 pt-8 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-white/80">
                <span>{VIEW_HEADERS[activeNav].kicker}</span>
                <span aria-hidden="true" className="text-white/45">·</span>
                <span>{activeSite.siteName}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-[-0.03em] leading-[1.04] mt-1.5">
                {VIEW_HEADERS[activeNav].title}
              </h1>
              <p className="text-sm text-white/82 mt-2 leading-relaxed max-w-xl">
                {VIEW_HEADERS[activeNav].subtitle}
              </p>
            </div>

            {/* Site Switcher Capsule inside Secondary Banner */}
            <div className="flex items-center gap-1 p-1 rounded-full glass-surface">
              {sites.map((site) => {
                const isSelected = site.siteId === activeSite.siteId;
                const sMedia = SITE_MEDIA[site.siteId] ?? SITE_MEDIA['SITE-A'];
                return (
                  <button
                    key={site.siteId}
                    type="button"
                    onClick={() => onSelectSite(site.siteId)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {sMedia.shortTitle}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
