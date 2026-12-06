import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CarbonMetrics, HourlyPoint, Site } from '../types/solar';
import { AnimatedNumber } from './AnimatedNumber';

interface CarbonFootprintPanelProps {
  carbon: CarbonMetrics;
  hourlySeries: HourlyPoint[];
  site: Site;
}

export function CarbonFootprintPanel({
  carbon,
  hourlySeries,
  site,
}: CarbonFootprintPanelProps) {
  const daylightHours = hourlySeries.filter((p) => p.hour >= 6 && p.hour <= 19);

  return (
    <section
      aria-label="Carbon footprint reduction"
      className="surface-card p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
    >
      <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
            Carbon Footprint Reduction
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {site.siteName} · {site.gridEmissionFactorKgPerKwh} kg CO₂/kWh grid factor
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-[#059669] tabular-nums">
          {carbon.co2AvoidedLifetimeTonnes.toFixed(1)} t Lifetime
        </span>
      </div>

      {/* Key Carbon Reduction Metrics */}
      <div className="grid grid-cols-3 gap-4 border-b border-slate-100 pb-4">
        <div>
          <span className="label-kicker block">Avoided Today</span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <AnimatedNumber
              value={carbon.co2AvoidedTodayKg}
              decimals={1}
              className="font-mono text-[22px] font-bold text-[#0F172A] tabular-nums"
            />
            <span className="font-mono text-xs text-slate-400">kg</span>
          </div>
        </div>

        <div className="border-l border-slate-100 pl-4">
          <span className="label-kicker block">30-Day Offset</span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <AnimatedNumber
              value={carbon.co2AvoidedMonthKg / 1000}
              decimals={2}
              className="font-mono text-[22px] font-bold text-[#0F172A] tabular-nums"
            />
            <span className="font-mono text-xs text-slate-400">t</span>
          </div>
        </div>

        <div className="border-l border-slate-100 pl-4">
          <span className="label-kicker block">Trees Eq.</span>
          <div className="mt-1.5">
            <AnimatedNumber
              value={carbon.equivalentTreesPlanted}
              decimals={0}
              locale
              className="font-mono text-[22px] font-bold text-[#059669] tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Hourly CO2 Avoided Bar Chart */}
      <div>
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <span className="font-medium">Hourly CO₂ Avoided (06:00 – 19:00)</span>
          <span className="font-mono text-[11px] text-slate-400">kg CO₂ / hr</span>
        </div>
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={daylightHours}
              margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="hourLabel"
                tick={{ fontSize: 10, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '12px',
                  boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                  fontSize: '12px',
                  color: '#0F172A',
                }}
                formatter={(val) => [`${Number(val ?? 0).toFixed(1)} kg CO₂`, 'Avoided']}
              />
              <Bar
                dataKey="co2SavedKg"
                fill="#10B981"
                radius={[6, 6, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Environmental Equivalencies */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
        <div>
          <span className="label-kicker block">Vehicle Dist</span>
          <span className="font-mono font-bold text-[#0F172A] tabular-nums mt-1 block">
            {carbon.equivalentKmNotDriven.toLocaleString('en-US')} km
          </span>
        </div>
        <div>
          <span className="label-kicker block">Coal Offset</span>
          <span className="font-mono font-bold text-[#0F172A] tabular-nums mt-1 block">
            {carbon.coalAvoidedKg.toLocaleString('en-US')} kg
          </span>
        </div>
        <div className="text-right">
          <span className="label-kicker block">Homes / Day</span>
          <span className="font-mono font-bold text-[#059669] tabular-nums mt-1 block">
            {carbon.homesPoweredDaily.toFixed(1)}
          </span>
        </div>
      </div>
    </section>
  );
}
