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

function formatHourClock(hour: number): string {
  const whole = Math.floor(hour) % 24;
  const mins = Math.round((hour - Math.floor(hour)) * 60) % 60;
  return `${String(whole).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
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
  const currentHourLabel = `${String(Math.floor(hourOfDay) % 24).padStart(2, '0')}:00`;

  return (
    <div className="space-y-6">
      {/* Page Hero Heading matching Variation 2 editorial Syne typography */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-[1.02] text-[#f2f2f2]">
          Real-Time Solar &amp; Storage Telemetry
        </h1>
        <p className="text-sm text-[#f2f2f2]/60 mt-2 max-w-2xl">
          Live photovoltaic generation, LFP battery state of charge, utility grid exchange, and verified CO₂ reduction for {site.siteName}.
        </p>
      </div>

      {/* Primary 4-Column KPI Strip */}
      <section
        aria-label="Key real-time plant metrics"
        className="bg-[#141416] border border-[#f2f2f2]/10 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#f2f2f2]/10"
      >
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="label-mono truncate">Real-Time Gen</span>
            <span className="font-mono text-[11px] tabular-nums text-[#d4ff00] font-bold whitespace-nowrap shrink-0">
              {snapshot.capacityFactorPct.toFixed(1)}% / {site.capacityKw} kW
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              data-testid="kpi-live-power"
              className="font-mono text-3xl font-bold tabular-nums text-[#f2f2f2]"
            >
              {snapshot.solarGenerationKw.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">kW</span>
          </div>
          <p className="mt-2.5 font-mono text-[11px] text-[#f2f2f2]/55 tabular-nums">
            {snapshot.irradianceWm2.toFixed(0)} W/m² · {snapshot.moduleTempC.toFixed(1)}°C module
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="label-mono truncate">Daily Yield</span>
            <span className="font-mono text-[11px] tabular-nums text-[#38bdf8] font-bold whitespace-nowrap shrink-0">
              {snapshot.inverterEfficiencyPct > 0
                ? `${snapshot.inverterEfficiencyPct.toFixed(1)}% eff`
                : 'Standby'}
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              data-testid="kpi-daily-yield"
              className="font-mono text-3xl font-bold tabular-nums text-[#f2f2f2]"
            >
              {snapshot.dailyYieldKwh.toLocaleString('en-US', {
                maximumFractionDigits: 1,
              })}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">kWh</span>
          </div>
          <p className="mt-2.5 font-mono text-[11px] text-[#f2f2f2]/55 tabular-nums">
            Load {snapshot.loadDemandKw.toFixed(1)} kW · Grid{' '}
            {snapshot.gridExportKw >= 0
              ? `+${snapshot.gridExportKw.toFixed(1)} kW`
              : `${snapshot.gridExportKw.toFixed(1)} kW`}
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="label-mono truncate">Battery SOC</span>
            <span
              className={`font-mono text-[11px] tabular-nums font-bold uppercase whitespace-nowrap shrink-0 ${
                battery.mode === 'Charging' || battery.mode === 'Full'
                  ? 'text-[#22c55e]'
                  : battery.mode === 'Discharging'
                    ? 'text-[#f59e0b]'
                    : 'text-[#f2f2f2]/60'
              }`}
            >
              {battery.mode}
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              data-testid="kpi-battery-soc"
              className="font-mono text-3xl font-bold tabular-nums text-[#f2f2f2]"
            >
              {battery.socPercent.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">% SOC</span>
          </div>
          <p className="mt-2.5 font-mono text-[11px] text-[#f2f2f2]/55 tabular-nums">
            {battery.storedEnergyKwh.toFixed(1)} kWh stored · {battery.estimatedBackupHours.toFixed(1)}h backup
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="label-mono truncate">CO₂ Avoided</span>
            <span className="font-mono text-[11px] tabular-nums text-[#d4ff00] font-bold whitespace-nowrap shrink-0">
              {carbon.co2AvoidedLifetimeTonnes.toFixed(1)} t total
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span
              data-testid="kpi-carbon-today"
              className="font-mono text-3xl font-bold tabular-nums text-[#d4ff00]"
            >
              {carbon.co2AvoidedTodayKg.toLocaleString('en-US', {
                maximumFractionDigits: 1,
              })}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">kg CO₂</span>
          </div>
          <p className="mt-2.5 font-mono text-[11px] text-[#f2f2f2]/55 tabular-nums">
            {carbon.equivalentTreesPlanted.toLocaleString('en-US')} trees · {carbon.homesPoweredDaily.toFixed(1)} homes
          </p>
        </div>
      </section>

      {/* Interactive Diurnal Telemetry Controls */}
      <section
        aria-label="Live telemetry simulator controls"
        className="bg-[#141416] border border-[#f2f2f2]/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <label
              htmlFor="sim-time-slider"
              className="label-mono whitespace-nowrap"
            >
              Solar Time
            </label>
            <input
              id="sim-time-slider"
              type="range"
              min={0}
              max={23.5}
              step={0.5}
              value={hourOfDay}
              onChange={(e) => onHourChange(Number(e.target.value))}
              className="w-32 sm:w-44 accent-[#d4ff00] cursor-pointer"
            />
            <span
              data-testid="sim-clock-readout"
              className="font-mono text-xs font-bold tabular-nums text-[#d4ff00] w-12"
            >
              {formatHourClock(hourOfDay)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="sim-cloud-slider"
              className="label-mono whitespace-nowrap"
            >
              Cloud Cover
            </label>
            <input
              id="sim-cloud-slider"
              type="range"
              min={0}
              max={85}
              step={5}
              value={cloudCoverPct}
              onChange={(e) => onCloudCoverChange(Number(e.target.value))}
              className="w-24 sm:w-32 accent-[#d4ff00] cursor-pointer"
            />
            <span className="font-mono text-xs font-bold tabular-nums text-[#f2f2f2] w-9">
              {cloudCoverPct}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLive}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] border border-[#f2f2f2]/35 bg-transparent text-[#f2f2f2] hover:border-[#d4ff00] hover:text-[#d4ff00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLiveStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause Stream
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Resume Stream
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onResetSimulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] border border-[#f2f2f2]/20 bg-transparent text-[#f2f2f2]/80 hover:border-[#f2f2f2]/50 hover:text-[#f2f2f2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Noon
          </button>
        </div>
      </section>

      {/* Main Chart + Live Energy Flow Schematic */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="24-hour power generation and battery curve"
          className="xl:col-span-7 bg-[#141416] border border-[#f2f2f2]/10 p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#f2f2f2]/10">
            <div>
              <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
                Real-Time Power Generation &amp; Battery Curve
              </h2>
              <p className="text-xs text-[#f2f2f2]/60 mt-1">
                24-hour active PV power (kW), facility load demand (kW), and LFP state of charge (%)
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] text-[#f2f2f2]/70">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#d4ff00] inline-block" aria-hidden="true" />
                Solar PV
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#38bdf8] inline-block" aria-hidden="true" />
                Load
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#22c55e] inline-block" aria-hidden="true" />
                SOC %
              </span>
            </div>
          </div>

          <div className="h-[310px] w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={hourlySeries}
                margin={{ top: 18, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="solarAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d4ff00" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#d4ff00" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(242,242,242,0.08)"
                  vertical={false}
                />
                <XAxis
                  dataKey="hourLabel"
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={{ stroke: 'rgba(242,242,242,0.12)' }}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  yAxisId="power"
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kW"
                />
                <YAxis
                  yAxisId="soc"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#22c55e' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a1c',
                    borderColor: 'rgba(242,242,242,0.18)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#f2f2f2',
                  }}
                  labelStyle={{ color: '#f2f2f2', fontFamily: 'Space Mono, monospace' }}
                  formatter={(value, name) => {
                    const num = Number(value);
                    if (name === 'solarKw') return [`${num.toFixed(1)} kW`, 'Solar PV'];
                    if (name === 'loadKw') return [`${num.toFixed(1)} kW`, 'Site Load'];
                    if (name === 'batterySocPct') return [`${num.toFixed(1)}%`, 'Battery SOC'];
                    return [String(value), String(name)];
                  }}
                />
                <ReferenceLine
                  yAxisId="power"
                  x={currentHourLabel}
                  stroke="#f2f2f2"
                  strokeDasharray="4 4"
                  label={{
                    value: 'NOW',
                    position: 'top',
                    fill: '#d4ff00',
                    fontSize: 10,
                  }}
                />
                <Area
                  yAxisId="power"
                  type="monotone"
                  dataKey="solarKw"
                  stroke="#d4ff00"
                  strokeWidth={2}
                  fill="url(#solarAreaFill)"
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="power"
                  type="monotone"
                  dataKey="loadKw"
                  stroke="#38bdf8"
                  strokeWidth={1.75}
                  strokeDasharray="4 3"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="soc"
                  type="monotone"
                  dataKey="batterySocPct"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="xl:col-span-5">
          <PowerFlowDiagram
            snapshot={snapshot}
            battery={battery}
            siteName={site.siteName}
          />
        </div>
      </div>

      {/* Battery Deep-Dive + Carbon Footprint Reduction Deep-Dive */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        <BatteryStatusPanel battery={battery} siteName={site.siteName} />
        <CarbonFootprintPanel
          carbon={carbon}
          hourlySeries={hourlySeries}
          siteName={site.siteName}
        />
      </div>
    </div>
  );
}
