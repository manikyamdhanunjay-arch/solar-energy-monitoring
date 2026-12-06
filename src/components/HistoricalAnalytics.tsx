import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HistoricalDayPoint, MonthlyPoint, Site } from '../types/solar';

interface HistoricalAnalyticsProps {
  site: Site;
  dailyData: HistoricalDayPoint[];
  monthlyData: MonthlyPoint[];
}

type RangeMode = '7d' | '14d' | '30d' | 'monthly';

export function HistoricalAnalytics({
  site,
  dailyData,
  monthlyData,
}: HistoricalAnalyticsProps) {
  const [range, setRange] = useState<RangeMode>('30d');

  const visibleDaily =
    range === '7d'
      ? dailyData.slice(-7)
      : range === '14d'
        ? dailyData.slice(-14)
        : dailyData;

  const totalKwh = visibleDaily.reduce((s, d) => s + d.solarKwh, 0);
  const totalCo2Kg = visibleDaily.reduce((s, d) => s + d.co2AvoidedKg, 0);
  const totalBatteryKwh = visibleDaily.reduce(
    (s, d) => s + d.batteryDischargedKwh,
    0
  );
  const avgPr =
    visibleDaily.reduce((s, d) => s + d.performanceRatioPct, 0) /
    Math.max(1, visibleDaily.length);

  return (
    <div className="space-y-6">
      {/* Range Selector Header Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-[1.02] text-[#f2f2f2]">
            Historical Performance &amp; Carbon Analytics
          </h1>
          <p className="text-sm text-[#f2f2f2]/60 mt-2">
            {site.siteName} · {site.location} · {site.capacityKw} kW PV / {site.batteryCapacityKwh} kWh LFP
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Historical timeframe"
          className="inline-flex items-center gap-1 p-1 bg-[#141416] border border-[#f2f2f2]/10 rounded-[4px]"
        >
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '14d', label: '14 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'monthly', label: '12 Months' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={range === tab.id}
              onClick={() => setRange(tab.id)}
              className={`px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider font-bold rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                range === tab.id
                  ? 'bg-[#d4ff00] text-[#0c0c0e]'
                  : 'text-[#f2f2f2]/60 hover:text-[#f2f2f2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <section
        aria-label="Historical period summary"
        className="bg-[#141416] border border-[#f2f2f2]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#f2f2f2]/10"
      >
        <div className="p-5">
          <span className="label-mono block">
            {range === 'monthly' ? 'Annual Generation' : 'Period Solar Yield'}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2]">
              {range === 'monthly'
                ? monthlyData
                    .reduce((s, m) => s + m.solarMwh, 0)
                    .toFixed(1)
                : totalKwh.toLocaleString('en-US', {
                    maximumFractionDigits: 0,
                  })}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">
              {range === 'monthly' ? 'MWh' : 'kWh'}
            </span>
          </div>
        </div>

        <div className="p-5">
          <span className="label-mono block">
            {range === 'monthly' ? 'Annual CO₂ Offset' : 'Period CO₂ Avoided'}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#d4ff00]">
              {range === 'monthly'
                ? monthlyData
                    .reduce((s, m) => s + m.co2AvoidedTonnes, 0)
                    .toFixed(1)
                : (totalCo2Kg / 1000).toFixed(2)}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">tonnes CO₂</span>
          </div>
        </div>

        <div className="p-5">
          <span className="label-mono block">
            {range === 'monthly' ? 'Annual Battery Cycles' : 'Battery Discharged'}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2]">
              {range === 'monthly'
                ? monthlyData.reduce((s, m) => s + m.batteryCycles, 0)
                : totalBatteryKwh.toLocaleString('en-US', {
                    maximumFractionDigits: 0,
                  })}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">
              {range === 'monthly' ? 'cycles' : 'kWh'}
            </span>
          </div>
        </div>

        <div className="p-5">
          <span className="label-mono block">
            Avg Performance Ratio
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[#f2f2f2]">
              {avgPr.toFixed(1)}
            </span>
            <span className="font-mono text-xs text-[#f2f2f2]/50">% PR</span>
          </div>
        </div>
      </section>

      {/* Primary Historical Chart */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#f2f2f2]/10">
          <div>
            <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
              {range === 'monthly'
                ? 'Seasonal Monthly Yield & Carbon Reduction'
                : `Daily Generation, Consumption & CO₂ Avoided (${range.toUpperCase()})`}
            </h2>
            <p className="text-xs text-[#f2f2f2]/60 mt-1">
              {range === 'monthly'
                ? '12-month photovoltaic output (MWh) vs. carbon footprint offset (tonnes CO₂)'
                : 'Daily solar harvest (kWh), site demand (kWh), and battery discharge contribution'}
            </p>
          </div>
        </div>

        <div className="h-[320px] w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            {range === 'monthly' ? (
              <ComposedChart
                data={monthlyData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,242,242,0.08)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={{ stroke: 'rgba(242,242,242,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="mwh"
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" MWh"
                />
                <YAxis
                  yAxisId="co2"
                  orientation="right"
                  tick={{ fontSize: 10, fill: '#d4ff00' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" t"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a1c',
                    borderColor: 'rgba(242,242,242,0.18)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#f2f2f2',
                  }}
                />
                <Bar
                  yAxisId="mwh"
                  dataKey="solarMwh"
                  name="Solar Yield (MWh)"
                  fill="#38bdf8"
                  radius={[1, 1, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="co2"
                  type="monotone"
                  dataKey="co2AvoidedTonnes"
                  name="CO₂ Avoided (t)"
                  stroke="#d4ff00"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: '#d4ff00' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            ) : (
              <BarChart
                data={visibleDaily}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,242,242,0.08)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={{ stroke: 'rgba(242,242,242,0.12)' }}
                  tickLine={false}
                  interval={range === '30d' ? 3 : 0}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'rgba(242,242,242,0.55)' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kWh"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(242,242,242,0.05)' }}
                  contentStyle={{
                    backgroundColor: '#1a1a1c',
                    borderColor: 'rgba(242,242,242,0.18)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#f2f2f2',
                  }}
                />
                <Bar
                  dataKey="solarKwh"
                  name="Solar Generated (kWh)"
                  fill="#d4ff00"
                  radius={[1, 1, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="consumedKwh"
                  name="Site Load (kWh)"
                  fill="#38bdf8"
                  radius={[1, 1, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="batteryDischargedKwh"
                  name="Battery Discharged (kWh)"
                  fill="#22c55e"
                  radius={[1, 1, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Daily Structured Ledger Table */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f2f2f2]/10 flex items-baseline justify-between">
          <h2 className="text-base font-bold text-[#f2f2f2] tracking-[-0.02em]">
            Daily Energy &amp; Carbon Ledger
          </h2>
          <span className="label-mono">
            Latest {Math.min(10, visibleDaily.length)} days
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-[#f2f2f2]/10 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#f2f2f2]/60">
                <th className="py-3.5 px-6 font-normal">Date (UTC)</th>
                <th className="py-3.5 px-4 text-right font-normal">Solar (kWh)</th>
                <th className="py-3.5 px-4 text-right font-normal">Load (kWh)</th>
                <th className="py-3.5 px-4 text-right font-normal">Battery (kWh)</th>
                <th className="py-3.5 px-4 text-right font-normal">Export (kWh)</th>
                <th className="py-3.5 px-4 text-right font-normal">CO₂ Offset (kg)</th>
                <th className="py-3.5 px-6 text-right font-normal">PR (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f2f2]/10 text-xs">
              {[...visibleDaily]
                .reverse()
                .slice(0, 10)
                .map((row) => (
                  <tr key={row.date} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-6 font-mono text-[#f2f2f2]/80 tabular-nums">
                      {row.date}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#f2f2f2] tabular-nums">
                      {row.solarKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#f2f2f2]/75 tabular-nums">
                      {row.consumedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#22c55e] tabular-nums">
                      {row.batteryDischargedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#f2f2f2]/75 tabular-nums">
                      {row.gridExportedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#d4ff00] tabular-nums">
                      {row.co2AvoidedKg.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-[#f2f2f2]/75 tabular-nums">
                      {row.performanceRatioPct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
