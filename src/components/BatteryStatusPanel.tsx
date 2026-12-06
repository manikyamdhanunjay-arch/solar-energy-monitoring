import type { BatteryTelemetry } from '../types/solar';

interface BatteryStatusPanelProps {
  battery: BatteryTelemetry;
  siteName: string;
}

export function BatteryStatusPanel({ battery, siteName }: BatteryStatusPanelProps) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clampedSoc = Math.max(0, Math.min(100, battery.socPercent));
  const strokeDashoffset = circumference * (1 - clampedSoc / 100);

  const socStrokeColor =
    clampedSoc >= 45 ? '#d4ff00' : clampedSoc >= 22 ? '#f59e0b' : '#ff4444';

  const modeToneClass =
    battery.mode === 'Charging' || battery.mode === 'Full'
      ? 'text-[#d4ff00]'
      : battery.mode === 'Discharging'
        ? 'text-[#f59e0b]'
        : 'text-[#f2f2f2]/60';

  const modeGlyph =
    battery.mode === 'Charging'
      ? '▲'
      : battery.mode === 'Discharging'
        ? '▼'
        : '●';

  const reservePercent = 10;

  return (
    <section
      aria-label="Battery storage telemetry"
      className="bg-[#141416] border border-[#f2f2f2]/10 p-6 flex flex-col justify-between"
    >
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#f2f2f2]/10">
        <div>
          <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
            Battery Storage Status
          </h2>
          <p className="text-xs text-[#f2f2f2]/60 mt-1">
            {siteName} · LFP Rack Telemetry · {battery.capacityKwh} kWh Rated
          </p>
        </div>
        <span className={`font-mono text-xs font-bold uppercase tracking-wider tabular-nums ${modeToneClass}`}>
          {modeGlyph} {battery.mode}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center py-5">
        {/* Radial SOC Instrument */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="rgba(242,242,242,0.1)"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={socStrokeColor}
                strokeWidth="10"
                strokeLinecap="butt"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2] leading-none">
                {battery.socPercent.toFixed(0)}
                <span className="text-xs font-normal text-[#f2f2f2]/60 ml-0.5">%</span>
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-[#f2f2f2]/50 mt-1.5">
                SOC
              </span>
            </div>
          </div>

          <div className="w-full max-w-[172px] mt-3">
            <div className="flex justify-between gap-2 text-[11px] text-[#f2f2f2]/60 mb-1.5">
              <span className="font-mono whitespace-nowrap">Min {reservePercent}%</span>
              <span className="font-mono tabular-nums text-[#f2f2f2] whitespace-nowrap">
                {battery.storedEnergyKwh.toFixed(0)} / {battery.capacityKwh} kWh
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#f2f2f2]/10 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${clampedSoc}%`,
                  backgroundColor: socStrokeColor,
                }}
              />
            </div>
          </div>
        </div>

        {/* Structured Electrical Parameters */}
        <div className="sm:col-span-8 divide-y divide-[#f2f2f2]/10 border-t sm:border-t-0 sm:border-l border-[#f2f2f2]/10 sm:pl-5">
          <div className="py-2.5 flex items-baseline justify-between gap-3">
            <span className="label-mono whitespace-nowrap">Charge / Discharge</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#d4ff00] whitespace-nowrap shrink-0">
              {battery.powerKw >= 0 ? '+' : ''}
              {battery.powerKw.toFixed(1)}{' '}
              <span className="text-xs font-normal text-[#f2f2f2]/50">kW</span>
            </span>
          </div>
          <div className="py-2.5 flex items-baseline justify-between gap-3">
            <span className="label-mono whitespace-nowrap">DC Bus V / I</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#f2f2f2] whitespace-nowrap shrink-0">
              {battery.voltageV.toFixed(1)} V{' '}
              <span className="text-[#f2f2f2]/30 font-sans">/</span>{' '}
              {battery.currentA.toFixed(1)} A
            </span>
          </div>
          <div className="py-2.5 flex items-baseline justify-between gap-3">
            <span className="label-mono whitespace-nowrap">Backup Autonomy</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#f2f2f2] whitespace-nowrap shrink-0">
              {battery.estimatedBackupHours.toFixed(1)}{' '}
              <span className="text-xs font-normal text-[#f2f2f2]/50">hrs</span>
            </span>
          </div>
          <div className="py-2.5 flex items-baseline justify-between gap-3">
            <span className="label-mono whitespace-nowrap">Rack Cell Temp</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#f2f2f2] whitespace-nowrap shrink-0">
              {battery.cellTempC.toFixed(1)}{' '}
              <span className="text-xs font-normal text-[#f2f2f2]/50">°C</span>
            </span>
          </div>
          <div className="py-2.5 flex items-baseline justify-between gap-3">
            <span className="label-mono whitespace-nowrap">Health &amp; Cycles</span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#f2f2f2] whitespace-nowrap shrink-0">
              {battery.sohPercent.toFixed(1)}%{' '}
              <span className="text-[#f2f2f2]/30 font-sans">·</span>{' '}
              {battery.cycleCount} cyc
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
