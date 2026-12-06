import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, FileText, Lock } from 'lucide-react';
import type { EnergyReport, Site, User } from '../types/solar';
import { formatReportsCsv, getRolePermissions } from '../lib/solarEngine';

interface ReportsViewProps {
  sites: Site[];
  activeSiteId: string;
  reports: EnergyReport[];
  currentUser: User;
  onGenerateReport: (params: {
    siteId: string;
    periodStart: string;
    periodEnd: string;
  }) => void;
}

export function ReportsView({
  sites,
  activeSiteId,
  reports,
  currentUser,
  onGenerateReport,
}: ReportsViewProps) {
  const permissions = getRolePermissions(currentUser.role);
  const [siteId, setSiteId] = useState(activeSiteId);
  const [periodStart, setPeriodStart] = useState('2026-11-07');
  const [periodEnd, setPeriodEnd] = useState('2026-12-06');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!permissions.canGenerateReports) {
      setError('Plant Operator or Administrator role is required to generate energy reports.');
      return;
    }

    if (!periodStart || !periodEnd || periodEnd < periodStart) {
      setError('End date must be on or after start date.');
      return;
    }

    onGenerateReport({ siteId, periodStart, periodEnd });
    const siteName = sites.find((s) => s.siteId === siteId)?.siteName ?? siteId;
    setSuccessMsg(
      `Generated energy & carbon summary report for ${siteName} (${periodStart} to ${periodEnd}).`
    );
  }

  function handleExportCsv() {
    const csv = formatReportsCsv(reports);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `heliogrid-energy-carbon-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const inputClass =
    'w-full h-10 px-3.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:outline-none focus:bg-white focus:border-[#007AFF] disabled:opacity-50 transition-colors';

  return (
    <div className="space-y-6">
      {/* Report Generator Card */}
      <section className="surface-card p-6 sm:p-8 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Generate Period Summary
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Compile verified kWh generation, average active power, and carbon footprint reduction for any site
          </p>
        </div>

        {!permissions.canGenerateReports && (
          <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 text-slate-600 text-xs px-4 py-3 rounded-2xl">
            <Lock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>
              Switch to <strong className="text-[#0F172A]">Plant Operator</strong> or{' '}
              <strong className="text-[#0F172A]">Administrator</strong> in the top bar to generate new period reports.
            </span>
          </div>
        )}

        <AnimatePresence>
          {error && (
            <motion.div
              key="rpt-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono px-4 py-2.5 rounded-xl"
            >
              {error}
            </motion.div>
          )}

          {successMsg && (
            <motion.div
              key="rpt-success"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono px-4 py-2.5 rounded-xl"
            >
              {successMsg}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="rpt-site" className="label-kicker block mb-1.5">
              Solar Site
            </label>
            <select
              id="rpt-site"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className={inputClass}
            >
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.siteName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rpt-start" className="label-kicker block mb-1.5">
              Period Start
            </label>
            <input
              id="rpt-start"
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="rpt-end" className="label-kicker block mb-1.5">
              Period End
            </label>
            <input
              id="rpt-end"
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className={`${inputClass} font-mono`}
            />
          </div>

          <button
            type="submit"
            disabled={!permissions.canGenerateReports}
            className="w-full h-10 px-5 rounded-full text-xs font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.98] shadow-[0_6px_18px_rgba(0,122,255,0.28)] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            Generate Report
          </button>
        </form>
      </section>

      {/* Saved Reports Ledger */}
      <section className="surface-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[17px] font-bold text-[#0F172A]">
              Archived Energy &amp; Carbon Reports
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {reports.length} generated reports available for export
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={reports.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 hover:border-[#007AFF] hover:text-[#007AFF] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-4">Site</th>
                <th className="py-3.5 px-4">Period</th>
                <th className="py-3.5 px-4 text-right">Yield (kWh)</th>
                <th className="py-3.5 px-4 text-right">Avg Power</th>
                <th className="py-3.5 px-4 text-right">CO₂ Offset</th>
                <th className="py-3.5 px-6">Author</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {reports.map((rpt) => (
                <tr key={rpt.reportId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-4 px-6 font-mono text-xs text-slate-600">
                    {rpt.reportId}
                  </td>
                  <td className="py-4 px-4 font-semibold text-[#0F172A]">
                    {rpt.siteName}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {rpt.periodStart} → {rpt.periodEnd}
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-[#0F172A] tabular-nums">
                    {rpt.energyTotalKwh.toLocaleString('en-US', {
                      maximumFractionDigits: 1,
                    })}
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-slate-600 tabular-nums">
                    {rpt.averagePowerKw.toFixed(2)} kW
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-[#059669] tabular-nums">
                    {rpt.co2AvoidedKg.toLocaleString('en-US', {
                      maximumFractionDigits: 1,
                    })}{' '}
                    kg
                  </td>
                  <td className="py-4 px-6 text-slate-600">
                    {rpt.generatedByName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reference Engineering Specification Banner */}
      <section className="surface-card px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] flex items-center justify-center text-[#007AFF] shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Architecture Specification
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              System requirements, ER schema, and UML diagrams (11pp PDF)
            </p>
          </div>
        </div>
        <a
          href="/assets/aistudio/Solar_Energy_Monitoring_System_-_Corrected_Project_Report_5e1a5724.pdf"
          download="Solar_Energy_Monitoring_System_Project_Report.pdf"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-[#0F172A] bg-white border border-slate-200 hover:border-[#007AFF] hover:text-[#007AFF] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download PDF
        </a>
      </section>
    </div>
  );
}
