import { useState } from 'react';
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
    setSuccessMsg(`Generated energy & carbon summary report for ${siteName} (${periodStart} to ${periodEnd}).`);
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

  return (
    <div className="space-y-8">
      {/* Variation 2 Editorial Hero Header */}
      <div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.04em] leading-[0.96] text-[#f2f2f2]">
          Energy &amp; Carbon
          <br />
          Summary Reports
        </h1>
        <p className="text-base text-[#f2f2f2]/60 mt-4 max-w-[600px] leading-relaxed">
          Site-wise period yield (kWh), average active power (kW), battery throughput, and verified CO₂ reductions.
        </p>
      </div>

      {/* Report Generator Form matching Variation 2 .report-form */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 p-6 sm:p-8 space-y-4">
        {!permissions.canGenerateReports && (
          <div className="flex items-center gap-2.5 bg-[#1a1a1c] border border-[#f2f2f2]/15 text-[#f2f2f2]/70 text-xs px-3.5 py-3">
            <Lock className="w-3.5 h-3.5 text-[#f2f2f2]/45" aria-hidden="true" />
            <span>
              Switch to <strong className="text-[#f2f2f2]">Plant Operator</strong> or{' '}
              <strong className="text-[#f2f2f2]">Administrator</strong> to generate new period reports.
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-[#ff4444]/10 border border-[#ff4444]/40 text-[#ff8888] text-xs font-mono px-3.5 py-2.5"
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="bg-[#d4ff00]/10 border border-[#d4ff00]/40 text-[#d4ff00] text-xs font-mono px-3.5 py-2.5"
          >
            {successMsg}
          </div>
        )}

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="rpt-site" className="label-mono block mb-2">
              Solar Site
            </label>
            <select
              id="rpt-site"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className="w-full h-10 px-3 text-xs bg-[#1a1a1c] border border-[#f2f2f2]/10 rounded-[4px] text-[#f2f2f2] focus:outline-none focus:border-[#d4ff00] disabled:opacity-45"
            >
              {sites.map((s) => (
                <option key={s.siteId} value={s.siteId}>
                  {s.siteName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rpt-start" className="label-mono block mb-2">
              Period Start
            </label>
            <input
              id="rpt-start"
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className="w-full h-10 px-3 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/10 rounded-[4px] text-[#f2f2f2] focus:outline-none focus:border-[#d4ff00] disabled:opacity-45"
            />
          </div>

          <div>
            <label htmlFor="rpt-end" className="label-mono block mb-2">
              Period End
            </label>
            <input
              id="rpt-end"
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              disabled={!permissions.canGenerateReports}
              className="w-full h-10 px-3 text-xs font-mono bg-[#1a1a1c] border border-[#f2f2f2]/10 rounded-[4px] text-[#f2f2f2] focus:outline-none focus:border-[#d4ff00] disabled:opacity-45"
            />
          </div>

          <button
            type="submit"
            disabled={!permissions.canGenerateReports}
            className="w-full h-10 px-5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#0c0c0e] bg-[#d4ff00] hover:bg-[#c4ee00] disabled:bg-[#f2f2f2]/15 disabled:text-[#f2f2f2]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            Generate Report
          </button>
        </form>
      </section>

      {/* Saved Reports Ledger matching Variation 2 .table-container */}
      <section className="bg-[#141416] border border-[#f2f2f2]/10 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f2f2f2]/10 flex items-center justify-between gap-4">
          <span className="label-mono tabular-nums">
            {reports.length} Archived Reports
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={reports.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#f2f2f2] bg-transparent border border-[#f2f2f2]/45 hover:border-[#d4ff00] hover:text-[#d4ff00] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-[#f2f2f2]/10 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#f2f2f2]/60">
                <th className="py-3.5 px-6 font-normal">ID</th>
                <th className="py-3.5 px-4 font-normal">Site</th>
                <th className="py-3.5 px-4 font-normal">Period</th>
                <th className="py-3.5 px-4 text-right font-normal">Yield (kWh)</th>
                <th className="py-3.5 px-4 text-right font-normal">Avg Power</th>
                <th className="py-3.5 px-4 text-right font-normal">CO₂ Offset</th>
                <th className="py-3.5 px-6 font-normal">Author</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f2f2]/10 text-[13px]">
              {reports.map((rpt) => (
                <tr key={rpt.reportId} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-mono text-[#f2f2f2]/90">
                    {rpt.reportId}
                  </td>
                  <td className="py-4 px-4 font-semibold text-[#f2f2f2]">
                    {rpt.siteName}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-[#f2f2f2]/75 tabular-nums whitespace-nowrap">
                    {rpt.periodStart} → {rpt.periodEnd}
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-[#f2f2f2] tabular-nums">
                    {rpt.energyTotalKwh.toLocaleString('en-US', {
                      maximumFractionDigits: 1,
                    })}
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-[#f2f2f2]/80 tabular-nums">
                    {rpt.averagePowerKw.toFixed(2)} kW
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-[#d4ff00] tabular-nums">
                    {rpt.co2AvoidedKg.toLocaleString('en-US', {
                      maximumFractionDigits: 1,
                    })}{' '}
                    kg
                  </td>
                  <td className="py-4 px-6 text-[#f2f2f2]/70">
                    {rpt.generatedByName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reference Engineering Specification Footer Bar matching Variation 2 footer */}
      <section className="bg-[#1a1a1c] border border-[#f2f2f2]/10 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#f2f2f2]/10 flex items-center justify-center text-[#d4ff00] shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="label-mono text-[#f2f2f2]/90">
              Architecture Specification
            </h3>
            <p className="text-xs text-[#f2f2f2]/60 mt-1">
              System requirements, ER schema, and UML diagrams (11pp PDF)
            </p>
          </div>
        </div>
        <a
          href="/assets/aistudio/Solar_Energy_Monitoring_System_-_Corrected_Project_Report_5e1a5724.pdf"
          download="Solar_Energy_Monitoring_System_Project_Report.pdf"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#f2f2f2] bg-transparent border border-[#f2f2f2]/50 hover:border-[#d4ff00] hover:text-[#d4ff00] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download PDF
        </a>
      </section>
    </div>
  );
}
