import React, { useState } from 'react';
import { DailyTrendPoint, ItemCategory } from '../types/chalo';
import { formatINR } from '../data/seedData';

export interface BranchChartDatum {
  branchId: string;
  code: string;
  name: string;
  online: number;
  cash: number;
  sales: number;
  stockValue: number;
}

export const BranchCollectionBarChart: React.FC<{
  data: BranchChartDatum[];
  onSelectBranch?: (branchId: string) => void;
}> = ({ data, onSelectBranch }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxTotal = Math.max(
    ...data.map((d) => d.online + d.cash + d.sales),
    1
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            Online Recharge
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            Cash Counter Recharge
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Counter Item Sales
          </span>
        </div>
        <span className="text-xs text-slate-500">Click any branch bar to drill down</span>
      </div>

      <div className="space-y-3.5 pt-1">
        {data.map((row, idx) => {
          const total = row.online + row.cash + row.sales;
          const onlinePct = (row.online / maxTotal) * 100;
          const cashPct = (row.cash / maxTotal) * 100;
          const salesPct = (row.sales / maxTotal) * 100;
          const isHovered = hoveredIdx === idx;

          return (
            <button
              key={row.branchId}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectBranch?.(row.branchId)}
              className={`w-full text-left rounded-lg p-2.5 transition-colors border ${
                isHovered
                  ? 'bg-sky-50/70 border-sky-200'
                  : 'bg-slate-50/60 border-transparent hover:border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-num text-xs font-semibold text-sky-700 bg-sky-100/80 px-2 py-0.5 rounded">
                    {row.code}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {row.name}
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs text-slate-500">
                    Stock:{' '}
                    <strong className="font-mono-num text-violet-700 font-semibold">
                      {formatINR(row.stockValue)}
                    </strong>
                  </span>
                  <span className="font-mono-num text-sm font-bold text-slate-900">
                    {formatINR(total)}
                  </span>
                </div>
              </div>

              <div className="h-3.5 w-full rounded-md bg-slate-200/70 overflow-hidden flex">
                <div
                  style={{ width: `${onlinePct}%` }}
                  className="bg-sky-500 transition-all duration-300"
                  title={`Online Recharge: ${formatINR(row.online)}`}
                />
                <div
                  style={{ width: `${cashPct}%` }}
                  className="bg-amber-500 transition-all duration-300"
                  title={`Cash Recharge: ${formatINR(row.cash)}`}
                />
                <div
                  style={{ width: `${salesPct}%` }}
                  className="bg-emerald-500 transition-all duration-300"
                  title={`Counter Sales: ${formatINR(row.sales)}`}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-mono-num">
                <span>Online {formatINR(row.online)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Cash {row.cash === 0 ? 'OFF (₹0)' : formatINR(row.cash)}
                </span>
                <span aria-hidden="true">·</span>
                <span>Counter Sales {formatINR(row.sales)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const DailyCollectionChart: React.FC<{
  points: DailyTrendPoint[];
}> = ({ points }) => {
  const [activeIdx, setActiveIdx] = useState<number>(points.length - 1);
  const maxVal = Math.max(
    ...points.map((p) => p.onlineRecharge + p.cashRecharge + p.counterSales),
    1
  );

  const chartHeight = 160;
  const activePoint = points[activeIdx] || points[points.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Selected Day ({activePoint.day})
          </p>
          <p className="font-mono-num text-xl font-bold text-slate-900">
            {formatINR(
              activePoint.onlineRecharge +
                activePoint.cashRecharge +
                activePoint.counterSales
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
          <span className="text-sky-700 font-semibold">
            Online {formatINR(activePoint.onlineRecharge)}
          </span>
          <span className="text-slate-300">/</span>
          <span className="text-amber-700 font-semibold">
            Cash {formatINR(activePoint.cashRecharge)}
          </span>
          <span className="text-slate-300">/</span>
          <span className="text-emerald-700 font-semibold">
            Sales {formatINR(activePoint.counterSales)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2.5 items-end pt-2" style={{ height: chartHeight + 36 }}>
        {points.map((pt, idx) => {
          const total = pt.onlineRecharge + pt.cashRecharge + pt.counterSales;
          const totalH = Math.max(Math.round((total / maxVal) * chartHeight), 12);
          const onlineH = Math.round((pt.onlineRecharge / total) * totalH);
          const cashH = Math.round((pt.cashRecharge / total) * totalH);
          const salesH = Math.max(totalH - onlineH - cashH, 4);
          const isSelected = idx === activeIdx;

          return (
            <button
              key={pt.day}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
              className={`flex flex-col items-center justify-end gap-2 rounded-lg p-1.5 transition-colors ${
                isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
              }`}
            >
              <div
                className="w-full max-w-[36px] flex flex-col-reverse rounded-md overflow-hidden"
                style={{ height: totalH }}
              >
                <div style={{ height: onlineH }} className="bg-sky-500 w-full" />
                <div style={{ height: cashH }} className="bg-amber-400 w-full" />
                <div style={{ height: salesH }} className="bg-emerald-500 w-full" />
              </div>
              <span
                className={`text-xs font-medium ${
                  isSelected ? 'text-indigo-700 font-bold' : 'text-slate-500'
                }`}
              >
                {pt.day}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export interface CategoryStockSlice {
  category: ItemCategory;
  units: number;
  valueSelling: number;
  valuePurchase: number;
}

const CATEGORY_COLORS: Record<ItemCategory, { hex: string; bgClass: string }> = {
  Books: { hex: '#0EA5E9', bgClass: 'bg-sky-500' },
  Notebooks: { hex: '#8B5CF6', bgClass: 'bg-violet-500' },
  Uniforms: { hex: '#10B981', bgClass: 'bg-emerald-500' },
  Stationery: { hex: '#F97316', bgClass: 'bg-orange-500' },
  'Lab & Kits': { hex: '#EC4899', bgClass: 'bg-pink-500' },
};

export const CategoryStockDonut: React.FC<{
  slices: CategoryStockSlice[];
}> = ({ slices }) => {
  const totalValue = slices.reduce((acc, s) => acc + s.valueSelling, 0);
  const totalUnits = slices.reduce((acc, s) => acc + s.units, 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="18"
          />
          {slices.map((slice) => {
            const pct = totalValue > 0 ? slice.valueSelling / totalValue : 0;
            const dashLength = pct * circumference;
            const dashOffset = -runningOffset;
            runningOffset += dashLength;
            return (
              <circle
                key={slice.category}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={CATEGORY_COLORS[slice.category].hex}
                strokeWidth="18"
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-[11px] font-medium text-slate-500">In Hand</span>
          <span className="font-mono-num text-base font-bold text-slate-900">
            {totalUnits.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-slate-500">units</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices.map((slice) => {
          const pct =
            totalValue > 0
              ? Math.round((slice.valueSelling / totalValue) * 100)
              : 0;
          return (
            <div key={slice.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm ${
                      CATEGORY_COLORS[slice.category].bgClass
                    }`}
                  />
                  {slice.category}
                </span>
                <span className="font-mono-num text-slate-900 font-semibold">
                  {slice.units} u · {formatINR(slice.valueSelling)} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${CATEGORY_COLORS[slice.category].bgClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
