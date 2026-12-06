import { useState } from 'react';
import { Lock, Plus, Send } from 'lucide-react';
import type {
  Device,
  DeviceType,
  Reading,
  Site,
  TelemetryPayload,
  UserRole,
  ValidationResult,
} from '../types/solar';
import { getRolePermissions } from '../lib/solarEngine';

interface DevicesSitesViewProps {
  sites: Site[];
  activeSiteId: string;
  devices: Device[];
  readings: Reading[];
  currentUserRole: UserRole;
  onSelectSite: (siteId: string) => void;
  onRegisterDevice: (device: Omit<Device, 'deviceId' | 'apiToken' | 'lastHeartbeatUtc'>) => {
    ok: boolean;
    error?: string;
  };
  onSubmitTelemetry: (payload: TelemetryPayload) => ValidationResult;
}

const DEVICE_TYPES: DeviceType[] = [
  'PV String Inverter',
  'LFP Battery Bank',
  'Smart Energy Meter',
  'Irradiance & Temp Sensor',
];

export function DevicesSitesView({
  sites,
  activeSiteId,
  devices,
  readings,
  currentUserRole,
  onSelectSite,
  onRegisterDevice,
  onSubmitTelemetry,
}: DevicesSitesViewProps) {
  const permissions = getRolePermissions(currentUserRole);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Device form state
  const [newSiteId, setNewSiteId] = useState(activeSiteId);
  const [newDeviceType, setNewDeviceType] = useState<DeviceType>('PV String Inverter');
  const [newSerialNo, setNewSerialNo] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newRatedKw, setNewRatedKw] = useState('100');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Telemetry Validation Testbench state
  const siteDevices = devices.filter((d) => d.siteId === activeSiteId);
  const defaultTestDevice = siteDevices[0] ?? devices[0];
  const [testDeviceId, setTestDeviceId] = useState(defaultTestDevice?.deviceId ?? '');
  const [testToken, setTestToken] = useState(defaultTestDevice?.apiToken ?? '');
  const [testVoltage, setTestVoltage] = useState('690.5');
  const [testCurrent, setTestCurrent] = useState('135.2');
  const [testPower, setTestPower] = useState('93.4');
  const [testEnergy, setTestEnergy] = useState('675.0');
  const [testTemp, setTestTemp] = useState('44.0');
  const [testTimestamp, setTestTimestamp] = useState(() =>
    new Date().toISOString().slice(0, 19) + 'Z'
  );
  const [lastValidation, setLastValidation] = useState<ValidationResult | null>(null);

  const filteredDevices = devices.filter((d) => {
    if (d.siteId !== activeSiteId) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.serialNo.toLowerCase().includes(q) ||
      d.manufacturer.toLowerCase().includes(q) ||
      d.deviceType.toLowerCase().includes(q) ||
      d.model.toLowerCase().includes(q)
    );
  });

  function getLatestReadingFor(deviceId: string): Reading | undefined {
    return readings.find((r) => r.deviceId === deviceId);
  }

  function handleSelectTestDevice(id: string) {
    setTestDeviceId(id);
    const dev = devices.find((d) => d.deviceId === id);
    if (dev) {
      setTestToken(dev.apiToken);
    }
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!permissions.canRegisterDevices) {
      setFormError('Access denied (HTTP 403): Only Administrators can register new devices.');
      return;
    }

    if (!newSerialNo.trim() || !newManufacturer.trim() || !newModel.trim()) {
      setFormError('Serial number, manufacturer, and model are required.');
      return;
    }

    const parsedKw = Number(newRatedKw);
    if (Number.isNaN(parsedKw) || parsedKw < 0) {
      setFormError('Rated power must be a valid non-negative number.');
      return;
    }

    const result = onRegisterDevice({
      siteId: newSiteId,
      deviceType: newDeviceType,
      serialNo: newSerialNo.trim().toUpperCase(),
      manufacturer: newManufacturer.trim(),
      model: newModel.trim(),
      ratedPowerKw: parsedKw,
      status: 'Online',
    });

    if (!result.ok) {
      setFormError(result.error ?? 'Failed to register device.');
      return;
    }

    setFormSuccess(`Registered ${newSerialNo.trim().toUpperCase()} with generated API credentials.`);
    setNewSerialNo('');
    setNewManufacturer('');
    setNewModel('');
    setShowAddForm(false);
  }

  function handleTelemetrySubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = onSubmitTelemetry({
      deviceId: testDeviceId,
      apiToken: testToken.trim(),
      voltage: Number(testVoltage),
      current: Number(testCurrent),
      power: Number(testPower),
      energy: Number(testEnergy),
      temperature: Number(testTemp),
      recordedAt: testTimestamp.trim(),
    });
    setLastValidation(res);
  }

  function applyTestPreset(preset: 'valid' | 'bad_token' | 'out_of_range' | 'low_output') {
    const dev = devices.find((d) => d.deviceId === testDeviceId) ?? defaultTestDevice;
    if (!dev) return;
    setTestTimestamp(new Date().toISOString().slice(0, 19) + 'Z');
    if (preset === 'valid') {
      setTestToken(dev.apiToken);
      setTestVoltage('694.2');
      setTestCurrent('142.0');
      setTestPower('98.5');
      setTestEnergy('690.4');
      setTestTemp('43.5');
    } else if (preset === 'bad_token') {
      setTestToken('tok_invalid_unregistered');
      setTestVoltage('694.2');
      setTestCurrent('142.0');
      setTestPower('98.5');
      setTestEnergy('690.4');
      setTestTemp('43.5');
    } else if (preset === 'out_of_range') {
      setTestToken(dev.apiToken);
      setTestVoltage('2150.0');
      setTestCurrent('142.0');
      setTestPower('-18.5');
      setTestEnergy('690.4');
      setTestTemp('43.5');
    } else if (preset === 'low_output') {
      setTestToken(dev.apiToken);
      setTestVoltage('618.0');
      setTestCurrent('24.0');
      setTestPower('14.8');
      setTestEnergy('704.2');
      setTestTemp('45.1');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Admin Action */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-[1.02] text-[#f2f2f2]">
            Solar Sites &amp; Field Device Registry
          </h1>
          <p className="text-sm text-[#f2f2f2]/60 mt-2">
            Master hardware records, electrical telemetry parameters, and gateway packet validation
          </p>
        </div>

        {permissions.canRegisterDevices ? (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError(null);
              setFormSuccess(null);
              setNewSiteId(activeSiteId);
            }}
            className="inline-flex items-center gap-2 h-10 px-5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {showAddForm ? 'Close Form' : 'Register Device'}
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 font-mono text-[11px] text-[#f2f2f2]/60 border border-[#f2f2f2]/15 bg-[#141416] px-3.5 py-2.5">
            <Lock className="w-3.5 h-3.5 text-[#f2f2f2]/45" aria-hidden="true" />
            <span>Administrator role required to register devices</span>
          </div>
        )}
      </div>

      {formSuccess && (
        <div
          role="status"
          className="bg-[#d4ff00]/10 border border-[#d4ff00]/40 text-[#d4ff00] text-xs font-mono px-4 py-3"
        >
          {formSuccess}
        </div>
      )}

      {/* Administrator Device Registration Form */}
      {showAddForm && permissions.canRegisterDevices && (
        <form
          onSubmit={handleRegisterSubmit}
          className="bg-[#141416] border border-[#f2f2f2]/15 p-6 space-y-5"
        >
          <div className="pb-4 border-b border-[#f2f2f2]/10">
            <h2 className="text-base font-bold text-[#f2f2f2]">
              Register New Field Device
            </h2>
            <p className="text-xs text-[#f2f2f2]/60 mt-1">
              Enforces unique serial_no constraint and automatically provisions a gateway API token
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="bg-[#ff4444]/10 border border-[#ff4444]/40 text-[#ff8888] text-xs font-mono px-3.5 py-2.5"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="reg-site" className="label-mono block mb-2">
                Solar Site
              </label>
              <select
                id="reg-site"
                value={newSiteId}
                onChange={(e) => setNewSiteId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              >
                {sites.map((s) => (
                  <option key={s.siteId} value={s.siteId}>
                    {s.siteName} ({s.location})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-type" className="label-mono block mb-2">
                Device Type
              </label>
              <select
                id="reg-type"
                value={newDeviceType}
                onChange={(e) => setNewDeviceType(e.target.value as DeviceType)}
                className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              >
                {DEVICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-serial" className="label-mono block mb-2">
                Serial Number (Unique)
              </label>
              <input
                id="reg-serial"
                type="text"
                value={newSerialNo}
                onChange={(e) => setNewSerialNo(e.target.value)}
                placeholder="e.g. INV-HV-250A-03"
                className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              />
            </div>

            <div>
              <label htmlFor="reg-manufacturer" className="label-mono block mb-2">
                Manufacturer
              </label>
              <input
                id="reg-manufacturer"
                type="text"
                value={newManufacturer}
                onChange={(e) => setNewManufacturer(e.target.value)}
                placeholder="e.g. SMA Solar"
                className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              />
            </div>

            <div>
              <label htmlFor="reg-model" className="label-mono block mb-2">
                Model
              </label>
              <input
                id="reg-model"
                type="text"
                value={newModel}
                onChange={(e) => setNewModel(e.target.value)}
                placeholder="e.g. Sunny Tripower 125kW"
                className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              />
            </div>

            <div>
              <label htmlFor="reg-rated-kw" className="label-mono block mb-2">
                Rated Power (kW)
              </label>
              <input
                id="reg-rated-kw"
                type="number"
                min={0}
                step={1}
                value={newRatedKw}
                onChange={(e) => setNewRatedKw(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#f2f2f2] border border-[#f2f2f2]/35 hover:border-[#f2f2f2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] cursor-pointer"
            >
              Save Device
            </button>
          </div>
        </form>
      )}

      {/* Site Selector Strip */}
      <section
        aria-label="Registered solar plant sites"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        {sites.map((site) => {
          const isSelected = site.siteId === activeSiteId;
          const count = devices.filter((d) => d.siteId === site.siteId).length;
          return (
            <button
              key={site.siteId}
              type="button"
              onClick={() => onSelectSite(site.siteId)}
              className={`text-left p-5 border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1a1a1c] border-[#d4ff00]'
                  : 'bg-[#141416] border-[#f2f2f2]/10 hover:border-[#f2f2f2]/30'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[#f2f2f2]">
                  {site.siteName}
                </h2>
                <span className="font-mono text-xs text-[#d4ff00] font-bold tabular-nums">
                  {site.capacityKw} kW
                </span>
              </div>
              <p className="text-xs text-[#f2f2f2]/60 mt-1.5">
                {site.location} · {site.batteryCapacityKwh} kWh Battery · {count} devices
              </p>
              <p className="text-[11px] text-[#f2f2f2]/45 mt-1.5 font-mono tabular-nums">
                Commissioned {site.installationDate} · {site.gridEmissionFactorKgPerKwh} kg CO₂/kWh
              </p>
            </button>
          );
        })}
      </section>

      {/* Devices Table */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f2f2f2]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#f2f2f2]">
              Registered Hardware Telemetry
            </h2>
            <p className="label-mono mt-1">
              {filteredDevices.length} devices at selected site
            </p>
          </div>
          <div className="w-full sm:w-64">
            <label htmlFor="device-search" className="sr-only">
              Search devices
            </label>
            <input
              id="device-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by serial, model, type..."
              className="w-full px-3 py-2 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2] placeholder:text-[#f2f2f2]/35 focus:outline-none focus:border-[#d4ff00]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-[#f2f2f2]/10 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#f2f2f2]/60">
                <th className="py-3.5 px-6 font-normal">Serial No / Model</th>
                <th className="py-3.5 px-4 font-normal">Type</th>
                <th className="py-3.5 px-4 font-normal">Status</th>
                <th className="py-3.5 px-4 text-right font-normal">Voltage (V)</th>
                <th className="py-3.5 px-4 text-right font-normal">Current (A)</th>
                <th className="py-3.5 px-4 text-right font-normal">Power (kW)</th>
                <th className="py-3.5 px-6 text-right font-normal">Temp (°C)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f2f2]/10 text-xs">
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-[#f2f2f2]/50">
                    No devices match the current filter.
                  </td>
                </tr>
              ) : (
                filteredDevices.map((dev) => {
                  const reading = getLatestReadingFor(dev.deviceId);
                  const statusColor =
                    dev.status === 'Online'
                      ? 'text-[#22c55e]'
                      : dev.status === 'Warning'
                        ? 'text-[#f59e0b]'
                        : 'text-[#ff4444]';
                  const statusGlyph =
                    dev.status === 'Online'
                      ? '●'
                      : dev.status === 'Warning'
                        ? '▲'
                        : '✖';

                  return (
                    <tr key={dev.deviceId} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="font-mono font-bold text-[#f2f2f2]">
                          {dev.serialNo}
                        </div>
                        <div className="text-[#f2f2f2]/55 mt-0.5">
                          {dev.manufacturer} · {dev.model}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#f2f2f2]/80">
                        {dev.deviceType}
                      </td>
                      <td className={`py-3.5 px-4 font-mono font-bold ${statusColor}`}>
                        {statusGlyph} {dev.status}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#f2f2f2]/85 tabular-nums">
                        {reading ? reading.voltage.toFixed(1) : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#f2f2f2]/85 tabular-nums">
                        {reading ? reading.current.toFixed(1) : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#d4ff00] tabular-nums">
                        {reading ? reading.power.toFixed(1) : '—'}
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono text-[#f2f2f2]/85 tabular-nums">
                        {reading ? `${reading.temperature.toFixed(1)}°C` : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Telemetry Ingestion & Validation Pipeline Simulator (TC-01..TC-06) */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#f2f2f2]/10">
          <div>
            <h2 className="text-base font-bold text-[#f2f2f2]">
              IoT Gateway Telemetry Ingestion Simulator
            </h2>
            <p className="text-xs text-[#f2f2f2]/60 mt-1">
              Exercises token authentication, physical range bounds, composite deduplication, and low-output alert rules
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'valid', label: 'Valid Packet' },
                { id: 'out_of_range', label: 'Out-of-Range' },
                { id: 'bad_token', label: 'Invalid Token' },
                { id: 'low_output', label: 'Trigger Low-Output Alert' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTestPreset(preset.id)}
                className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] border border-[#f2f2f2]/25 bg-transparent hover:border-[#d4ff00] hover:text-[#d4ff00] text-[#f2f2f2]/85 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTelemetrySubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="sim-dev" className="label-mono block mb-1.5">
              Target Device
            </label>
            <select
              id="sim-dev"
              value={testDeviceId}
              onChange={(e) => handleSelectTestDevice(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            >
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.serialNo} ({d.deviceType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sim-token" className="label-mono block mb-1.5">
              Device API Token
            </label>
            <input
              id="sim-token"
              type="text"
              value={testToken}
              onChange={(e) => setTestToken(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div>
            <label htmlFor="sim-voltage" className="label-mono block mb-1.5">
              Voltage (V)
            </label>
            <input
              id="sim-voltage"
              type="number"
              step="0.1"
              value={testVoltage}
              onChange={(e) => setTestVoltage(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div>
            <label htmlFor="sim-power" className="label-mono block mb-1.5">
              Active Power (kW)
            </label>
            <input
              id="sim-power"
              type="number"
              step="0.1"
              value={testPower}
              onChange={(e) => setTestPower(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div>
            <label htmlFor="sim-current" className="label-mono block mb-1.5">
              Current (A)
            </label>
            <input
              id="sim-current"
              type="number"
              step="0.1"
              value={testCurrent}
              onChange={(e) => setTestCurrent(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div>
            <label htmlFor="sim-temp" className="label-mono block mb-1.5">
              Temperature (°C)
            </label>
            <input
              id="sim-temp"
              type="number"
              step="0.1"
              value={testTemp}
              onChange={(e) => setTestTemp(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div>
            <label htmlFor="sim-ts" className="label-mono block mb-1.5">
              Recorded At (UTC)
            </label>
            <input
              id="sim-ts"
              type="text"
              value={testTimestamp}
              onChange={(e) => setTestTimestamp(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/15 rounded-[4px] text-[#f2f2f2]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full h-[38px] inline-flex items-center justify-center gap-2 px-4 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              Ingest Telemetry
            </button>
          </div>
        </form>

        {lastValidation && (
          <div
            role="status"
            data-testid="telemetry-validation-result"
            className={`text-xs px-4 py-3 border font-mono ${
              lastValidation.valid
                ? 'bg-[#d4ff00]/10 border-[#d4ff00]/40 text-[#d4ff00]'
                : lastValidation.code === 'DUPLICATE_IDEMPOTENT'
                  ? 'bg-[#f59e0b]/10 border-[#f59e0b]/40 text-[#fbbf24]'
                  : 'bg-[#ff4444]/10 border-[#ff4444]/40 text-[#ff8888]'
            }`}
          >
            [HTTP {lastValidation.httpStatus} · {lastValidation.code}] {lastValidation.message}
          </div>
        )}
      </section>
    </div>
  );
}
