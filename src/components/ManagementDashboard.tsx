import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Coins,
  Package,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Branch,
  ItemCategory,
  LedgerEntry,
  StockItem,
} from '../types/chalo';
import {
  BRANCH_COLLECTION_SUMMARY,
  WEEKLY_TREND,
  formatINR,
} from '../data/seedData';
import {
  BranchChartDatum,
  BranchCollectionBarChart,
  CategoryStockDonut,
  CategoryStockSlice,
  DailyCollectionChart,
} from './Charts';

interface ManagementDashboardProps {
  branches: Branch[];
  stock: StockItem[];
  ledger: LedgerEntry[];
  onDrillToBranch: (branchId: string) => void;
  onOpenReports: () => void;
}

const CATEGORIES: ItemCategory[] = [
  'Books',
  'Notebooks',
  'Uniforms',
  'Stationery',
  'Lab & Kits',
];

export const ManagementDashboard: React.FC<ManagementDashboardProps> = ({
  branches,
  stock,
  ledger,
  onDrillToBranch,
  onOpenReports,
}) => {
  const [branchSearch, setBranchSearch] = useState('');

  // Compute live branch-by-branch totals combining baseline + live ledger transactions
  const branchMetrics = useMemo(() => {
    return branches.map((branch) => {
      const base = BRANCH_COLLECTION_SUMMARY[branch.id] || {
        onlineRecharge: 0,
        cashRecharge: 0,
        counterSales: 0,
        walletLiability: 0,
      };
      const branchLedger = ledger.filter((l) => l.branchId === branch.id);
      const liveOnline = branchLedger
        .filter((l) => l.type === 'RECHARGE_ONLINE')
        .reduce((s, l) => s + l.amount, 0);
      const liveCash = branchLedger
        .filter((l) => l.type === 'RECHARGE_CASH')
        .reduce((s, l) => s + l.amount, 0);
      const liveSales = branchLedger
        .filter((l) => l.type === 'COUNTER_SALE')
        .reduce((s, l) => s + l.amount, 0);

      const online = base.onlineRecharge + liveOnline;
      const cash = branch.settings.cashCollectionEnabled
        ? base.cashRecharge + liveCash
        : 0;
      const sales = base.counterSales + liveSales;
      const totalCollection = online + cash + sales;

      const branchStock = stock.filter((item) => item.branchId === branch.id);
      const stockUnits = branchStock.reduce(
        (sum, item) => sum + (item.openingQty + item.purchasedQty - item.issuedQty),
        0
      );
      const stockSellingValue = branchStock.reduce(
        (sum, item) =>
          sum +
          (item.openingQty + item.purchasedQty - item.issuedQty) *
            item.sellingPrice,
        0
      );
      const stockPurchaseValue = branchStock.reduce(
        (sum, item) =>
          sum +
          (item.openingQty + item.purchasedQty - item.issuedQty) *
            item.purchasePrice,
        0
      );
      const lowStockCount = branchStock.filter(
        (item) =>
          item.openingQty + item.purchasedQty - item.issuedQty <=
          item.reorderLevel
      ).length;
      const belowCostCount = branchStock.filter(
        (item) => item.sellingPrice < item.purchasePrice
      ).length;

      return {
        branch,
        online,
        cash,
        sales,
        totalCollection,
        walletLiability: base.walletLiability + liveOnline + liveCash - liveSales,
        stockUnits,
        stockSellingValue,
        stockPurchaseValue,
        lowStockCount,
        belowCostCount,
      };
    });
  }, [branches, stock, ledger]);

  const totals = useMemo(() => {
    return branchMetrics.reduce(
      (acc, m) => ({
        totalCollection: acc.totalCollection + m.totalCollection,
        online: acc.online + m.online,
        cash: acc.cash + m.cash,
        sales: acc.sales + m.sales,
        stockUnits: acc.stockUnits + m.stockUnits,
        stockSellingValue: acc.stockSellingValue + m.stockSellingValue,
        stockPurchaseValue: acc.stockPurchaseValue + m.stockPurchaseValue,
        walletLiability: acc.walletLiability + m.walletLiability,
        lowStockCount: acc.lowStockCount + m.lowStockCount,
        belowCostCount: acc.belowCostCount + m.belowCostCount,
      }),
      {
        totalCollection: 0,
        online: 0,
        cash: 0,
        sales: 0,
        stockUnits: 0,
        stockSellingValue: 0,
        stockPurchaseValue: 0,
        walletLiability: 0,
        lowStockCount: 0,
        belowCostCount: 0,
      }
    );
  }, [branchMetrics]);

  const chartData: BranchChartDatum[] = branchMetrics.map((m) => ({
    branchId: m.branch.id,
    code: m.branch.code,
    name: m.branch.name,
    online: m.online,
    cash: m.cash,
    sales: m.sales,
    stockValue: m.stockSellingValue,
  }));

  const categorySlices: CategoryStockSlice[] = useMemo(() => {
    return CATEGORIES.map((category) => {
      const items = stock.filter((s) => s.category === category);
      const units = items.reduce(
        (sum, i) => sum + (i.openingQty + i.purchasedQty - i.issuedQty),
        0
      );
      const valueSelling = items.reduce(
        (sum, i) =>
          sum + (i.openingQty + i.purchasedQty - i.issuedQty) * i.sellingPrice,
        0
      );
      const valuePurchase = items.reduce(
        (sum, i) =>
          sum + (i.openingQty + i.purchasedQty - i.issuedQty) * i.purchasePrice,
        0
      );
      return { category, units, valueSelling, valuePurchase };
    });
  }, [stock]);

  const filteredBranches = branchMetrics.filter(
    (m) =>
      m.branch.name.toLowerCase().includes(branchSearch.toLowerCase()) ||
      m.branch.code.toLowerCase().includes(branchSearch.toLowerCase()) ||
      m.branch.city.toLowerCase().includes(branchSearch.toLowerCase())
  );

  const mismatchesCount = ledger.filter(
    (l) => l.gatewayStatus === 'Mismatch'
  ).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner Strip */}
      <div className="rounded-xl bg-gradient-to-r from-[#0B3B5B] via-[#0E5E84] to-[#0891B2] p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-sky-200">
              ChaloSchools Management Console · {branches.length} Active Branches
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Group Collection &amp; Stock in Hand Overview
            </h1>
            <p className="text-sm text-sky-100/90 max-w-2xl">
              Consolidated prepaid wallet recharges, counter QR item sales, and
              stock-in-hand valuations across all campuses.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenReports}
              className="px-4 py-2.5 rounded-lg bg-white text-[#0B3B5B] text-sm font-semibold hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0"
            >
              View 5 Chalo Reports
            </button>
          </div>
        </div>
      </div>

      {/* 4 Colourful KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-sky-500 to-cyan-400" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total Group Collection
              </span>
              <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(totals.totalCollection)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
              Online {formatINR(totals.online)} · Cash {formatINR(totals.cash)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Stock in Hand (All Branches)
              </span>
              <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(totals.stockSellingValue)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
              {totals.stockUnits.toLocaleString('en-IN')} units · Cost{' '}
              {formatINR(totals.stockPurchaseValue)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Counter Sales Debited
              </span>
              <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(totals.sales)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              QR ID-card billing across {branches.length} student counters
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Parent Wallet Liability
              </span>
              <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(totals.walletLiability)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              Unspent balance across all parents · Carried on promotion
            </p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Branch-Wise Collection &amp; Stock Valuation
              </h2>
              <p className="text-xs text-slate-500">
                Compare Online Recharges, Cash Counter Recharges &amp; Item Sales per campus
              </p>
            </div>
          </div>
          <BranchCollectionBarChart
            data={chartData}
            onSelectBranch={onDrillToBranch}
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-900">
                7-Day Collection Velocity
              </h2>
              <p className="text-xs text-slate-500">
                Daily inflow split across all branches
              </p>
            </div>
            <DailyCollectionChart points={WEEKLY_TREND} />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Stock in Hand by Category
              </h2>
              <p className="text-xs text-slate-500">
                Group inventory split at selling value
              </p>
            </div>
            <CategoryStockDonut slices={categorySlices} />
          </div>
        </div>
      </div>

      {/* Control Checks Banner (if any alerts exist) */}
      {(totals.belowCostCount > 0 ||
        totals.lowStockCount > 0 ||
        mismatchesCount > 0) && (
        <div className="bg-white rounded-xl border border-amber-200 p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="h-10 w-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Group Controls &amp; Stock Watchlist
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {totals.belowCostCount} item priced below purchase cost
                  (blocked at counter) · {totals.lowStockCount} items at or below
                  reorder threshold · {mismatchesCount} gateway settlement
                  mismatch requiring reconciliation.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDrillToBranch('br-anna')}
              className="px-3.5 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
            >
              Inspect Anna Nagar Alert
            </button>
          </div>
        </div>
      )}

      {/* All-Branches Collection & Stock Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All Branches — Collection &amp; Stock in Hand Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Select any branch to switch into Principal branch-level governance
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={branchSearch}
              onChange={(e) => setBranchSearch(e.target.value)}
              placeholder="Search branch or city..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4 text-right">Online Recharge</th>
                <th className="py-3 px-4 text-right">Cash Collection</th>
                <th className="py-3 px-4 text-right">Counter Sales</th>
                <th className="py-3 px-4 text-right">Total Collection</th>
                <th className="py-3 px-4 text-right">Stock in Hand</th>
                <th className="py-3 px-4 text-right">Stock Value</th>
                <th className="py-3 px-4">Controls</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredBranches.map((m) => (
                <tr
                  key={m.branch.id}
                  className="hover:bg-sky-50/40 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: m.branch.accentHex }}
                      >
                        <Building2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {m.branch.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {m.branch.code} · {m.branch.principalName}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-sky-700 font-medium">
                    {formatINR(m.online)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num">
                    {m.branch.settings.cashCollectionEnabled ? (
                      <span className="text-amber-700 font-medium">
                        {formatINR(m.cash)}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Cash OFF</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-emerald-700 font-medium">
                    {formatINR(m.sales)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900">
                    {formatINR(m.totalCollection)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-slate-800">
                    {m.stockUnits.toLocaleString('en-IN')} u
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-violet-700">
                    {formatINR(m.stockSellingValue)}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {m.belowCostCount > 0 ? (
                      <span className="text-rose-600 font-semibold">
                        {m.belowCostCount} price block
                      </span>
                    ) : m.lowStockCount > 0 ? (
                      <span className="text-amber-600 font-semibold">
                        {m.lowStockCount} low stock
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-semibold">
                        Nominal
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDrillToBranch(m.branch.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-sky-600 hover:text-white text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Open Branch
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredBranches.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-sm text-slate-500">
                    No branches match &ldquo;{branchSearch}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
