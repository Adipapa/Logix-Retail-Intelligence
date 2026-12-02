import { StatusLabel } from '../components/StatusLabel';
import { formatGmd, formatMonthName, formatNumber, sumNullable } from '../lib/formatters';
import type { DailyReport, SummaryReconciliation } from '../types/logix';

interface ReconciliationViewProps {
  reports: DailyReport[];
  reconciliations: SummaryReconciliation[];
  onInspectReport: (report: DailyReport) => void;
  supportedWorkbooks?: number;
  unsupportedWorkbooks?: number;
  page?: number;
  pageSize?: number;
  totalChecks?: number;
  hasMore?: boolean;
  onPageChange?: (page: number) => void;
}

export function ReconciliationView({
  reports,
  reconciliations,
  onInspectReport,
  supportedWorkbooks = 0,
  unsupportedWorkbooks = 0,
  page = 1,
  pageSize = 100,
  totalChecks = reconciliations.length,
  hasMore = false,
  onPageChange,
}: ReconciliationViewProps) {
  const totalSales = sumNullable(reports.map((r) => r.totalFuelSalesGmd));
  const totalCredit = sumNullable(reports.map((r) => r.creditSalesGmd));
  const totalQmoney = sumNullable(reports.map((r) => r.qmoneyGmd));
  const totalCoupons = sumNullable(reports.map((r) => r.couponsGmd));
  const totalWaychit = sumNullable(reports.map((r) => r.waychitGmd));
  const totalCheques = sumNullable(reports.map((r) => r.chequesGmd));
  const totalCash = sumNullable(reports.map((r) => r.cashGmd));
  const totalBanked = sumNullable(reports.map((r) => r.bankedGmd));
  const totalDiff = sumNullable(reports.map((r) => r.reconciliationDiffGmd));

  const channels = [
    { label: 'Cash Expected', value: totalCash },
    { label: 'Credit Sales', value: totalCredit },
    { label: 'Qmoney', value: totalQmoney },
    { label: 'Cheques', value: totalCheques },
    { label: 'Coupons', value: totalCoupons },
    { label: 'Waychit', value: totalWaychit },
  ];
  const maxChannel = Math.max(1, ...channels.map((c) => c.value));

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">Total Fuel Sales (GMD)</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatGmd(totalSales)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">Cash Expected (GMD)</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatGmd(totalCash)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">Total Banked (GMD)</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-teal-800">
            {formatGmd(totalBanked)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">Net Banking Difference (GMD)</div>
          <div
            className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
              totalDiff < -2500 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {formatGmd(totalDiff)}
          </div>
        </div>
      </section>

      {/* Payment Mix */}
      <section className="bg-white border border-slate-200 rounded-md p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-3">
          Payment Channel Mix (GMD)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
          {channels.map((c) => (
            <div key={c.label}>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-slate-700">{c.label}</span>
                <span className="font-mono tabular-nums text-slate-900">{formatGmd(c.value)}</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
                <div
                  style={{ width: `${(c.value / maxChannel) * 100}%` }}
                  className="h-full bg-blue-700"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold text-slate-900">Daily-Derived vs Workbook SUMMARY</h2><p className="mt-1 text-xs text-slate-500">Compare the value calculated from daily sheets with the monthly figure stored in the workbook SUMMARY.</p><p className="mt-1 text-[11px] text-slate-500">{supportedWorkbooks} supported workbooks · {unsupportedWorkbooks} unsupported SUMMARY layouts · tolerance ±1 L / ±D1</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{reconciliations.length} checks</span></div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{reconciliations.map((rec) => <article key={rec.reconciliationId} className="rounded-lg border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-semibold text-slate-900">{rec.stationName}</h3><p className="mt-0.5 text-xs text-slate-500">{formatMonthName(rec.month)} {rec.year} · {rec.product} · {rec.fieldName}</p></div><StatusLabel status={rec.result} /></div>
          <div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Daily derived</p><p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{formatNumber(rec.dailyDerivedValue)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Workbook SUMMARY</p><p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{formatNumber(rec.summaryValue)}</p></div><div className={"rounded-md p-2 "+(rec.result === 'variance_exceeded' ? 'bg-amber-50' : 'bg-slate-50')}><p className="text-[10px] text-slate-500">Variance</p><p className={"mt-1 text-sm font-semibold tabular-nums "+(rec.result === 'variance_exceeded' ? 'text-amber-800' : 'text-slate-900')}>{formatNumber(rec.variance)}</p></div></div></article>)}</div>
        {reconciliations.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No comparable daily and SUMMARY values were found for this filter.</p>}
      </section>
      <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          {totalChecks === 0 ? 'No reconciliation checks' : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, totalChecks)} of ${totalChecks.toLocaleString()} checks`}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {page}</span>
          <button type="button" disabled={!hasMore} onClick={() => onPageChange?.(page + 1)} className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4"><h2 className="text-base font-semibold text-slate-900">Daily Banking & Settlement (GMD)</h2><p className="mt-1 text-xs text-slate-500">One compact row per station and date. Expand a record to inspect payment channels.</p></div>
        <div className="space-y-2">{[...reports].sort((a,b)=>b.reportDate.localeCompare(a.reportDate)).slice(0,40).map((r)=><details key={r.reportId} className="group rounded-lg border border-slate-200"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-3"><div><p className="text-sm font-semibold text-slate-900">{r.stationName}</p><p className="mt-0.5 text-xs text-slate-500">{r.reportDate}</p></div><div className="flex flex-wrap items-center gap-3 text-xs"><span className="text-slate-500">Cash {formatGmd(r.cashGmd)}</span><span className="font-semibold text-teal-800">Banked {formatGmd(r.bankedGmd)}</span><span className={(r.reconciliationDiffGmd ?? 0) < -2500 ? 'font-semibold text-amber-700' : 'font-semibold text-slate-700'}>Difference {formatGmd(r.reconciliationDiffGmd)}</span><span className="text-slate-400">Details ⌄</span></div></summary>
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3 sm:grid-cols-3 lg:grid-cols-6"><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Credit</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.creditSalesGmd)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Qmoney</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.qmoneyGmd)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Coupons</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.couponsGmd)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Waychit</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.waychitGmd)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Cheques</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.chequesGmd)}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Cash</p><p className="mt-1 text-xs font-semibold tabular-nums">{formatGmd(r.cashGmd)}</p></div></div><div className="flex justify-end border-t border-slate-100 px-3 py-2"><button type="button" onClick={() => onInspectReport(r)} className="text-xs font-medium text-blue-700 hover:text-blue-900">Open source daily report</button></div></details>)}</div>
      </section>
    </div>
  );
}
