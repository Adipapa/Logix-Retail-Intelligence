import { useEffect, useState } from 'react';
import { formatLitres, formatNumber, formatPercent, sumNullable } from '../lib/formatters';
import type { DailyReport, FuelFilter, Station } from '../types/logix';

interface StockControlViewProps {
  reports: DailyReport[];
  stations: Station[];
  fuelFilter: FuelFilter;
  onInspectReport: (report: DailyReport) => void;
}


function TankVisual({ label, litres, capacity, tone, source, referenceOnly = false }: {
  label: string; litres: number | null; capacity: number;
  tone: 'pms' | 'ago'; source: string; referenceOnly?: boolean;
}) {
  const hasCapacity = Number.isFinite(capacity) && capacity > 0;
  const percent = hasCapacity && litres !== null ? (litres / capacity) * 100 : null;
  const targetFill = percent === null ? 0 : Math.max(0, Math.min(100, percent));
  const [fill, setFill] = useState(0);
  useEffect(() => { const frame = window.requestAnimationFrame(() => setFill(targetFill)); return () => window.cancelAnimationFrame(frame); }, [targetFill]);
  const liquid = tone === 'pms' ? 'bg-green-600' : 'bg-yellow-400';
  const textTone = tone === 'pms' ? 'text-green-800' : 'text-yellow-800';
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 min-w-0">
      <div className="relative h-24 w-14 shrink-0 overflow-hidden rounded-t-xl rounded-b-lg border-[3px] border-slate-400 bg-white">
        <div className={`absolute inset-x-0 bottom-0 ${liquid} opacity-80 transition-[height] duration-[1800ms] ease-out`} style={{ height: `${fill}%` }} />
        <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-400/70" />
        <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-slate-400/50" />
      </div>
      <div className="min-w-0">
        <div className={`text-xs font-semibold ${textTone}`}>{label}</div>
        <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">{litres === null ? '—' : `${Math.round(litres).toLocaleString()} L`}</div>
        <div className="mt-1 text-[11px] text-slate-500">{source}</div>
        <div className="mt-1 text-[10px] text-slate-500">
          {percent === null ? "Level unavailable" : referenceOnly ? `${percent.toFixed(1)}% relative level · capacity not configured` : `${percent.toFixed(1)}% of ${Math.round(capacity).toLocaleString()} L`}
        </div>
      </div>
    </div>
  );
}

export function StockControlView({ reports, stations, fuelFilter, onInspectReport }: StockControlViewProps) {
  const showPms = fuelFilter === 'ALL' || fuelFilter === 'PMS';
  const showAgo = fuelFilter === 'ALL' || fuelFilter === 'AGO';
  const stationById = new Map(stations.map((station) => [station.stationId, station]));

  const pmsReceipts = sumNullable(reports.map((r) => r.pmsReceipts));
  const pmsNetDiff = sumNullable(reports.map((r) => r.pmsStockDiff));
  const agoReceipts = sumNullable(reports.map((r) => r.agoReceipts));
  const agoNetDiff = sumNullable(reports.map((r) => r.agoStockDiff));

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {showPms && (
          <>
            <div className="bg-white border border-slate-200 rounded-md p-4">
              <div className="text-xs text-slate-500">PMS Receipts (Filtered)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-teal-800">
                {formatLitres(pmsReceipts)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-md p-4">
              <div className="text-xs text-slate-500">PMS Cumulative Stock Diff</div>
              <div
                className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
                  pmsNetDiff < -500 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {formatLitres(pmsNetDiff)}
              </div>
            </div>
          </>
        )}
        {showAgo && (
          <>
            <div className="bg-white border border-slate-200 rounded-md p-4">
              <div className="text-xs text-slate-500">AGO Receipts (Filtered)</div>
              <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-800">
                {formatLitres(agoReceipts)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-md p-4">
              <div className="text-xs text-slate-500">AGO Cumulative Stock Diff</div>
              <div
                className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
                  agoNetDiff < -500 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {formatLitres(agoNetDiff)}
              </div>
            </div>
          </>
        )}
      </section>

      {(() => {
        const latestByStation = new Map<string, DailyReport>();
        for (const report of reports) {
          const hasPmsLevel = report.pmsClosingStock != null || report.pmsTheoreticalStock != null || (report.pmsOpeningStock != null && report.pmsReceipts != null && report.pmsTotalLitres != null);
          const hasAgoLevel = report.agoClosingStock != null || report.agoTheoreticalStock != null || (report.agoOpeningStock != null && report.agoReceipts != null && report.agoTotalLitres != null);
          if (!hasPmsLevel && !hasAgoLevel) continue;
          const key = report.stationName.trim().toLowerCase();
          const previous = latestByStation.get(key);
          if (!previous || report.reportDate > previous.reportDate) latestByStation.set(key, report);
        }
        const latest = [...latestByStation.values()].sort((a, b) => a.stationName.localeCompare(b.stationName));
        const levelFor = (report: DailyReport, product: 'pms' | 'ago') => product === 'pms' ? (report.pmsClosingStock ?? report.pmsTheoreticalStock ?? (report.pmsOpeningStock != null && report.pmsReceipts != null && report.pmsTotalLitres != null ? report.pmsOpeningStock + report.pmsReceipts - report.pmsTotalLitres + (report.pmsReturnToTankLitres ?? 0) : null)) : (report.agoClosingStock ?? report.agoTheoreticalStock ?? (report.agoOpeningStock != null && report.agoReceipts != null && report.agoTotalLitres != null ? report.agoOpeningStock + report.agoReceipts - report.agoTotalLitres + (report.agoReturnToTankLitres ?? 0) : null));
        const maxPmsLevel = Math.max(1, ...latest.map(r => levelFor(r, 'pms') ?? 0));
        const maxAgoLevel = Math.max(1, ...latest.map(r => levelFor(r, 'ago') ?? 0));
        return (
          <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Station Tank Monitoring</h2>
                <p className="mt-1 text-xs text-slate-500">Latest stock-control reading in the selected period. Uses dip closing stock when available, otherwise theoretical closing stock.</p>
              </div>
              <span className="text-xs text-slate-500">{latest.length} stations</span>
            </div>
            {latest.length === 0 ? (
              <div className="rounded-md bg-slate-50 p-6 text-center text-sm text-slate-500">No stock-control readings are available for the selected filters.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {latest.map((report) => {
                  const pmsCalculated = report.pmsOpeningStock != null && report.pmsReceipts != null && report.pmsTotalLitres != null ? report.pmsOpeningStock + report.pmsReceipts - report.pmsTotalLitres + (report.pmsReturnToTankLitres ?? 0) : null;
                  const agoCalculated = report.agoOpeningStock != null && report.agoReceipts != null && report.agoTotalLitres != null ? report.agoOpeningStock + report.agoReceipts - report.agoTotalLitres + (report.agoReturnToTankLitres ?? 0) : null;
                  const pmsLevel = report.pmsClosingStock ?? report.pmsTheoreticalStock ?? pmsCalculated;
                  const agoLevel = report.agoClosingStock ?? report.agoTheoreticalStock ?? agoCalculated;
                  const hasPmsReading = typeof pmsLevel === 'number' && Number.isFinite(pmsLevel);
                  const hasAgoReading = typeof agoLevel === 'number' && Number.isFinite(agoLevel);
                  return (
                    <div key={report.stationName} className="rounded-lg border border-slate-200 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <h3 className="text-sm font-semibold text-slate-900">{report.stationName}</h3>
                        <span className="whitespace-nowrap text-xs text-slate-500">{report.reportDate}</span>
                      </div>
                      {showPms && hasPmsReading && <TankVisual label="PMS" litres={pmsLevel} capacity={stationById.get(report.stationId)?.tankCapacityPms || maxPmsLevel} referenceOnly={!stationById.get(report.stationId)?.tankCapacityPms} tone="pms" source={report.pmsClosingStock != null ? "Dip closing stock" : report.pmsTheoreticalStock != null ? "Theoretical stock" : "Calculated balance"} />}
                      {showAgo && hasAgoReading && <TankVisual label="AGO" litres={agoLevel} capacity={stationById.get(report.stationId)?.tankCapacityAgo || maxAgoLevel} referenceOnly={!stationById.get(report.stationId)?.tankCapacityAgo} tone="ago" source={report.agoClosingStock != null ? "Dip closing stock" : report.agoTheoreticalStock != null ? "Theoretical stock" : "Calculated balance"} />}
                      {(!showPms || !hasPmsReading) && (!showAgo || !hasAgoReading) && <p className="rounded-md bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">No tank reading available for this station in the selected period.</p>}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-slate-500">Fill percentages use each station's configured tank capacity. Where capacity is not configured, the stock volume is shown without a percentage. Readings are dip closing stock when available, otherwise theoretical stock.</p>
          </section>
        );
      })()}

      <section className="bg-white border border-slate-200 rounded-md p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daily Tank Stock Control & Variance Register
            </h2>
            <p className="text-xs text-slate-500">
              Theoretical stock = Opening + Receipts - Sales + Return-to-Tank; compared against dip closing stock
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{reports.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left py-3 pr-4 font-medium">Date</th>
                <th className="text-left py-3 px-3 font-medium">Station</th>
                {showPms && (
                  <>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">PMS Open</th>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">PMS Rec</th>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">PMS Theor</th>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">PMS Close</th>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">PMS Diff</th>
                    <th className="text-right py-3 px-3 font-medium text-teal-800">Ctrl %</th>
                  </>
                )}
                {showAgo && (
                  <>
                    <th className="text-right py-3 px-3 font-medium text-amber-800">AGO Open</th>
                    <th className="text-right py-3 px-3 font-medium text-amber-800">AGO Rec</th>
                    <th className="text-right py-3 px-3 font-medium text-amber-800">AGO Theor</th>
                    <th className="text-right py-3 px-3 font-medium text-amber-800">AGO Close</th>
                    <th className="text-right py-3 px-3 font-medium text-amber-800">AGO Diff</th>
                    <th className="text-right py-2 pl-2 font-medium text-amber-800">Ctrl %</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {[...reports].sort((a, b) => b.reportDate.localeCompare(a.reportDate)).slice(0, 50).map((r) => (
                <tr
                  key={r.reportId}
                  onClick={() => onInspectReport(r)}
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="py-3 pr-4 text-slate-900 whitespace-nowrap">{r.reportDate}</td>
                  <td className="py-3 px-3 font-sans text-slate-800 whitespace-nowrap">{r.stationName}</td>
                  {showPms && (
                    <>
                      <td className="py-3 px-3 text-right">{formatNumber(r.pmsOpeningStock)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.pmsReceipts)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.pmsTheoreticalStock)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.pmsClosingStock)}</td>
                      <td
                        className={`py-3 px-3 text-right font-medium ${
                          (r.pmsStockDiff ?? 0) < -35 ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(r.pmsStockDiff)}
                      </td>
                      <td className="py-3 px-3 text-right">{formatPercent(r.pmsStockControlRatio)}</td>
                    </>
                  )}
                  {showAgo && (
                    <>
                      <td className="py-3 px-3 text-right">{formatNumber(r.agoOpeningStock)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.agoReceipts)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.agoTheoreticalStock)}</td>
                      <td className="py-3 px-3 text-right">{formatNumber(r.agoClosingStock)}</td>
                      <td
                        className={`py-3 px-3 text-right font-medium ${
                          (r.agoStockDiff ?? 0) < -35 ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(r.agoStockDiff)}
                      </td>
                      <td className="py-2 pl-2 text-right">{formatPercent(r.agoStockControlRatio)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
