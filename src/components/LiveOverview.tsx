import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  BatteryTelemetry,
  CarbonMetrics,
  HourlyPoint,
  PowerFlowSnapshot,
  Site,
} from '../types/solar';
import { AnimatedNumber } from './AnimatedNumber';
import { BatteryStatusPanel } from './BatteryStatusPanel';
import { CarbonFootprintPanel } from './CarbonFootprintPanel';
import { PowerFlowDiagram } from './PowerFlowDiagram';

interface LiveOverviewProps {
  site: Site;
  snapshot: PowerFlowSnapshot;
  battery: BatteryTelemetry;
  carbon: CarbonMetrics;
  hourlySeries: HourlyPoint[];
  hourOfDay: number;
  cloudCoverPct: number;
  isLiveStreaming: boolean;
  onHourChange: (hour: number) => void;
  onCloudCoverChange: (pct: number) => void;
  onToggleLive: () => void;
  onResetSimulation: () => void;
}

function formatHourLabel(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function LiveOverview({
  site,
  snapshot,
  battery,
  carbon,
  hourlySeries,
  hourOfDay,
  cloudCoverPct,
  isLiveStreaming,
  onHourChange,
  onCloudCoverChange,
  onToggleLive,
  onResetSimulation,
}: LiveOverviewProps) {
  const currentHourSlot = `${String(Math.floor(hourOfDay)).padStart(2, '0')}:00`;
  const capacityRatioPct = snapshot.capacityFactorPct;

  return (
    <div className="space-y-6">
      {/* Section Header + Compact Daylight Simulation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F172A]">
            Real-Time Plant Telemetry
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {site.siteName} · {site.location} · Live inverter, storage &amp; carbon stream
          </p>
        </div>

        <section
          aria-label="Live telemetry simulator controls"
          className="flex flex-wrap items-center gap-4 bg-white border border-slate-200/80 rounded-full px-5 py-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center gap-2.5">
            <label htmlFor="sim-hour" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Solar Time
            </label>
            <input
              id="sim-hour"
              type="range"
              min={0}
              max={23.5}
              step={0.5}
              value={hourOfDay}
              onChange={(e) => onHourChange(Number(e.target.value))}
              className="solar-slider w-24 sm:w-28"
            />
            <span className="font-mono text-xs font-semibold text-[#007AFF] tabular-nums w-11">
              {formatHourLabel(hourOfDay)}
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />

          <div className="flex items-center gap-2.5">
            <label htmlFor="sim-cloud" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Cloud
            </label>
            <input
              id="sim-cloud"
              type="range"
              min={0}
              max={85}
              step={5}
              value={cloudCoverPct}
              onChange={(e) => onCloudCoverChange(Number(e.target.value))}
              className="solar-slider w-20 sm:w-24"
            />
            <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums w-9">
              {cloudCoverPct}%
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-200" aria-hidden="true" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLive}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                isLiveStreaming
                  ? 'bg-[#007AFF] text-white hover:bg-[#0066D6] shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {isLiveStreaming ? (
                <>
                  <Pause className="w-3 h-3" aria-hidden="true" />
                  Live
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" aria-hidden="true" />
                  Paused
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetSimulation}
              title="Reset to 12:30 clear sky"
              aria-label="Reset Noon"
              className="w-8 h-8 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300 active:scale-[0.96] flex items-center justify-center transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* 4-Column Airy Daylight KPI Strip */}
      <section
        aria-label="Key real-time plant metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* Real-Time Solar Generation */}
        <div className="surface-card p-6 transition-all duration-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between gap-2">
            <span className="label-kicker">Real-Time Generation</span>
            <span className="font-mono text-xs font-semibold text-[#D97706] tabular-nums">
              {capacityRatioPct.toFixed(1)}% cap
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={snapshot.solarGenerationKw}
              decimals={1}
              data-testid="kpi-live-power"
              className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[#0F172A] leading-none"
            />
            <span className="font-mono text-xs font-medium text-slate-400">kW</span>
          </div>
          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            {snapshot.irradianceWm2.toFixed(0)} W/m² · {snapshot.moduleTempC.toFixed(1)}°C PV
          </p>
        </div>

        {/* Daily Solar Yield */}
        <div className="surface-card p-6 transition-all duration-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between gap-2">
            <span className="label-kicker">Daily Solar Yield</span>
            <span className="font-mono text-xs font-semibold text-[#007AFF] tabular-nums">
              {snapshot.inverterEfficiencyPct.toFixed(1)}% eff
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={snapshot.dailyYieldKwh}
              decimals={1}
              locale
              data-testid="kpi-daily-yield"
              className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[#0F172A] leading-none"
            />
            <span className="font-mono text-xs font-medium text-slate-400">kWh</span>
          </div>
          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            Load {snapshot.loadDemandKw.toFixed(1)} kW · Grid{' '}
            {snapshot.gridExportKw >= 0
              ? `+${snapshot.gridExportKw.toFixed(1)}`
              : snapshot.gridExportKw.toFixed(1)}{' '}
            kW
          </p>
        </div>

        {/* Battery State of Charge */}
        <div className="surface-card p-6 transition-all duration-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between gap-2">
            <span className="label-kicker">Battery Reserve</span>
            <span
              className={`font-mono text-xs font-semibold ${
                battery.mode === 'Charging'
                  ? 'text-[#059669]'
                  : battery.mode === 'Discharging'
                    ? 'text-[#D97706]'
                    : 'text-[#007AFF]'
              }`}
            >
              {battery.mode}
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <AnimatedNumber
              value={battery.socPercent}
              decimals={1}
              data-testid="kpi-battery-soc"
              className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[#0F172A] leading-none"
            />
            <span className="font-mono text-xs font-medium text-slate-400">%</span>
          </div>
          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            {battery.storedEnergyKwh.toFixed(0)} kWh stored · {battery.estimatedBackupHours.toFixed(1)}h backup
          </p>
        </div>

        {/* Carbon Footprint Avoided */}
        <div className="surface-card p-6 transition-all duration-200 hover:shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)]">
          <div className="flex items-center justify-between gap-2">
            <span className="label-kicker">CO₂ Avoided Today</span>
            <span className="font-mono text-xs font-semibold text-[#059669] tabular-nums">
              {carbon.co2AvoidedLifetimeTonnes.toFixed(1)} t total
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={carbon.co2AvoidedTodayKg}
              decimals={1}
              data-testid="kpi-carbon-today"
              className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[#059669] leading-none"
            />
            <span className="font-mono text-xs font-medium text-slate-400">kg</span>
          </div>
          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            {carbon.equivalentTreesPlanted.toLocaleString('en-US')} trees ·{' '}
            {carbon.homesPoweredDaily.toFixed(1)} homes
          </p>
        </div>
      </section>

      {/* Primary Row: 24-Hour Power Curve + Live Energy Flow */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="24-hour power generation and battery curve"
          className="xl:col-span-7 surface-card p-6 sm:p-7 flex flex-col justify-between gap-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
                24-Hour Power &amp; Battery Curve
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Active PV output (kW), site load demand (kW), and LFP state of charge (%)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[2.5px] rounded-full bg-[#F59E0B]" aria-hidden="true" />
                PV Output
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[2.5px] rounded-full bg-[#007AFF]" aria-hidden="true" />
                Site Load
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[2.5px] rounded-full bg-[#10B981]" aria-hidden="true" />
                Battery SOC
              </span>
            </div>
          </div>

          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={hourlySeries}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="solarDaylightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  yAxisId="power"
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kW"
                />
                <YAxis
                  yAxisId="soc"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fontSize: 10.5, fill: '#059669' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '14px',
                    boxShadow: '0 10px 28px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                    color: '#0F172A',
                  }}
                />
                <ReferenceLine
                  yAxisId="power"
                  x={currentHourSlot}
                  stroke="#007AFF"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  label={{
                    value: 'NOW',
                    position: 'top',
                    fill: '#007AFF',
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                />
                <Area
                  yAxisId="power"
                  type="monotone"
                  dataKey="solarKw"
                  name="Solar PV (kW)"
                  stroke="#D97706"
                  strokeWidth={2.4}
                  fill="url(#solarDaylightFill)"
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="power"
                  type="monotone"
                  dataKey="loadKw"
                  name="Site Load (kW)"
                  stroke="#007AFF"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="soc"
                  type="monotone"
                  dataKey="batterySocPct"
                  name="Battery SOC (%)"
                  stroke="#10B981"
                  strokeWidth={2.2}
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="xl:col-span-5 flex flex-col">
          <PowerFlowDiagram snapshot={snapshot} battery={battery} site={site} />
        </div>
      </div>

      {/* Secondary Row: Battery Storage + Carbon Footprint */}
      <div
        id="battery-carbon-section"
        className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch scroll-mt-6"
      >
        <div className="xl:col-span-6 flex flex-col">
          <BatteryStatusPanel battery={battery} site={site} />
        </div>
        <div className="xl:col-span-6 flex flex-col">
          <CarbonFootprintPanel
            carbon={carbon}
            hourlySeries={hourlySeries}
            site={site}
          />
        </div>
      </div>
    </div>
  );
}
