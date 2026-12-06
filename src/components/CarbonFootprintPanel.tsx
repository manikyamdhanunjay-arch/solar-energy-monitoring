import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CarbonMetrics, HourlyPoint } from '../types/solar';

interface CarbonFootprintPanelProps {
  carbon: CarbonMetrics;
  hourlySeries: HourlyPoint[];
  siteName: string;
}

export function CarbonFootprintPanel({
  carbon,
  hourlySeries,
  siteName,
}: CarbonFootprintPanelProps) {
  const daytimeSeries = hourlySeries.filter((p) => p.hour >= 6 && p.hour <= 19);

  return (
    <section
      aria-label="Carbon footprint reduction"
      className="bg-[#141416] border border-[#f2f2f2]/10 p-6 flex flex-col justify-between"
    >
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#f2f2f2]/10">
        <div>
          <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
            Carbon Footprint Reduction
          </h2>
          <p className="text-xs text-[#f2f2f2]/60 mt-1">
            {siteName} · Grid factor {carbon.emissionFactorKgPerKwh.toFixed(3)} kg CO₂/kWh
          </p>
        </div>
        <span className="font-mono text-xs font-bold tabular-nums text-[#d4ff00] whitespace-nowrap shrink-0">
          {carbon.co2AvoidedLifetimeTonnes.toFixed(1)} t CO₂ Lifetime
        </span>
      </div>

      {/* Primary Carbon Metrics Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#f2f2f2]/10 py-4 border-b border-[#f2f2f2]/10">
        <div className="pr-3">
          <span className="label-mono block">Avoided Today</span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2]">
              {carbon.co2AvoidedTodayKg.toLocaleString('en-US', {
                maximumFractionDigits: 1,
              })}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">kg</span>
          </div>
        </div>

        <div className="px-3">
          <span className="label-mono block">30-Day Offset</span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2]">
              {(carbon.co2AvoidedMonthKg / 1000).toFixed(2)}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">t</span>
          </div>
        </div>

        <div className="pl-3">
          <span className="label-mono block">Trees Eq.</span>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#d4ff00]">
              {carbon.equivalentTreesPlanted.toLocaleString('en-US')}
            </span>
          </div>
        </div>
      </div>

      {/* Hourly CO2 Avoided Bar Chart */}
      <div className="pt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="label-mono">Hourly CO₂ Avoided (06:00 – 19:00)</span>
          <span className="font-mono text-[11px] tabular-nums text-[#f2f2f2]/50">
            kg CO₂ / hr
          </span>
        </div>
        <div className="h-28 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={daytimeSeries}
              margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
            >
              <XAxis
                dataKey="hourLabel"
                tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(242,242,242,0.06)' }}
                contentStyle={{
                  backgroundColor: '#1a1a1c',
                  borderColor: 'rgba(242,242,242,0.18)',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#f2f2f2',
                }}
                labelStyle={{ color: '#f2f2f2', fontFamily: 'Space Mono, monospace' }}
                formatter={(value) => [`${Number(value).toFixed(1)} kg CO₂`, 'Avoided']}
              />
              <Bar
                dataKey="co2SavedKg"
                fill="#d4ff00"
                radius={[1, 1, 0, 0]}
                maxBarSize={20}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Environmental Equivalency Footnote Row */}
      <div className="grid grid-cols-3 gap-3 pt-4 mt-3 border-t border-[#f2f2f2]/10 text-xs">
        <div>
          <span className="label-mono block">Vehicle Dist</span>
          <span className="font-mono font-bold tabular-nums text-[#f2f2f2] mt-1 block">
            {carbon.equivalentKmNotDriven.toLocaleString('en-US')} km
          </span>
        </div>
        <div>
          <span className="label-mono block">Coal Offset</span>
          <span className="font-mono font-bold tabular-nums text-[#f2f2f2] mt-1 block">
            {carbon.coalAvoidedKg.toLocaleString('en-US')} kg
          </span>
        </div>
        <div className="text-right">
          <span className="label-mono block">Homes / Day</span>
          <span className="font-mono font-bold tabular-nums text-[#d4ff00] mt-1 block">
            {carbon.homesPoweredDaily.toFixed(1)}
          </span>
        </div>
      </div>
    </section>
  );
}
