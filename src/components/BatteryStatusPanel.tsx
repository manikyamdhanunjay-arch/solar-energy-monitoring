import { motion } from 'motion/react';
import type { BatteryTelemetry, Site } from '../types/solar';
import { AnimatedNumber } from './AnimatedNumber';

interface BatteryStatusPanelProps {
  battery: BatteryTelemetry;
  site: Site;
}

export function BatteryStatusPanel({ battery, site }: BatteryStatusPanelProps) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const clampedSoc = Math.max(0, Math.min(100, battery.socPercent));
  const strokeDashoffset = circumference * (1 - clampedSoc / 100);

  const ringColor =
    clampedSoc <= 20
      ? '#E11D48'
      : battery.mode === 'Discharging'
        ? '#F59E0B'
        : '#10B981';

  const modeColorClass =
    battery.mode === 'Charging'
      ? 'text-[#059669]'
      : battery.mode === 'Discharging'
        ? 'text-[#D97706]'
        : 'text-[#007AFF]';

  const modeSymbol =
    battery.mode === 'Charging'
      ? '▲'
      : battery.mode === 'Discharging'
        ? '▼'
        : '●';

  return (
    <section
      aria-label="Battery storage telemetry"
      className="surface-card p-6 sm:p-7 flex flex-col justify-between gap-6 h-full"
    >
      <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
            Battery Storage Status
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {site.siteName} · LFP Rack · {battery.capacityKwh} kWh Rated
          </p>
        </div>
        <span className={`font-mono text-xs font-semibold ${modeColorClass}`}>
          {modeSymbol} {battery.mode}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
        {/* Radial SOC Gauge with Spring Arc */}
        <div className="sm:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="10"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset }}
                transition={{ type: 'spring', stiffness: 120, damping: 24 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-[28px] font-bold text-[#0F172A] tabular-nums leading-none">
                <AnimatedNumber value={clampedSoc} decimals={0} />
                <span className="text-sm font-medium text-slate-400">%</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500 mt-1">SOC</span>
            </div>
          </div>

          {/* Linear usable reserve bar */}
          <div className="w-full max-w-[190px] mt-4">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1.5 tabular-nums">
              <span>Min 10%</span>
              <span className="text-slate-800 font-semibold">
                {battery.storedEnergyKwh.toFixed(0)} / {battery.capacityKwh} kWh
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: ringColor }}
                animate={{ width: `${clampedSoc}%` }}
                transition={{ type: 'spring', stiffness: 140, damping: 24 }}
              />
            </div>
          </div>
        </div>

        {/* Crisp Key-Value Telemetry List */}
        <dl className="sm:col-span-7 divide-y divide-slate-100 border-t sm:border-t-0 sm:border-l border-slate-100 sm:pl-6">
          <div className="py-3 first:pt-0 flex items-baseline justify-between gap-2">
            <dt className="text-xs font-medium text-slate-500">Charge / Discharge</dt>
            <dd className={`font-mono text-sm font-bold tabular-nums ${modeColorClass}`}>
              {battery.powerKw >= 0 ? `+${battery.powerKw.toFixed(1)}` : battery.powerKw.toFixed(1)}{' '}
              <span className="text-[11px] font-normal text-slate-400">kW</span>
            </dd>
          </div>

          <div className="py-3 flex items-baseline justify-between gap-2">
            <dt className="text-xs font-medium text-slate-500">DC Bus V / I</dt>
            <dd className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {battery.voltageV.toFixed(1)} V <span className="text-slate-300">/</span>{' '}
              {battery.currentA.toFixed(1)} A
            </dd>
          </div>

          <div className="py-3 flex items-baseline justify-between gap-2">
            <dt className="text-xs font-medium text-slate-500">Backup Autonomy</dt>
            <dd className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {battery.estimatedBackupHours.toFixed(1)}{' '}
              <span className="text-[11px] font-normal text-slate-400">hrs</span>
            </dd>
          </div>

          <div className="py-3 flex items-baseline justify-between gap-2">
            <dt className="text-xs font-medium text-slate-500">Rack Cell Temp</dt>
            <dd className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {battery.cellTempC.toFixed(1)}{' '}
              <span className="text-[11px] font-normal text-slate-400">°C</span>
            </dd>
          </div>

          <div className="py-3 last:pb-0 flex items-baseline justify-between gap-2">
            <dt className="text-xs font-medium text-slate-500">Health &amp; Cycles</dt>
            <dd className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {battery.sohPercent.toFixed(1)}% <span className="text-slate-300">·</span>{' '}
              {battery.cycleCount} cyc
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
