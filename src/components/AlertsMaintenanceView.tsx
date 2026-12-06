import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Lock, Wrench } from 'lucide-react';
import type {
  Alert,
  Device,
  MaintenanceRecord,
  MaintenanceStatus,
  Site,
  User,
} from '../types/solar';
import { getRolePermissions } from '../lib/solarEngine';

interface AlertsMaintenanceViewProps {
  alerts: Alert[];
  maintenanceLogs: MaintenanceRecord[];
  devices: Device[];
  sites: Site[];
  currentUser: User;
  onAcknowledgeAlert: (alertId: string) => void;
  onAddMaintenance: (record: {
    deviceId: string;
    workDate: string;
    description: string;
    status: MaintenanceStatus;
  }) => void;
}

export function AlertsMaintenanceView({
  alerts,
  maintenanceLogs,
  devices,
  sites,
  currentUser,
  onAcknowledgeAlert,
  onAddMaintenance,
}: AlertsMaintenanceViewProps) {
  const permissions = getRolePermissions(currentUser.role);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACKNOWLEDGED'>('ALL');
  const [selectedDeviceId, setSelectedDeviceId] = useState(devices[0]?.deviceId ?? '');
  const [workDate, setWorkDate] = useState('2026-12-06');
  const [workStatus, setWorkStatus] = useState<MaintenanceStatus>('Completed');
  const [description, setDescription] = useState('');
  const [maintError, setMaintError] = useState<string | null>(null);
  const [maintSuccess, setMaintSuccess] = useState<string | null>(null);

  const filteredAlerts = alerts.filter((a) =>
    statusFilter === 'ALL' ? true : a.status === statusFilter
  );

  function getDeviceLabel(deviceId: string): string {
    const dev = devices.find((d) => d.deviceId === deviceId);
    return dev ? dev.serialNo : deviceId;
  }

  function getSiteName(siteId: string): string {
    return sites.find((s) => s.siteId === siteId)?.siteName ?? siteId;
  }

  function handleMaintenanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMaintError(null);
    setMaintSuccess(null);

    if (!permissions.canLogMaintenance) {
      setMaintError(
        'Access denied: Technician or Administrator role is required to submit maintenance records.'
      );
      return;
    }

    if (!description.trim() || description.trim().length < 6) {
      setMaintError('Please enter a maintenance description (at least 6 characters).');
      return;
    }

    onAddMaintenance({
      deviceId: selectedDeviceId,
      workDate,
      description: description.trim(),
      status: workStatus,
    });

    setDescription('');
    setMaintSuccess(`Logged maintenance intervention for ${getDeviceLabel(selectedDeviceId)}.`);
  }

  const inputClass =
    'w-full h-10 px-3.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:bg-white focus:border-[#007AFF] disabled:opacity-50 transition-colors';

  return (
    <div className="space-y-6">
      {/* Toolbar + Gliding Filter Pill Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A]">
            Active &amp; Recent Alerts
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time fault escalation queue and verified operator acknowledgement trail
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter alerts by status"
          className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-full shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
        >
          {(
            [
              { id: 'ALL', label: `All (${alerts.length})` },
              {
                id: 'OPEN',
                label: `Open (${alerts.filter((a) => a.status === 'OPEN').length})`,
              },
              {
                id: 'ACKNOWLEDGED',
                label: `Acknowledged (${alerts.filter((a) => a.status === 'ACKNOWLEDGED').length})`,
              },
            ] as const
          ).map((tab) => {
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setStatusFilter(tab.id)}
                className={`relative px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="alerts-filter-tab"
                    transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.8 }}
                    className="absolute inset-0 bg-[#007AFF] rounded-full shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Alert Queue */}
      <section aria-label="Operational alert queue" className="surface-card overflow-hidden">
        {filteredAlerts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No alerts match the selected filter.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredAlerts.map((alert) => {
              const severityTextClass =
                alert.severity === 'Critical'
                  ? 'text-[#E11D48]'
                  : alert.severity === 'Warning'
                    ? 'text-[#D97706]'
                    : 'text-[#007AFF]';
              const severityGlyph =
                alert.severity === 'Critical'
                  ? '✖'
                  : alert.severity === 'Warning'
                    ? '▲'
                    : '●';

              return (
                <li
                  key={alert.alertId}
                  data-testid={`alert-row-${alert.alertId}`}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className={`font-bold uppercase ${severityTextClass}`}>
                        {severityGlyph} {alert.severity}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-[#0F172A] font-semibold">
                        {getDeviceLabel(alert.deviceId)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500">{getSiteName(alert.siteId)}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-400 tabular-nums">
                        {alert.createdAt.replace('T', ' ').slice(0, 16)} UTC
                      </span>
                    </div>

                    <h3 className="text-[15px] font-bold text-[#0F172A]">
                      {alert.alertType}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {alert.message}
                    </p>

                    {alert.status === 'ACKNOWLEDGED' && (
                      <p className="font-mono text-[11px] text-[#059669] pt-1">
                        Acknowledged by {alert.acknowledgedByName ?? alert.acknowledgedBy} ·{' '}
                        <span className="tabular-nums">
                          {alert.acknowledgedAt?.replace('T', ' ').slice(0, 16)} UTC
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {alert.status === 'OPEN' ? (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeAlert(alert.alertId)}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] shadow-[0_4px_14px_rgba(0,122,255,0.28)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Acknowledge
                      </button>
                    ) : (
                      <span className="font-mono text-xs font-semibold text-slate-400">
                        Acknowledged
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Maintenance Logbook + Entry Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 surface-card p-6 sm:p-7 space-y-4">
          <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-[17px] font-bold text-[#0F172A]">
                Log Maintenance Intervention
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Signed in as {currentUser.name} ({currentUser.role})
              </p>
            </div>
            <Wrench className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
          </div>

          {!permissions.canLogMaintenance && (
            <div className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 text-slate-600 text-xs p-3.5 rounded-2xl">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Switch role to <strong className="text-[#0F172A]">Technician</strong> or{' '}
                <strong className="text-[#0F172A]">Administrator</strong> in the top bar to record field maintenance interventions.
              </span>
            </div>
          )}

          <AnimatePresence>
            {maintError && (
              <motion.div
                key="maint-error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                role="alert"
                className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono px-4 py-2.5 rounded-xl"
              >
                {maintError}
              </motion.div>
            )}

            {maintSuccess && (
              <motion.div
                key="maint-success"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                role="status"
                className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono px-4 py-2.5 rounded-xl"
              >
                {maintSuccess}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
            <div>
              <label htmlFor="maint-device" className="label-kicker block mb-1.5">
                Device
              </label>
              <select
                id="maint-device"
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                disabled={!permissions.canLogMaintenance}
                className={`${inputClass} font-mono`}
              >
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.serialNo} — {d.deviceType}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="maint-date" className="label-kicker block mb-1.5">
                  Work Date
                </label>
                <input
                  id="maint-date"
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  disabled={!permissions.canLogMaintenance}
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="maint-status" className="label-kicker block mb-1.5">
                  Status
                </label>
                <select
                  id="maint-status"
                  value={workStatus}
                  onChange={(e) => setWorkStatus(e.target.value as MaintenanceStatus)}
                  disabled={!permissions.canLogMaintenance}
                  className={inputClass}
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="maint-desc" className="label-kicker block mb-1.5">
                Repair / Inspection Notes
              </label>
              <textarea
                id="maint-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!permissions.canLogMaintenance}
                placeholder="Describe inspection findings, replaced parts, or calibration checks..."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#007AFF] disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={!permissions.canLogMaintenance}
              className="w-full h-10 px-4 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              Save Maintenance Record
            </button>
          </form>
        </section>

        <section className="xl:col-span-7 surface-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-baseline justify-between">
            <h3 className="text-[17px] font-bold text-[#0F172A]">
              Maintenance History Logbook
            </h3>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {maintenanceLogs.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-3.5 px-6">Work Date</th>
                  <th className="py-3.5 px-4">Device</th>
                  <th className="py-3.5 px-4">Technician</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {maintenanceLogs.map((log) => (
                  <tr key={log.maintenanceId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                      {log.workDate}
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                      {getDeviceLabel(log.deviceId)}
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      {log.technicianName}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap font-mono font-semibold">
                      <span
                        className={
                          log.status === 'Completed'
                            ? 'text-[#059669]'
                            : log.status === 'In Progress'
                              ? 'text-[#D97706]'
                              : 'text-slate-500'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-600 leading-relaxed min-w-[220px]">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
