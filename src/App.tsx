import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Cpu,
  FileSpreadsheet,
  Menu,
  X,
} from 'lucide-react';
import type {
  Alert,
  Device,
  EnergyReport,
  MaintenanceRecord,
  MaintenanceStatus,
  Reading,
  Site,
  TelemetryPayload,
  User,
  ValidationResult,
} from './types/solar';
import {
  generateHistoricalDailyData,
  generateMonthlyData,
  SEED_ALERTS,
  SEED_DEVICES,
  SEED_MAINTENANCE,
  SEED_READINGS,
  SEED_REPORTS,
  SEED_SITES,
  SEED_USERS,
} from './lib/seedData';
import {
  buildEnergyReport,
  buildSiteLiveSimulation,
  evaluateReadingAlerts,
  validateTelemetryPayload,
} from './lib/solarEngine';
import { LiveOverview } from './components/LiveOverview';
import { HistoricalAnalytics } from './components/HistoricalAnalytics';
import { DevicesSitesView } from './components/DevicesSitesView';
import { AlertsMaintenanceView } from './components/AlertsMaintenanceView';
import { ReportsView } from './components/ReportsView';

type NavSection = 'overview' | 'analytics' | 'devices' | 'alerts' | 'reports';

const STORAGE_KEY = 'heliogrid_solar_state_v1';

interface PersistedState {
  devices: Device[];
  readings: Reading[];
  alerts: Alert[];
  maintenanceLogs: MaintenanceRecord[];
  reports: EnergyReport[];
}

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        devices: SEED_DEVICES,
        readings: SEED_READINGS,
        alerts: SEED_ALERTS,
        maintenanceLogs: SEED_MAINTENANCE,
        reports: SEED_REPORTS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      devices: Array.isArray(parsed.devices) && parsed.devices.length > 0 ? parsed.devices : SEED_DEVICES,
      readings: Array.isArray(parsed.readings) && parsed.readings.length > 0 ? parsed.readings : SEED_READINGS,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : SEED_ALERTS,
      maintenanceLogs: Array.isArray(parsed.maintenanceLogs) ? parsed.maintenanceLogs : SEED_MAINTENANCE,
      reports: Array.isArray(parsed.reports) ? parsed.reports : SEED_REPORTS,
    };
  } catch {
    return {
      devices: SEED_DEVICES,
      readings: SEED_READINGS,
      alerts: SEED_ALERTS,
      maintenanceLogs: SEED_MAINTENANCE,
      reports: SEED_REPORTS,
    };
  }
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Live Overview', icon: Activity },
  { id: 'analytics', label: 'Historical Analytics', icon: BarChart3 },
  { id: 'devices', label: 'Sites & Devices', icon: Cpu },
  { id: 'alerts', label: 'Alerts & Maintenance', icon: AlertTriangle },
  { id: 'reports', label: 'Energy Reports', icon: FileSpreadsheet },
];

export default function App() {
  const [sites] = useState<Site[]>(SEED_SITES);
  const [users] = useState<User[]>(SEED_USERS);
  const [currentUserId, setCurrentUserId] = useState<string>(SEED_USERS[0].userId);
  const [activeSiteId, setActiveSiteId] = useState<string>(SEED_SITES[0].siteId);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persisted domain records
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());

  // Live telemetry simulation state (starts at clear midday 12:30 so solar, charging battery, and CO2 offset shine immediately)
  const [hourOfDay, setHourOfDay] = useState<number>(12.5);
  const [cloudCoverPct, setCloudCoverPct] = useState<number>(10);
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);
  const [jitterTick, setJitterTick] = useState<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [persisted]);

  // Subtle realistic telemetry stream tick every 3.5 seconds when streaming
  useEffect(() => {
    if (!isLiveStreaming) return;
    const interval = window.setInterval(() => {
      setJitterTick((prev) => prev + 1);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isLiveStreaming]);

  const currentUser =
    users.find((u) => u.userId === currentUserId) ?? users[0];
  const activeSite =
    sites.find((s) => s.siteId === activeSiteId) ?? sites[0];

  const openAlertsCount = useMemo(
    () => persisted.alerts.filter((a) => a.status === 'OPEN').length,
    [persisted.alerts]
  );

  // Compute live simulation with subtle deterministic atmospheric fluctuation
  const liveSimulation = useMemo(() => {
    const cloudDrift = isLiveStreaming ? Math.sin(jitterTick * 0.8) * 1.8 : 0;
    const effectiveCloud = Math.max(0, Math.min(85, cloudCoverPct + cloudDrift));
    const baseTemp =
      activeSite.siteId === 'SITE-A' ? 31 : activeSite.siteId === 'SITE-B' ? 24 : 22;
    const initialSoc =
      activeSite.siteId === 'SITE-A' ? 66 : activeSite.siteId === 'SITE-B' ? 60 : 68;

    return buildSiteLiveSimulation({
      site: activeSite,
      hourOfDay,
      cloudCoverPct: effectiveCloud,
      ambientTempC: baseTemp,
      initialMidnightSocPct: initialSoc,
      cycleCount: activeSite.siteId === 'SITE-A' ? 418 : activeSite.siteId === 'SITE-B' ? 296 : 184,
      sohPercent: activeSite.siteId === 'SITE-A' ? 96.4 : activeSite.siteId === 'SITE-B' ? 97.8 : 98.9,
    });
  }, [activeSite, hourOfDay, cloudCoverPct, isLiveStreaming, jitterTick]);

  const historicalDaily = useMemo(
    () => generateHistoricalDailyData(activeSite),
    [activeSite]
  );

  const historicalMonthly = useMemo(
    () => generateMonthlyData(activeSite),
    [activeSite]
  );

  function handleRegisterDevice(
    input: Omit<Device, 'deviceId' | 'apiToken' | 'lastHeartbeatUtc'>
  ): { ok: boolean; error?: string } {
    const duplicateSerial = persisted.devices.some(
      (d) => d.serialNo.toUpperCase() === input.serialNo.toUpperCase()
    );
    if (duplicateSerial) {
      return {
        ok: false,
        error: `Serial number ${input.serialNo} is already registered (UNIQUE constraint).`,
      };
    }

    const newDevice: Device = {
      ...input,
      deviceId: `DEV-${Date.now().toString().slice(-5)}`,
      apiToken: `tok_${Math.random().toString(36).slice(2, 10)}`,
      lastHeartbeatUtc: new Date().toISOString(),
    };

    setPersisted((prev) => ({
      ...prev,
      devices: [newDevice, ...prev.devices],
    }));

    return { ok: true };
  }

  function handleSubmitTelemetry(payload: TelemetryPayload): ValidationResult {
    const result = validateTelemetryPayload(
      payload,
      persisted.devices,
      persisted.readings
    );

    if (!result.valid) {
      return result;
    }

    const device = persisted.devices.find((d) => d.deviceId === payload.deviceId);
    if (!device) return result;

    const newReading: Reading = {
      readingId: `RD-${Date.now().toString().slice(-6)}`,
      deviceId: payload.deviceId,
      voltage: payload.voltage,
      current: payload.current,
      power: payload.power,
      energy: payload.energy,
      temperature: payload.temperature,
      recordedAt: payload.recordedAt,
    };

    const raisedAlert = evaluateReadingAlerts(newReading, device, {
      isPeakDaylight: hourOfDay >= 9 && hourOfDay <= 16,
    });

    setPersisted((prev) => ({
      ...prev,
      readings: [newReading, ...prev.readings],
      alerts: raisedAlert
        ? [
            {
              ...raisedAlert,
              alertId: `ALT-${Date.now().toString().slice(-5)}`,
            },
            ...prev.alerts,
          ]
        : prev.alerts,
      devices: prev.devices.map((d) =>
        d.deviceId === device.deviceId
          ? {
              ...d,
              lastHeartbeatUtc: payload.recordedAt,
              status: raisedAlert
                ? raisedAlert.severity === 'Critical'
                  ? 'Fault'
                  : 'Warning'
                : 'Online',
            }
          : d
      ),
    }));

    return raisedAlert
      ? {
          ...result,
          message: `${result.message} Alert triggered: ${raisedAlert.alertType}.`,
        }
      : result;
  }

  function handleAcknowledgeAlert(alertId: string) {
    const nowUtc = new Date().toISOString();
    setPersisted((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) =>
        a.alertId === alertId
          ? {
              ...a,
              status: 'ACKNOWLEDGED',
              acknowledgedBy: currentUser.userId,
              acknowledgedByName: currentUser.name,
              acknowledgedAt: nowUtc,
            }
          : a
      ),
    }));
  }

  function handleAddMaintenance(record: {
    deviceId: string;
    workDate: string;
    description: string;
    status: MaintenanceStatus;
  }) {
    const dev = persisted.devices.find((d) => d.deviceId === record.deviceId);
    const newEntry: MaintenanceRecord = {
      maintenanceId: `MNT-${Date.now().toString().slice(-5)}`,
      deviceId: record.deviceId,
      siteId: dev?.siteId ?? activeSiteId,
      technicianId: currentUser.userId,
      technicianName: currentUser.name,
      workDate: record.workDate,
      description: record.description,
      status: record.status,
    };

    setPersisted((prev) => ({
      ...prev,
      maintenanceLogs: [newEntry, ...prev.maintenanceLogs],
    }));
  }

  function handleGenerateReport(params: {
    siteId: string;
    periodStart: string;
    periodEnd: string;
  }) {
    const targetSite = sites.find((s) => s.siteId === params.siteId) ?? activeSite;
    const dailyData = generateHistoricalDailyData(targetSite);
    const newReport = buildEnergyReport({
      site: targetSite,
      dailyData,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      generatedByUserId: currentUser.userId,
      generatedByName: currentUser.name,
    });

    setPersisted((prev) => ({
      ...prev,
      reports: [newReport, ...prev.reports],
    }));
  }

  const activeNavLabel =
    NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Live Overview';

  return (
    <div className="min-h-screen flex bg-[#0c0c0e] text-[#f2f2f2]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Workspace Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-40 w-[280px] bg-gradient-to-b from-[#111113] to-[#0c0c0e] border-r border-[#f2f2f2]/10 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="px-6 py-7 border-b border-[#f2f2f2]/10 flex items-center justify-between">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                setActiveNav('overview');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 text-[#f2f2f2] font-extrabold text-lg uppercase tracking-[-0.02em] whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="2" y="2" width="20" height="20" rx="4" fill="#d4ff00" />
                <path
                  d="M7 14.5L12 7.5L17 14.5H7Z"
                  stroke="#0c0c0e"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
              <span>HelioGrid</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 text-[#f2f2f2]/60 hover:text-[#f2f2f2] rounded"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-[4px] text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#f2f2f2]/10 text-[#d4ff00] font-semibold'
                      : 'text-[#f2f2f2]/60 hover:bg-[#f2f2f2]/[0.05] hover:text-[#f2f2f2] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#d4ff00]' : 'opacity-70'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'alerts' && openAlertsCount > 0 && (
                    <span
                      data-testid="sidebar-open-alert-count"
                      className="font-mono text-[11px] font-bold tabular-nums bg-[#ff4444] text-white px-1.5 py-0.5 rounded-[2px] leading-none"
                    >
                      {openAlertsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* RBAC Role Switcher Footer */}
        <div className="p-6 border-t border-[#f2f2f2]/10 space-y-2.5">
          <label
            htmlFor="role-switcher"
            className="label-mono block"
          >
            Active Operator Role
          </label>
          <select
            id="role-switcher"
            value={currentUserId}
            onChange={(e) => setCurrentUserId(e.target.value)}
            className="w-full px-3 py-2 text-xs font-medium bg-[#1a1a1c] border border-[#f2f2f2]/10 rounded-[4px] text-[#f2f2f2] focus:outline-none focus:border-[#d4ff00]"
          >
            {users.map((u) => (
              <option key={u.userId} value={u.userId}>
                {u.role} — {u.name}
              </option>
            ))}
          </select>
          <p className="font-mono text-[10px] text-[#f2f2f2]/50 truncate">
            {currentUser.email}
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <header className="h-[72px] bg-[#0c0c0e]/95 backdrop-blur-xs border-b border-[#f2f2f2]/10 px-4 sm:px-8 lg:px-10 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#f2f2f2]/70 hover:text-[#f2f2f2] rounded"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#f2f2f2]/60 min-w-0 truncate"
            >
              <span className="hidden sm:inline">Sites</span>
              <span className="hidden sm:inline text-[#f2f2f2]/30" aria-hidden="true">
                /
              </span>
              <span className="font-bold text-[#f2f2f2] truncate">
                {activeSite.siteName}
              </span>
              <span className="text-[#f2f2f2]/30" aria-hidden="true">
                /
              </span>
              <span className="text-[#f2f2f2]/80 truncate">
                {activeNavLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label htmlFor="header-site-select" className="sr-only">
              Select solar site
            </label>
            <select
              id="header-site-select"
              value={activeSiteId}
              onChange={(e) => setActiveSiteId(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-[#141416] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] max-w-[170px] sm:max-w-[230px] truncate focus:outline-none focus:border-[#d4ff00]"
            >
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.siteName} ({s.capacityKw} kW)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setActiveNav('reports')}
              className="hidden sm:inline-flex items-center justify-center h-9 px-5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generate Report
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 lg:p-10 max-w-[1440px] w-full mx-auto">
          {activeNav === 'overview' && (
            <LiveOverview
              site={activeSite}
              snapshot={liveSimulation.snapshot}
              battery={liveSimulation.battery}
              carbon={liveSimulation.carbon}
              hourlySeries={liveSimulation.hourlySeries}
              hourOfDay={hourOfDay}
              cloudCoverPct={cloudCoverPct}
              isLiveStreaming={isLiveStreaming}
              onHourChange={(h) => {
                setHourOfDay(h);
              }}
              onCloudCoverChange={(pct) => {
                setCloudCoverPct(pct);
              }}
              onToggleLive={() => setIsLiveStreaming((prev) => !prev)}
              onResetSimulation={() => {
                setHourOfDay(12.5);
                setCloudCoverPct(10);
                setIsLiveStreaming(true);
              }}
            />
          )}

          {activeNav === 'analytics' && (
            <HistoricalAnalytics
              site={activeSite}
              dailyData={historicalDaily}
              monthlyData={historicalMonthly}
            />
          )}

          {activeNav === 'devices' && (
            <DevicesSitesView
              sites={sites}
              activeSiteId={activeSiteId}
              devices={persisted.devices}
              readings={persisted.readings}
              currentUserRole={currentUser.role}
              onSelectSite={setActiveSiteId}
              onRegisterDevice={handleRegisterDevice}
              onSubmitTelemetry={handleSubmitTelemetry}
            />
          )}

          {activeNav === 'alerts' && (
            <AlertsMaintenanceView
              alerts={persisted.alerts}
              maintenanceLogs={persisted.maintenanceLogs}
              devices={persisted.devices}
              sites={sites}
              currentUser={currentUser}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onAddMaintenance={handleAddMaintenance}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              sites={sites}
              activeSiteId={activeSiteId}
              reports={persisted.reports}
              currentUser={currentUser}
              onGenerateReport={handleGenerateReport}
            />
          )}
        </main>
      </div>
    </div>
  );
}
