import { useEffect, useMemo, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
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
import { CinematicHeroStage, type NavSection } from './components/CinematicHeroStage';
import { LiveOverview } from './components/LiveOverview';
import { HistoricalAnalytics } from './components/HistoricalAnalytics';
import { DevicesSitesView } from './components/DevicesSitesView';
import { AlertsMaintenanceView } from './components/AlertsMaintenanceView';
import { ReportsView } from './components/ReportsView';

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
      devices:
        Array.isArray(parsed.devices) && parsed.devices.length > 0
          ? parsed.devices
          : SEED_DEVICES,
      readings:
        Array.isArray(parsed.readings) && parsed.readings.length > 0
          ? parsed.readings
          : SEED_READINGS,
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : SEED_ALERTS,
      maintenanceLogs: Array.isArray(parsed.maintenanceLogs)
        ? parsed.maintenanceLogs
        : SEED_MAINTENANCE,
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

export default function App() {
  const [sites] = useState<Site[]>(SEED_SITES);
  const [users] = useState<User[]>(SEED_USERS);
  const [currentUserId, setCurrentUserId] = useState<string>(SEED_USERS[0].userId);
  const [activeSiteId, setActiveSiteId] = useState<string>(SEED_SITES[0].siteId);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');

  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());

  // Live telemetry simulation state (midday clear sun so PV, battery, and CO2 offset shine immediately)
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

  useEffect(() => {
    if (!isLiveStreaming) return;
    const interval = window.setInterval(() => {
      setJitterTick((prev) => prev + 1);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isLiveStreaming]);

  const currentUser = users.find((u) => u.userId === currentUserId) ?? users[0];
  const activeSite = sites.find((s) => s.siteId === activeSiteId) ?? sites[0];

  const openAlertsCount = useMemo(
    () => persisted.alerts.filter((a) => a.status === 'OPEN').length,
    [persisted.alerts]
  );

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
      cycleCount:
        activeSite.siteId === 'SITE-A' ? 418 : activeSite.siteId === 'SITE-B' ? 296 : 184,
      sohPercent:
        activeSite.siteId === 'SITE-A' ? 96.4 : activeSite.siteId === 'SITE-B' ? 97.8 : 98.9,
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F2F4F7] text-[#0F172A] flex flex-col">
        {/* Panoramic Wayfare-Inspired Hero Stage & Floating Frosted Glass Navigation */}
        <CinematicHeroStage
          sites={sites}
          activeSite={activeSite}
          activeNav={activeNav}
          users={users}
          currentUser={currentUser}
          openAlertsCount={openAlertsCount}
          snapshot={liveSimulation.snapshot}
          battery={liveSimulation.battery}
          carbon={liveSimulation.carbon}
          isLiveStreaming={isLiveStreaming}
          onSelectNav={setActiveNav}
          onSelectSite={setActiveSiteId}
          onSelectUser={setCurrentUserId}
          onToggleLive={() => setIsLiveStreaming((prev) => !prev)}
        />

        {/* Sunlit Airy Editorial Monitoring Workspace */}
        <main
          id="telemetry-workspace"
          className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
        >
          <motion.div
            key={activeNav}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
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
                onHourChange={(h) => setHourOfDay(h)}
                onCloudCoverChange={(pct) => setCloudCoverPct(pct)}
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
          </motion.div>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-10 pt-2">
          <div className="border-t border-slate-200/80 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800" style={{ fontFamily: 'var(--font-display)' }}>
                HelioGrid
              </span>
              <span aria-hidden="true">·</span>
              <span>Solar Photovoltaic &amp; Battery Telemetry Platform</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveNav('reports')}
                className="hover:text-[#007AFF] transition-colors cursor-pointer"
              >
                Energy &amp; Carbon Reports
              </button>
              <span aria-hidden="true">·</span>
              <a
                href="/assets/aistudio/Solar_Energy_Monitoring_System_-_Corrected_Project_Report_5e1a5724.pdf"
                download="Solar_Energy_Monitoring_System_Project_Report.pdf"
                className="hover:text-[#007AFF] transition-colors"
              >
                System Architecture PDF
              </a>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
