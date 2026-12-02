import { useState } from 'react';
import { formatGmd, formatLitres, formatNumber } from '../lib/formatters';

export interface DualSeriesDatum {
  label: string;
  pmsValue: number;
  agoValue: number;
  secondaryNote?: string;
}

interface FuelComparisonChartProps {
  data: DualSeriesDatum[];
  unit: 'L' | 'GMD';
  showPms?: boolean;
  showAgo?: boolean;
  height?: number;
}

export function FuelComparisonChart({
  data,
  unit,
  showPms = true,
  showAgo = true,
  height = 240,
}: FuelComparisonChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center border border-dashed border-slate-200 rounded-md text-sm text-slate-500">
        No records match the current station and period filter.
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(showPms ? d.pmsValue : 0, showAgo ? d.agoValue : 0))
  );

  const svgWidth = Math.max(640, data.length * 36);
  const padLeft = 64;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / data.length;
  const barW = Math.min(18, Math.max(5, groupW * 0.34));

  const formatMetric = (val: number) =>
    unit === 'GMD' ? formatGmd(val) : formatLitres(val);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-5 text-xs text-slate-600">
          {showPms && (
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-green-700 inline-block" aria-hidden="true" />
              <span className="font-medium text-slate-800">PMS (Petrol)</span>
            </span>
          )}
          {showAgo && (
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-yellow-500 inline-block" aria-hidden="true" />
              <span className="font-medium text-slate-800">AGO (Diesel)</span>
            </span>
          )}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-slate-700">
            <span className="font-semibold text-slate-900">{data[hoveredIdx].label}</span>
            {showPms && <span> · PMS: {formatMetric(data[hoveredIdx].pmsValue)}</span>}
            {showAgo && <span> · AGO: {formatMetric(data[hoveredIdx].agoValue)}</span>}
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="w-full min-w-[540px]"
          style={{ height: `${height}px` }}
          role="img"
          aria-label="PMS and AGO comparison bar chart"
        >
          {ticks.map((t) => {
            const y = padTop + plotH * (1 - t);
            const labelVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {labelVal >= 1000000
                    ? `${(labelVal / 1000000).toFixed(1)}M`
                    : labelVal >= 1000
                    ? `${Math.round(labelVal / 1000)}k`
                    : labelVal}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + idx * groupW + groupW / 2;
            const pmsH = (d.pmsValue / maxVal) * plotH;
            const agoH = (d.agoValue / maxVal) * plotH;
            const isHovered = hoveredIdx === idx;
            const showLabel = data.length <= 16 || idx % Math.ceil(data.length / 12) === 0;

            return (
              <g
                key={d.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <rect
                    x={padLeft + idx * groupW}
                    y={padTop}
                    width={groupW}
                    height={plotH}
                    fill="#f1f5f9"
                  />
                )}
                {showPms && (
                  <rect
                    x={showAgo ? centerX - barW - 1 : centerX - barW / 2}
                    y={padTop + plotH - pmsH}
                    width={barW}
                    height={Math.max(1, pmsH)}
                    rx={1.5}
                    fill="#15803d"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
                  />
                )}
                {showAgo && (
                  <rect
                    x={showPms ? centerX + 1 : centerX - barW / 2}
                    y={padTop + plotH - agoH}
                    width={barW}
                    height={Math.max(1, agoH)}
                    rx={1.5}
                    fill="#eab308"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
                  />
                )}
                {showLabel && (
                  <text
                    x={centerX}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function DailyVolumeLineChart({ data, showPms = true, showAgo = true, height = 280 }: { data: DualSeriesDatum[]; showPms?: boolean; showAgo?: boolean; height?: number }) {
  if (!data.length) return <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">No daily volume records match these filters.</div>;
  const width = Math.max(680, data.length * 54), left = 58, right = 18, top = 22, bottom = 42;
  const plotW = width - left - right, plotH = height - top - bottom;
  const max = Math.max(1, ...data.flatMap(d => [showPms ? d.pmsValue : 0, showAgo ? d.agoValue : 0]));
  const x = (i: number) => left + (data.length === 1 ? plotW / 2 : i * plotW / (data.length - 1));
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const path = (key: "pmsValue" | "agoValue") => data.map((d,i) => `${i ? "L" : "M"} ${x(i)} ${y(d[key])}`).join(" ");
  const step = Math.max(1, Math.ceil(data.length / 12));
  return <div className="w-full"><div className="mb-3 flex flex-wrap gap-5 text-xs">{showPms && <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-green-700"/>PMS · Petrol</span>}{showAgo && <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-yellow-500"/>AGO · Diesel</span>}</div>
    <div className="overflow-x-auto"><svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[620px]" role="img" aria-label="Daily PMS and AGO sales volume line chart">
      {[0,.25,.5,.75,1].map(t => <g key={t}><line x1={left} x2={width-right} y1={y(max*t)} y2={y(max*t)} stroke="#e2e8f0"/><text x={left-8} y={y(max*t)+4} textAnchor="end" className="fill-slate-500 text-[10px]">{Math.round(max*t/1000)}k</text></g>)}
      {showPms && <path d={path("pmsValue")} fill="none" stroke="#15803d" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>}{showAgo && <path d={path("agoValue")} fill="none" stroke="#eab308" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>}
      {data.map((d,i) => <g key={d.label}>{showPms && <circle cx={x(i)} cy={y(d.pmsValue)} r="3.5" fill="#15803d"><title>{d.label} · PMS {formatLitres(d.pmsValue)}</title></circle>}{showAgo && <circle cx={x(i)} cy={y(d.agoValue)} r="3.5" fill="#eab308"><title>{d.label} · AGO {formatLitres(d.agoValue)}</title></circle>}{(i % step === 0 || i === data.length-1) && <text x={x(i)} y={height-12} textAnchor="middle" className="fill-slate-500 text-[10px]">{d.label}</text>}</g>)}
    </svg></div></div>;
}
export interface StationBarDatum {
  stationId: string;
  stationName: string;
  pmsLitres: number;
  agoLitres: number;
  totalSalesGmd: number;
  coveragePct: number;
}

export function StationComparisonBars({
  items,
  onSelectStation,
}: {
  items: StationBarDatum[];
  onSelectStation?: (stationId: string) => void;
}) {
  const maxLitres = Math.max(1, ...items.map((i) => i.pmsLitres + i.agoLitres));

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const total = item.pmsLitres + item.agoLitres;
        const pmsPct = (item.pmsLitres / maxLitres) * 100;
        const agoPct = (item.agoLitres / maxLitres) * 100;
        return (
          <div
            key={item.stationId}
            onClick={() => onSelectStation?.(item.stationId)}
            className={onSelectStation ? 'cursor-pointer group' : ''}
          >
            <div className="flex items-baseline justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {item.stationName}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {item.coveragePct.toFixed(0)}% coverage
                </span>
              </div>
              <div className="font-mono tabular-nums text-slate-700">
                {formatLitres(total)} · {formatGmd(item.totalSalesGmd)}
              </div>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-xs overflow-hidden flex">
              <div
                style={{ width: `${pmsPct}%` }}
                className="bg-green-700 h-full"
                title={`PMS: ${formatLitres(item.pmsLitres)}`}
              />
              <div
                style={{ width: `${agoPct}%` }}
                className="bg-yellow-500 h-full"
                title={`AGO: ${formatLitres(item.agoLitres)}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ShiftSplitBars({
  label,
  morning,
  afternoon,
  night,
  accentClass,
}: {
  label: string;
  morning: number;
  afternoon: number;
  night: number;
  accentClass: string;
}) {
  const total = Math.max(1, morning + afternoon + night);
  const mPct = (morning / total) * 100;
  const aPct = (afternoon / total) * 100;
  const nPct = (night / total) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold text-slate-900">{label}</span>
        <span className="font-mono tabular-nums text-slate-600">{formatLitres(morning + afternoon + night)}</span>
      </div>
      <div className="w-full h-3 bg-slate-100 rounded-xs overflow-hidden flex">
        <div style={{ width: `${mPct}%` }} className={`${accentClass} opacity-100 h-full`} />
        <div style={{ width: `${aPct}%` }} className={`${accentClass} opacity-75 h-full`} />
        <div style={{ width: `${nPct}%` }} className={`${accentClass} opacity-45 h-full`} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums text-slate-600">
        <div>Morning: {formatNumber(morning)} L ({mPct.toFixed(1)}%)</div>
        <div>Afternoon: {formatNumber(afternoon)} L ({aPct.toFixed(1)}%)</div>
        <div>Night: {formatNumber(night)} L ({nPct.toFixed(1)}%)</div>
      </div>
    </div>
  );
}


export interface StationVolumeDatum {
  stationName: string;
  pmsLitres: number;
  agoLitres: number;
  reportCount: number;
}

export function StationVolumeComparisonChart({ items }: { items: StationVolumeDatum[] }) {
  const maxVolume = Math.max(1, ...items.map((item) => item.pmsLitres + item.agoLitres));
  if (!items.length) {
    return <div className="rounded-md border border-dashed border-slate-200 px-4 py-10 text-center text-xs text-slate-500">
      No completed volume records match these filters.
    </div>;
  }
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
      <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-green-700" /> PMS (Petrol)</span>
      <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-yellow-500" /> AGO (Diesel)</span>
    </div>
    {items.map((item) => {
      const total = item.pmsLitres + item.agoLitres;
      const pmsWidth = (item.pmsLitres / maxVolume) * 100;
      const agoWidth = (item.agoLitres / maxVolume) * 100;
      return <div key={item.stationName} className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
          <span className="font-semibold text-slate-800">{item.stationName}
            <span className="ml-2 font-normal text-slate-400">{formatNumber(item.reportCount)} reports</span>
          </span>
          <span className="font-mono font-semibold tabular-nums text-slate-900">{formatLitres(total)}</span>
        </div>
        <div className="flex h-3.5 w-full overflow-hidden rounded-sm bg-slate-100" title={`PMS ${formatLitres(item.pmsLitres)} · AGO ${formatLitres(item.agoLitres)}`}>
          <div className="h-full bg-green-700" style={{ width: `${pmsWidth}%` }} />
          <div className="h-full bg-yellow-500" style={{ width: `${agoWidth}%` }} />
        </div>
        <div className="flex justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-500">
          <span>PMS {formatLitres(item.pmsLitres)}</span>
          <span>AGO {formatLitres(item.agoLitres)}</span>
        </div>
      </div>;
    })}
  </div>;
}
