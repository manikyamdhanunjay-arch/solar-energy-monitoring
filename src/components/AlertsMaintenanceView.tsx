import { useState } from 'react';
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-[1.02] text-[#f2f2f2]">
            Alerts &amp; Technician Maintenance
          </h1>
          <p className="text-sm text-[#f2f2f2]/60 mt-2">
            Automated fault escalation queue, operator acknowledgement trail, and field repair logbook
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter alerts by status"
          className="inline-flex items-center gap-1 p-1 bg-[#141416] border border-[#f2f2f2]/10 rounded-[4px]"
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
                label: `Ack (${alerts.filter((a) => a.status === 'ACKNOWLEDGED').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider font-bold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#d4ff00] text-[#0c0c0e]'
                  : 'text-[#f2f2f2]/60 hover:text-[#f2f2f2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alert Queue */}
      <section
        aria-label="Operational alert queue"
        className="bg-[#141416] border border-[#f2f2f2]/10 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#f2f2f2]/10">
          <h2 className="text-base font-bold text-[#f2f2f2]">
            Active &amp; Recent Alerts
          </h2>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#f2f2f2]/50">
            No alerts match the selected filter.
          </div>
        ) : (
          <ul className="divide-y divide-[#f2f2f2]/10">
            {filteredAlerts.map((alert) => {
              const severityTextClass =
                alert.severity === 'Critical'
                  ? 'text-[#ff4444]'
                  : alert.severity === 'Warning'
                    ? 'text-[#f59e0b]'
                    : 'text-[#38bdf8]';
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
                  className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      <span className={`font-bold uppercase ${severityTextClass}`}>
                        {severityGlyph} {alert.severity}
                      </span>
                      <span className="text-[#f2f2f2]/25" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#f2f2f2]/90 font-bold">
                        {getDeviceLabel(alert.deviceId)}
                      </span>
                      <span className="text-[#f2f2f2]/25" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#f2f2f2]/60">{getSiteName(alert.siteId)}</span>
                      <span className="text-[#f2f2f2]/25" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#f2f2f2]/50 tabular-nums">
                        {alert.createdAt.replace('T', ' ').slice(0, 16)} UTC
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#f2f2f2]">
                      {alert.alertType}
                    </h3>
                    <p className="text-sm text-[#f2f2f2]/65 leading-relaxed">
                      {alert.message}
                    </p>

                    {alert.status === 'ACKNOWLEDGED' && (
                      <p className="font-mono text-[11px] text-[#d4ff00] pt-1">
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
                        className="inline-flex items-center gap-1.5 h-9 px-4 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Acknowledge
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] font-bold text-[#f2f2f2]/45 uppercase tracking-wider">
                        ACKNOWLEDGED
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
        <section className="xl:col-span-5 bg-[#141416] border border-[#f2f2f2]/10 p-6 space-y-4">
          <div className="pb-4 border-b border-[#f2f2f2]/10 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#f2f2f2]">
                Log Maintenance Intervention
              </h2>
              <p className="text-xs text-[#f2f2f2]/60 mt-1">
                Signed in as {currentUser.name} ({currentUser.role})
              </p>
            </div>
            <Wrench className="w-4 h-4 text-[#d4ff00]" aria-hidden="true" />
          </div>

          {!permissions.canLogMaintenance && (
            <div className="flex items-start gap-2.5 bg-[#1a1a1c] border border-[#f2f2f2]/15 text-[#f2f2f2]/70 text-xs p-3.5">
              <Lock className="w-4 h-4 text-[#f2f2f2]/45 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Switch role to <strong className="text-[#f2f2f2]">Technician</strong> or{' '}
                <strong className="text-[#f2f2f2]">Administrator</strong> in the sidebar to record field maintenance interventions.
              </span>
            </div>
          )}

          {maintError && (
            <div
              role="alert"
              className="bg-[#ff4444]/10 border border-[#ff4444]/40 text-[#ff8888] text-xs font-mono px-3.5 py-2.5"
            >
              {maintError}
            </div>
          )}

          {maintSuccess && (
            <div
              role="status"
              className="bg-[#d4ff00]/10 border border-[#d4ff00]/40 text-[#d4ff00] text-xs font-mono px-3.5 py-2.5"
            >
              {maintSuccess}
            </div>
          )}

          <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
            <div>
              <label htmlFor="maint-device" className="label-mono block mb-1.5">
                Device
              </label>
              <select
                id="maint-device"
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                disabled={!permissions.canLogMaintenance}
                className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] disabled:opacity-45"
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
                <label htmlFor="maint-date" className="label-mono block mb-1.5">
                  Work Date
                </label>
                <input
                  id="maint-date"
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  disabled={!permissions.canLogMaintenance}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] disabled:opacity-45"
                />
              </div>

              <div>
                <label htmlFor="maint-status" className="label-mono block mb-1.5">
                  Status
                </label>
                <select
                  id="maint-status"
                  value={workStatus}
                  onChange={(e) => setWorkStatus(e.target.value as MaintenanceStatus)}
                  disabled={!permissions.canLogMaintenance}
                  className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] disabled:opacity-45"
                >
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Scheduled">Scheduled</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="maint-desc" className="label-mono block mb-1.5">
                Repair / Inspection Notes
              </label>
              <textarea
                id="maint-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!permissions.canLogMaintenance}
                placeholder="Describe inspection findings, replaced parts, or calibration checks..."
                className="w-full px-3 py-2 text-sm bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] placeholder:text-[#f2f2f2]/35 disabled:opacity-45"
              />
            </div>

            <button
              type="submit"
              disabled={!permissions.canLogMaintenance}
              className="w-full h-10 px-4 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] disabled:bg-[#f2f2f2]/15 disabled:text-[#f2f2f2]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Save Maintenance Record
            </button>
          </form>
        </section>

        <section className="xl:col-span-7 bg-[#141416] border border-[#f2f2f2]/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#f2f2f2]/10 flex items-baseline justify-between">
            <h2 className="text-base font-bold text-[#f2f2f2]">
              Maintenance History Logbook
            </h2>
            <span className="label-mono tabular-nums">
              {maintenanceLogs.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/[0.02] border-b border-[#f2f2f2]/10 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#f2f2f2]/60">
                  <th className="py-3.5 px-6 font-normal">Work Date</th>
                  <th className="py-3.5 px-4 font-normal">Device</th>
                  <th className="py-3.5 px-4 font-normal">Technician</th>
                  <th className="py-3.5 px-4 font-normal">Status</th>
                  <th className="py-3.5 px-6 font-normal">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f2f2]/10 text-xs">
                {maintenanceLogs.map((log) => (
                  <tr key={log.maintenanceId} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-6 font-mono text-[#f2f2f2]/80 whitespace-nowrap tabular-nums">
                      {log.workDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#f2f2f2] whitespace-nowrap">
                      {getDeviceLabel(log.deviceId)}
                    </td>
                    <td className="py-3.5 px-4 text-[#f2f2f2]/75 whitespace-nowrap">
                      {log.technicianName}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold">
                      <span
                        className={
                          log.status === 'Completed'
                            ? 'text-[#d4ff00]'
                            : log.status === 'In Progress'
                              ? 'text-[#f59e0b]'
                              : 'text-[#f2f2f2]/60'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-[#f2f2f2]/70 leading-relaxed min-w-[220px]">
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
