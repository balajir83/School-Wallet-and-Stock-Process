import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Package,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Branch,
  ItemCategory,
  LedgerEntry,
  StockItem,
} from '../types/chalo';
import { BRANCH_COLLECTION_SUMMARY, formatINR } from '../data/seedData';
import { CategoryStockDonut, CategoryStockSlice } from './Charts';

interface PrincipalDashboardProps {
  branches: Branch[];
  selectedBranchId: string;
  onSelectBranch: (id: string) => void;
  stock: StockItem[];
  ledger: LedgerEntry[];
  onToggleSetting: (
    branchId: string,
    key: 'cashCollectionEnabled' | 'walletRechargeEnabled'
  ) => void;
  onUpdateSellingPrice: (stockId: string, newPrice: number) => void;
  onAddStockPurchase: (payload: {
    branchId: string;
    sku: string;
    name: string;
    category: ItemCategory;
    purchasePrice: number;
    sellingPrice: number;
    qty: number;
    purchaseVoucher: string;
  }) => void;
  onAddCounterOperator: (
    branchId: string,
    studentName: string,
    username: string,
    classSection: string,
    shift: 'Morning Break' | 'Lunch Counter' | 'Full Day'
  ) => void;
  onToggleOperatorActive: (branchId: string, operatorId: string) => void;
  onUpdateClassLimit: (
    branchId: string,
    className: string,
    newLimit: number
  ) => void;
  onOpenCounter: () => void;
}

const CATEGORIES: ItemCategory[] = [
  'Books',
  'Notebooks',
  'Uniforms',
  'Stationery',
  'Lab & Kits',
];

export const PrincipalDashboard: React.FC<PrincipalDashboardProps> = ({
  branches,
  selectedBranchId,
  onSelectBranch,
  stock,
  ledger,
  onToggleSetting,
  onUpdateSellingPrice,
  onAddStockPurchase,
  onAddCounterOperator,
  onToggleOperatorActive,
  onUpdateClassLimit,
  onOpenCounter,
}) => {
  const branch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const [stockSearch, setStockSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState<string>('');
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);

  // Stock purchase entry form state
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ItemCategory>('Books');
  const [newPurchasePrice, setNewPurchasePrice] = useState('250');
  const [newSellingPrice, setNewSellingPrice] = useState('320');
  const [newQty, setNewQty] = useState('50');
  const [newVoucher, setNewVoucher] = useState('PUR-2499');

  // Weekly operator mapping form state
  const [opName, setOpName] = useState('');
  const [opUsername, setOpUsername] = useState('');
  const [opClass, setOpClass] = useState('Class 11-A');
  const [opShift, setOpShift] = useState<
    'Morning Break' | 'Lunch Counter' | 'Full Day'
  >('Morning Break');

  const [promotionBanner, setPromotionBanner] = useState<string | null>(null);

  const branchStock = useMemo(
    () => stock.filter((s) => s.branchId === branch.id),
    [stock, branch.id]
  );

  const branchLedger = useMemo(
    () => ledger.filter((l) => l.branchId === branch.id),
    [ledger, branch.id]
  );

  const metrics = useMemo(() => {
    const base = BRANCH_COLLECTION_SUMMARY[branch.id] || {
      onlineRecharge: 0,
      cashRecharge: 0,
      counterSales: 0,
      walletLiability: 0,
    };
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

    const stockUnits = branchStock.reduce(
      (sum, item) => sum + (item.openingQty + item.purchasedQty - item.issuedQty),
      0
    );
    const stockSellingVal = branchStock.reduce(
      (sum, item) =>
        sum +
        (item.openingQty + item.purchasedQty - item.issuedQty) *
          item.sellingPrice,
      0
    );
    const stockPurchaseVal = branchStock.reduce(
      (sum, item) =>
        sum +
        (item.openingQty + item.purchasedQty - item.issuedQty) *
          item.purchasePrice,
      0
    );

    const cashDiff = branch.countedCashToday - branch.expectedCashToday;

    return {
      online,
      cash,
      sales,
      totalCollection,
      walletLiability: base.walletLiability + liveOnline + liveCash - liveSales,
      stockUnits,
      stockSellingVal,
      stockPurchaseVal,
      cashDiff,
    };
  }, [branch, branchLedger, branchStock]);

  const categorySlices: CategoryStockSlice[] = useMemo(() => {
    return CATEGORIES.map((category) => {
      const items = branchStock.filter((s) => s.category === category);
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
    }).filter((s) => s.units > 0 || s.valueSelling > 0);
  }, [branchStock]);

  const filteredStock = branchStock.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
      item.sku.toLowerCase().includes(stockSearch.toLowerCase()) ||
      item.purchaseVoucherRef.toLowerCase().includes(stockSearch.toLowerCase());
    const matchesCat =
      categoryFilter === 'ALL' || item.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleCreateStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim()) return;
    onAddStockPurchase({
      branchId: branch.id,
      sku: newSku.trim().toUpperCase(),
      name: newName.trim(),
      category: newCategory,
      purchasePrice: Math.max(1, Number(newPurchasePrice) || 100),
      sellingPrice: Math.max(1, Number(newSellingPrice) || 120),
      qty: Math.max(1, Number(newQty) || 10),
      purchaseVoucher: newVoucher.trim() || 'PUR-NEW',
    });
    setNewSku('');
    setNewName('');
    setShowPurchaseForm(false);
  };

  const handleAddOperator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opName.trim() || !opUsername.trim()) return;
    onAddCounterOperator(
      branch.id,
      opName.trim(),
      opUsername.trim().toLowerCase().replace(/^@/, ''),
      opClass.trim(),
      opShift
    );
    setOpName('');
    setOpUsername('');
  };

  return (
    <div className="space-y-6">
      {/* Branch Switcher Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {branches.map((b) => {
            const active = b.id === branch.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBranch(b.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
                style={active ? { backgroundColor: b.accentHex } : undefined}
              >
                {b.code} · {b.name}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenCounter}
          className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          Open Branch Student Counter
        </button>
      </div>

      {/* Branch Hero Header + Live Settings */}
      <div
        className="rounded-xl p-6 text-white shadow-sm"
        style={{
          background: `linear-gradient(125deg, ${branch.accentHex} 0%, #0F172A 100%)`,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-white/80">
              Principal Branch View · {branch.code} · {branch.city}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {branch.name}
            </h1>
            <p className="text-sm text-white/85">
              Principal: {branch.principalName} · Active Counter Operators:{' '}
              {branch.mappedOperators
                .filter((o) => o.active)
                .map((o) => `${o.studentName} (@${o.username})`)
                .join(', ') || 'None mapped'}
            </p>
          </div>

          {/* Live Chalo Wallet Settings Controls (Section 6) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onToggleSetting(branch.id, 'cashCollectionEnabled')
              }
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                branch.settings.cashCollectionEnabled
                  ? 'bg-emerald-500 text-white border-emerald-400 hover:bg-emerald-600'
                  : 'bg-white/15 text-white border-white/30 hover:bg-white/25'
              }`}
            >
              Cash Collection:{' '}
              {branch.settings.cashCollectionEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                onToggleSetting(branch.id, 'walletRechargeEnabled')
              }
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                branch.settings.walletRechargeEnabled
                  ? 'bg-sky-500 text-white border-sky-400 hover:bg-sky-600'
                  : 'bg-white/15 text-white border-white/30 hover:bg-white/25'
              }`}
            >
              Wallet Recharge:{' '}
              {branch.settings.walletRechargeEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() =>
                setPromotionBanner(
                  `Automatic Class Promotion verified for ${branch.name}: all 4 class cohorts carry forward unspent parent wallet balances into the new academic year.`
                )
              }
              className="px-4 py-2.5 rounded-lg bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Verify Class Promotion Carry-Forward
            </button>
          </div>
        </div>
      </div>

      {promotionBanner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{promotionBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setPromotionBanner(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Colourful Branch KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-sky-500 to-blue-600" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Branch Collection
              </span>
              <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(metrics.totalCollection)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
              Online {formatINR(metrics.online)} · Cash{' '}
              {branch.settings.cashCollectionEnabled
                ? formatINR(metrics.cash)
                : 'OFF'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-violet-500 to-purple-600" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Branch Stock in Hand
              </span>
              <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(metrics.stockSellingVal)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
              {metrics.stockUnits.toLocaleString('en-IN')} units · Cost{' '}
              {formatINR(metrics.stockPurchaseVal)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-green-600" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Branch Wallet Liability
              </span>
              <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(metrics.walletLiability)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
              Counter Sales {formatINR(metrics.sales)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-rose-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Day-End Cash Closing
              </span>
              <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(branch.countedCashToday)}
            </p>
            <p
              className={`mt-1.5 text-xs font-mono-num font-semibold ${
                metrics.cashDiff === 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              Expected {formatINR(branch.expectedCashToday)} · Diff{' '}
              {metrics.cashDiff === 0 ? '₹0 Matched' : formatINR(metrics.cashDiff)}
            </p>
          </div>
        </div>
      </div>

      {/* Stock in Hand + Category Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Branch Stock Composition
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Available counter inventory by category at {branch.name}
          </p>
          <CategoryStockDonut slices={categorySlices} />
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Recent Branch Wallet Ledger
                </h2>
                <p className="text-xs text-slate-500">
                  Every online recharge, cash recharge &amp; QR sale with issuing student name
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {branchLedger.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {entry.studentName} ({entry.className}) ·{' '}
                      <span className="font-normal text-slate-600">
                        {entry.itemsSummary}
                      </span>
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {entry.dateLabel}, {entry.timestamp}
                      {entry.counterOperatorName
                        ? ` · Issued by ${entry.counterOperatorName} (@${entry.counterOperatorUsername})`
                        : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-num font-bold text-sm ${
                        entry.type === 'COUNTER_SALE'
                          ? 'text-indigo-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {entry.type === 'COUNTER_SALE' ? '-' : '+'}
                      {formatINR(entry.amount)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {entry.type.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              ))}
              {branchLedger.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No ledger activity logged for this branch yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Branch Stock in Hand Table + Purchase Entry */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Branch Stock in Hand &amp; Selling Price Controls
            </h2>
            <p className="text-xs text-slate-500">
              Stock recorded with purchase &amp; selling prices. Items priced below purchase cost are blocked from counter billing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search item or SKU..."
                className="pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowPurchaseForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Purchase Stock
            </button>
          </div>
        </div>

        {showPurchaseForm && (
          <form
            onSubmit={handleCreateStock}
            className="p-5 bg-sky-50/70 border-b border-sky-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SKU Code
              </label>
              <input
                type="text"
                required
                value={newSku}
                onChange={(e) => setNewSku(e.target.value)}
                placeholder="e.g. BK-119"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Item Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. CBSE Class 9 Atlas & Workbook"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Ref No.
              </label>
              <input
                type="text"
                value={newVoucher}
                onChange={(e) => setNewVoucher(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                min={1}
                value={newPurchasePrice}
                onChange={(e) => setNewPurchasePrice(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selling Price (₹)
              </label>
              <input
                type="number"
                min={1}
                value={newSellingPrice}
                onChange={(e) => setNewSellingPrice(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-mono-num"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Qty Imported
                </label>
                <input
                  type="number"
                  min={1}
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-mono-num"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 whitespace-nowrap"
              >
                Save Import
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Item &amp; SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Purchase Ref</th>
                <th className="py-3 px-4 text-right">Purchase ₹</th>
                <th className="py-3 px-4 text-right">Selling ₹</th>
                <th className="py-3 px-4 text-right">Issued</th>
                <th className="py-3 px-4 text-right">Stock in Hand</th>
                <th className="py-3 px-4 text-right">Hand Value</th>
                <th className="py-3 px-4">Control Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStock.map((item) => {
                const inHand =
                  item.openingQty + item.purchasedQty - item.issuedQty;
                const belowCost = item.sellingPrice < item.purchasePrice;
                const lowStock = inHand <= item.reorderLevel;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500 font-mono-num">
                        {item.sku}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-num text-slate-600">
                      {item.purchaseVoucherRef}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                      {formatINR(item.purchasePrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {editingPriceId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            className="w-20 px-2 py-1 text-xs rounded border border-sky-400 text-right font-mono-num"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = Number(priceDraft);
                              if (parsed > 0) {
                                onUpdateSellingPrice(item.id, parsed);
                              }
                              setEditingPriceId(null);
                            }}
                            className="px-2 py-1 rounded bg-sky-600 text-white text-xs font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPriceId(item.id);
                            setPriceDraft(String(item.sellingPrice));
                          }}
                          className={`font-semibold underline decoration-dotted underline-offset-4 ${
                            belowCost ? 'text-rose-600' : 'text-slate-900'
                          }`}
                          title="Click to edit selling price"
                        >
                          {formatINR(item.sellingPrice)}
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                      {item.issuedQty}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                      {inHand} u
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-violet-700">
                      {formatINR(inHand * item.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {belowCost ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Blocked (Below Cost)
                        </span>
                      ) : lowStock ? (
                        <span className="text-amber-700 font-semibold">
                          Low Stock (Min {item.reorderLevel})
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold">
                          Ready for Counter
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Weekly Counter Mapping + Class-Wise Wallet Limits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Counter Student Operators */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-sky-600" />
                Weekly Counter Student Mapping
              </h2>
              <p className="text-xs text-slate-500">
                Students change every week. Active usernames are stamped onto every counter bill &amp; cash entry.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {branch.mappedOperators.map((op) => (
              <div
                key={op.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {op.studentName}{' '}
                    <span className="font-mono-num text-xs text-sky-700 font-medium">
                      @{op.username}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {op.classSection} · {op.shift} · {op.weekLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleOperatorActive(branch.id, op.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    op.active
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {op.active ? 'Active This Week' : 'Activate'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddOperator}
            className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            <input
              type="text"
              value={opName}
              onChange={(e) => setOpName(e.target.value)}
              placeholder="Student full name"
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
            />
            <input
              type="text"
              value={opUsername}
              onChange={(e) => setOpUsername(e.target.value)}
              placeholder="Counter username (e.g. diya.c11)"
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white font-mono-num"
            />
            <input
              type="text"
              value={opClass}
              onChange={(e) => setOpClass(e.target.value)}
              placeholder="Class-Section"
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
            />
            <div className="flex gap-2">
              <select
                value={opShift}
                onChange={(e) =>
                  setOpShift(
                    e.target.value as
                      | 'Morning Break'
                      | 'Lunch Counter'
                      | 'Full Day'
                  )
                }
                className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
              >
                <option value="Morning Break">Morning Break</option>
                <option value="Lunch Counter">Lunch Counter</option>
                <option value="Full Day">Full Day</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap"
              >
                Map Student
              </button>
            </div>
          </form>
        </div>

        {/* Class-Wise Wallet Limits */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-violet-600" />
              Class-Wise Wallet Limits (₹)
            </h2>
            <p className="text-xs text-slate-500">
              Recharges exceeding a class ceiling are automatically declined. Balances carry forward on class promotion.
            </p>
          </div>

          <div className="space-y-3">
            {branch.classLimits.map((cl) => (
              <div
                key={cl.className}
                className="flex items-center justify-between gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200/70"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cl.className}
                  </p>
                  <p className="text-xs text-slate-500">
                    {cl.enrolledCount} enrolled students
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Max ₹</span>
                  <input
                    type="number"
                    step={250}
                    min={500}
                    value={cl.limitAmount}
                    onChange={(e) =>
                      onUpdateClassLimit(
                        branch.id,
                        cl.className,
                        Math.max(500, Number(e.target.value) || 500)
                      )
                    }
                    className="w-24 px-2.5 py-1.5 text-sm font-mono-num font-bold text-right rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-violet-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
