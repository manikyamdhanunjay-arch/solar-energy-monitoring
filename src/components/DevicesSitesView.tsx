import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
import { SITE_MEDIA } from '../lib/siteMedia';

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
  const [testTimestamp, setTestTimestamp] = useState(
    () => new Date().toISOString().slice(0, 19) + 'Z'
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

    setFormSuccess(
      `Registered ${newSerialNo.trim().toUpperCase()} with generated API credentials.`
    );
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

  const inputClass =
    'w-full h-10 px-3.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:bg-white focus:border-[#007AFF] transition-colors';

  return (
    <div className="space-y-6">
      {/* Toolbar & Admin Registration Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A]">
            Registered Solar Plants
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Select an active array to inspect connected inverters, LFP storage racks, and smart meters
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
            className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] shadow-[0_6px_20px_rgba(0,122,255,0.28)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus
              className={`w-4 h-4 transition-transform duration-200 ${showAddForm ? 'rotate-45' : ''}`}
              aria-hidden="true"
            />
            {showAddForm ? 'Close Form' : 'Register Device'}
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 border border-slate-200 bg-white rounded-full px-4 py-2">
            <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Administrator role required to register devices</span>
          </div>
        )}
      </div>

      <AnimatePresence>
        {formSuccess && (
          <motion.div
            key="reg-success"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono px-4 py-3 rounded-2xl"
          >
            {formSuccess}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Administrator Device Registration Form */}
      <AnimatePresence>
        {showAddForm && permissions.canRegisterDevices && (
          <motion.form
            key="register-device-form"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleRegisterSubmit}
            className="surface-card p-6 sm:p-7 space-y-5"
          >
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0F172A]">
                Register New Field Device
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Enforces unique serial number constraint and automatically provisions a gateway API token
              </p>
            </div>

            {formError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono px-4 py-2.5 rounded-xl"
              >
                {formError}
              </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="reg-site" className="label-kicker block mb-1.5">
                  Solar Site
                </label>
                <select
                  id="reg-site"
                  value={newSiteId}
                  onChange={(e) => setNewSiteId(e.target.value)}
                  className={inputClass}
                >
                  {sites.map((s) => (
                    <option key={s.siteId} value={s.siteId}>
                      {s.siteName} ({s.location})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-type" className="label-kicker block mb-1.5">
                  Device Type
                </label>
                <select
                  id="reg-type"
                  value={newDeviceType}
                  onChange={(e) => setNewDeviceType(e.target.value as DeviceType)}
                  className={inputClass}
                >
                  {DEVICE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-serial" className="label-kicker block mb-1.5">
                  Serial Number (Unique)
                </label>
                <input
                  id="reg-serial"
                  type="text"
                  value={newSerialNo}
                  onChange={(e) => setNewSerialNo(e.target.value)}
                  placeholder="e.g. INV-HV-250A-03"
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="reg-manufacturer" className="label-kicker block mb-1.5">
                  Manufacturer
                </label>
                <input
                  id="reg-manufacturer"
                  type="text"
                  value={newManufacturer}
                  onChange={(e) => setNewManufacturer(e.target.value)}
                  placeholder="e.g. SMA Solar"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-model" className="label-kicker block mb-1.5">
                  Model
                </label>
                <input
                  id="reg-model"
                  type="text"
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  placeholder="e.g. Sunny Tripower 125kW"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="reg-rated-kw" className="label-kicker block mb-1.5">
                  Rated Power (kW)
                </label>
                <input
                  id="reg-rated-kw"
                  type="number"
                  min={0}
                  step={1}
                  value={newRatedKw}
                  onChange={(e) => setNewRatedKw(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] transition-all cursor-pointer"
              >
                Save Device
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Photographic Site Selector Cards (Wayfare Editorial Grid) */}
      <section
        aria-label="Registered solar plant sites"
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
      >
        {sites.map((site) => {
          const isSelected = site.siteId === activeSiteId;
          const count = devices.filter((d) => d.siteId === site.siteId).length;
          const siteMedia = SITE_MEDIA[site.siteId] ?? SITE_MEDIA['SITE-A'];
          return (
            <button
              key={site.siteId}
              type="button"
              onClick={() => onSelectSite(site.siteId)}
              className={`group text-left rounded-[22px] overflow-hidden bg-white transition-all duration-200 active:scale-[0.99] cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-[#007AFF] shadow-[0_14px_34px_-12px_rgba(0,122,255,0.22)]'
                  : 'border border-slate-200/80 hover:shadow-[0_14px_30px_-12px_rgba(15,23,42,0.1)]'
              }`}
            >
              <div className="relative h-36 w-full overflow-hidden">
                <img
                  src={siteMedia.imageUrl}
                  alt={site.siteName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <span className="absolute bottom-3 left-4 font-mono text-xs font-bold text-white tabular-nums">
                  {site.capacityKw} kW PV · {site.batteryCapacityKwh} kWh LFP
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[15px] font-bold text-[#0F172A]">
                    {site.siteName}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#007AFF] tabular-nums">
                    {count} devices
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {site.location} · Commissioned {site.installationDate}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Devices Table */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-bold text-[#0F172A]">
              Registered Hardware Telemetry
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredDevices.length} connected field devices at selected site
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
              className="w-full h-9 px-3.5 text-xs bg-slate-50 border border-slate-200 rounded-full text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#007AFF]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3.5 px-6">Serial No / Model</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Voltage (V)</th>
                <th className="py-3.5 px-4 text-right">Current (A)</th>
                <th className="py-3.5 px-4 text-right">Power (kW)</th>
                <th className="py-3.5 px-6 text-right">Temp (°C)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-400">
                    No devices match the current filter.
                  </td>
                </tr>
              ) : (
                filteredDevices.map((dev) => {
                  const reading = getLatestReadingFor(dev.deviceId);
                  const statusColor =
                    dev.status === 'Online'
                      ? 'text-[#059669]'
                      : dev.status === 'Warning'
                        ? 'text-[#D97706]'
                        : 'text-[#E11D48]';
                  const statusGlyph =
                    dev.status === 'Online'
                      ? '●'
                      : dev.status === 'Warning'
                        ? '▲'
                        : '✖';

                  return (
                    <tr key={dev.deviceId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-mono font-bold text-[#0F172A]">
                          {dev.serialNo}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {dev.manufacturer} · {dev.model}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-700">{dev.deviceType}</td>
                      <td className={`py-4 px-4 font-mono font-semibold ${statusColor}`}>
                        {statusGlyph} {dev.status}
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-slate-700 tabular-nums">
                        {reading ? reading.voltage.toFixed(1) : '—'}
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-slate-700 tabular-nums">
                        {reading ? reading.current.toFixed(1) : '—'}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-[#007AFF] tabular-nums">
                        {reading ? reading.power.toFixed(1) : '—'}
                      </td>
                      <td className="py-4 px-6 text-right font-mono text-slate-700 tabular-nums">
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

      {/* Telemetry Ingestion & Validation Pipeline Simulator */}
      <section className="surface-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-[17px] font-bold text-[#0F172A]">
              IoT Gateway Telemetry Ingestion Simulator
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Test token authentication, physical range bounds, composite deduplication, and low-output alert rules
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'valid', label: 'Valid Packet' },
                { id: 'out_of_range', label: 'Out-of-Range' },
                { id: 'bad_token', label: 'Invalid Token' },
                { id: 'low_output', label: 'Low-Output Alert' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTestPreset(preset.id)}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-slate-200 bg-white hover:border-[#007AFF] hover:text-[#007AFF] text-slate-700 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleTelemetrySubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="sim-dev" className="label-kicker block mb-1.5">
              Target Device
            </label>
            <select
              id="sim-dev"
              value={testDeviceId}
              onChange={(e) => handleSelectTestDevice(e.target.value)}
              className={`${inputClass} font-mono`}
            >
              {devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.serialNo} ({d.deviceType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sim-token" className="label-kicker block mb-1.5">
              Device API Token
            </label>
            <input
              id="sim-token"
              type="text"
              value={testToken}
              onChange={(e) => setTestToken(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sim-voltage" className="label-kicker block mb-1.5">
              Voltage (V)
            </label>
            <input
              id="sim-voltage"
              type="number"
              step="0.1"
              value={testVoltage}
              onChange={(e) => setTestVoltage(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sim-power" className="label-kicker block mb-1.5">
              Active Power (kW)
            </label>
            <input
              id="sim-power"
              type="number"
              step="0.1"
              value={testPower}
              onChange={(e) => setTestPower(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sim-current" className="label-kicker block mb-1.5">
              Current (A)
            </label>
            <input
              id="sim-current"
              type="number"
              step="0.1"
              value={testCurrent}
              onChange={(e) => setTestCurrent(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sim-temp" className="label-kicker block mb-1.5">
              Temperature (°C)
            </label>
            <input
              id="sim-temp"
              type="number"
              step="0.1"
              value={testTemp}
              onChange={(e) => setTestTemp(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sim-ts" className="label-kicker block mb-1.5">
              Recorded At (UTC)
            </label>
            <input
              id="sim-ts"
              type="text"
              value={testTimestamp}
              onChange={(e) => setTestTimestamp(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] shadow-[0_6px_18px_rgba(0,122,255,0.28)] transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              Ingest Telemetry
            </button>
          </div>
        </form>

        <AnimatePresence mode="wait">
          {lastValidation && (
            <motion.div
              key={`${lastValidation.httpStatus}-${lastValidation.code}-${lastValidation.message}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              role="status"
              data-testid="telemetry-validation-result"
              className={`text-xs px-4 py-3 border rounded-2xl font-mono ${
                lastValidation.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : lastValidation.code === 'DUPLICATE_IDEMPOTENT'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              [HTTP {lastValidation.httpStatus} · {lastValidation.code}] {lastValidation.message}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
