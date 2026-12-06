import { useState } from 'react';
import { motion } from 'motion/react';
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
import { AnimatedNumber } from './AnimatedNumber';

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
      {/* Toolbar Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.025em] text-[#0F172A]">
            Yield &amp; Carbon Ledger
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {site.siteName} · {site.location} · {site.capacityKw} kW PV / {site.batteryCapacityKwh} kWh LFP
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Historical timeframe"
          className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-full shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
        >
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '14d', label: '14 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'monthly', label: '12 Months' },
            ] as const
          ).map((tab) => {
            const isSelected = range === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setRange(tab.id)}
                className={`relative px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="analytics-range-tab"
                    transition={{ type: 'spring', stiffness: 450, damping: 34, mass: 0.8 }}
                    className="absolute inset-0 bg-[#007AFF] rounded-full shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Strip */}
      <section
        aria-label="Historical period summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="surface-card p-6">
          <span className="label-kicker block">
            {range === 'monthly' ? 'Annual Generation' : 'Period Solar Yield'}
          </span>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={
                range === 'monthly'
                  ? monthlyData.reduce((s, m) => s + m.solarMwh, 0)
                  : totalKwh
              }
              decimals={range === 'monthly' ? 1 : 0}
              locale={range !== 'monthly'}
              className="font-mono text-[28px] font-bold tabular-nums text-[#0F172A] leading-none"
            />
            <span className="font-mono text-xs text-slate-400">
              {range === 'monthly' ? 'MWh' : 'kWh'}
            </span>
          </div>
        </div>

        <div className="surface-card p-6">
          <span className="label-kicker block">
            {range === 'monthly' ? 'Annual CO₂ Offset' : 'Period CO₂ Avoided'}
          </span>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={
                range === 'monthly'
                  ? monthlyData.reduce((s, m) => s + m.co2AvoidedTonnes, 0)
                  : totalCo2Kg / 1000
              }
              decimals={range === 'monthly' ? 1 : 2}
              className="font-mono text-[28px] font-bold tabular-nums text-[#059669] leading-none"
            />
            <span className="font-mono text-xs text-slate-400">tonnes CO₂</span>
          </div>
        </div>

        <div className="surface-card p-6">
          <span className="label-kicker block">
            {range === 'monthly' ? 'Annual Battery Cycles' : 'Battery Discharged'}
          </span>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={
                range === 'monthly'
                  ? monthlyData.reduce((s, m) => s + m.batteryCycles, 0)
                  : totalBatteryKwh
              }
              decimals={0}
              locale={range !== 'monthly'}
              className="font-mono text-[28px] font-bold tabular-nums text-[#0F172A] leading-none"
            />
            <span className="font-mono text-xs text-slate-400">
              {range === 'monthly' ? 'cycles' : 'kWh'}
            </span>
          </div>
        </div>

        <div className="surface-card p-6">
          <span className="label-kicker block">Avg Performance Ratio</span>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <AnimatedNumber
              value={avgPr}
              decimals={1}
              className="font-mono text-[28px] font-bold tabular-nums text-[#007AFF] leading-none"
            />
            <span className="font-mono text-xs text-slate-400">% PR</span>
          </div>
        </div>
      </section>

      {/* Primary Historical Chart */}
      <section className="surface-card p-6 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
              {range === 'monthly'
                ? 'Seasonal Monthly Yield & Carbon Reduction'
                : `Daily Generation, Consumption & CO₂ Avoided (${range.toUpperCase()})`}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {range === 'monthly'
                ? '12-month photovoltaic output (MWh) vs. carbon footprint offset (tonnes CO₂)'
                : 'Daily solar harvest (kWh), site demand (kWh), and battery discharge contribution'}
            </p>
          </div>
        </div>

        <div className="h-[330px] w-full pt-5">
          <ResponsiveContainer width="100%" height="100%">
            {range === 'monthly' ? (
              <ComposedChart
                data={monthlyData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="mwh"
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" MWh"
                />
                <YAxis
                  yAxisId="co2"
                  orientation="right"
                  tick={{ fontSize: 10.5, fill: '#059669' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" t"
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
                <Bar
                  yAxisId="mwh"
                  dataKey="solarMwh"
                  name="Solar Yield (MWh)"
                  fill="#007AFF"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="co2"
                  type="monotone"
                  dataKey="co2AvoidedTonnes"
                  name="CO₂ Avoided (t)"
                  stroke="#059669"
                  strokeWidth={2.4}
                  dot={{ r: 3.5, fill: '#059669' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            ) : (
              <BarChart
                data={visibleDaily}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  interval={range === '30d' ? 3 : 0}
                />
                <YAxis
                  tick={{ fontSize: 10.5, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kWh"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '14px',
                    boxShadow: '0 10px 28px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                    color: '#0F172A',
                  }}
                />
                <Bar
                  dataKey="solarKwh"
                  name="Solar Generated (kWh)"
                  fill="#F59E0B"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={20}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="consumedKwh"
                  name="Site Load (kWh)"
                  fill="#007AFF"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={20}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="batteryDischargedKwh"
                  name="Battery Discharged (kWh)"
                  fill="#10B981"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={20}
                  isAnimationActive={false}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Daily Structured Ledger Table */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-baseline justify-between">
          <h3 className="text-[17px] font-bold text-[#0F172A] tracking-[-0.02em]">
            Daily Energy &amp; Carbon Ledger
          </h3>
          <span className="text-xs font-medium text-slate-500">
            Latest {Math.min(10, visibleDaily.length)} days
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3.5 px-6">Date (UTC)</th>
                <th className="py-3.5 px-4 text-right">Solar (kWh)</th>
                <th className="py-3.5 px-4 text-right">Load (kWh)</th>
                <th className="py-3.5 px-4 text-right">Battery (kWh)</th>
                <th className="py-3.5 px-4 text-right">Export (kWh)</th>
                <th className="py-3.5 px-4 text-right">CO₂ Offset (kg)</th>
                <th className="py-3.5 px-6 text-right">PR (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[...visibleDaily]
                .reverse()
                .slice(0, 10)
                .map((row) => (
                  <tr key={row.date} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-slate-600 tabular-nums">
                      {row.date}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                      {row.solarKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {row.consumedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-[#059669] tabular-nums">
                      {row.batteryDischargedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {row.gridExportedKwh.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#059669] tabular-nums">
                      {row.co2AvoidedKg.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-slate-600 tabular-nums">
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
