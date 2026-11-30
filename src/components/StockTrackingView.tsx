import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import {
  Branch,
  ItemCategory,
  StockItem,
  StockMovement,
} from '../types/chalo';
import { formatINR } from '../data/seedData';

interface StockTrackingViewProps {
  branches: Branch[];
  stock: StockItem[];
  movements: StockMovement[];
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
  onUpdateSellingPrice: (stockId: string, newPrice: number) => void;
}

const CATEGORIES: ItemCategory[] = [
  'Books',
  'Notebooks',
  'Uniforms',
  'Stationery',
  'Lab & Kits',
];

export const StockTrackingView: React.FC<StockTrackingViewProps> = ({
  branches,
  stock,
  movements,
  onAddStockPurchase,
  onUpdateSellingPrice,
}) => {
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'LOW_STOCK' | 'BELOW_COST'
  >('ALL');
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'register' | 'movements'>(
    'register'
  );
  const [showImport, setShowImport] = useState(false);

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  // Stock purchase entry form state
  const [impBranch, setImpBranch] = useState(branches[0]?.id || 'br-chn-main');
  const [impSku, setImpSku] = useState('');
  const [impName, setImpName] = useState('');
  const [impCat, setImpCat] = useState<ItemCategory>('Books');
  const [impVoucher, setImpVoucher] = useState('PUR-2501');
  const [impPurchase, setImpPurchase] = useState('220');
  const [impSelling, setImpSelling] = useState('290');
  const [impQty, setImpQty] = useState('60');

  const branchName = (id: string) =>
    branches.find((b) => b.id === id)?.name || id;

  const filteredStock = useMemo(() => {
    return stock.filter((item) => {
      const inHand = item.openingQty + item.purchasedQty - item.issuedQty;
      const belowCost = item.sellingPrice < item.purchasePrice;
      const lowStock = inHand <= item.reorderLevel;

      if (branchFilter !== 'ALL' && item.branchId !== branchFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter)
        return false;
      if (statusFilter === 'LOW_STOCK' && !lowStock) return false;
      if (statusFilter === 'BELOW_COST' && !belowCost) return false;
      if (
        query &&
        !item.name.toLowerCase().includes(query.toLowerCase()) &&
        !item.sku.toLowerCase().includes(query.toLowerCase()) &&
        !item.purchaseVoucherRef.toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [stock, branchFilter, categoryFilter, statusFilter, query]);

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      if (branchFilter !== 'ALL' && m.branchId !== branchFilter) return false;
      if (
        query &&
        !m.itemName.toLowerCase().includes(query.toLowerCase()) &&
        !m.sku.toLowerCase().includes(query.toLowerCase()) &&
        !m.reference.toLowerCase().includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [movements, branchFilter, query]);

  const kpis = useMemo(() => {
    const scope =
      branchFilter === 'ALL'
        ? stock
        : stock.filter((s) => s.branchId === branchFilter);
    return scope.reduce(
      (acc, item) => {
        const inHand = item.openingQty + item.purchasedQty - item.issuedQty;
        return {
          opening: acc.opening + item.openingQty,
          purchased: acc.purchased + item.purchasedQty,
          issued: acc.issued + item.issuedQty,
          inHand: acc.inHand + inHand,
          handValueSelling:
            acc.handValueSelling + inHand * item.sellingPrice,
          handValueCost: acc.handValueCost + inHand * item.purchasePrice,
        };
      },
      {
        opening: 0,
        purchased: 0,
        issued: 0,
        inHand: 0,
        handValueSelling: 0,
        handValueCost: 0,
      }
    );
  }, [stock, branchFilter]);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!impSku.trim() || !impName.trim()) return;
    onAddStockPurchase({
      branchId: impBranch,
      sku: impSku.trim().toUpperCase(),
      name: impName.trim(),
      category: impCat,
      purchasePrice: Math.max(1, Number(impPurchase) || 100),
      sellingPrice: Math.max(1, Number(impSelling) || 120),
      qty: Math.max(1, Number(impQty) || 10),
      purchaseVoucher: impVoucher.trim() || 'PUR-NEW',
    });
    setImpSku('');
    setImpName('');
    setShowImport(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-gradient-to-r from-violet-700 via-indigo-700 to-sky-600 p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-violet-200">
              Chalo Stock Tracking · Purchase Entry to Counter Issue
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Stock in Hand &amp; Movement Ledger
            </h1>
            <p className="text-sm text-indigo-100 max-w-2xl">
              Track opening balances, purchase stock with selling prices, student counter issues, and real-time closing stock across every branch.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-indigo-900 text-sm font-semibold hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Purchase Stock
          </button>
        </div>
      </div>

      {/* 4 Colourful Stock KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-sky-500 to-cyan-400" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Opening + Purchased Stock
              </span>
              <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <Boxes className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {(kpis.opening + kpis.purchased).toLocaleString('en-IN')} u
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono-num">
              Opening {kpis.opening.toLocaleString('en-IN')} + Purchased{' '}
              {kpis.purchased.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Issued at Student Counter
              </span>
              <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {kpis.issued.toLocaleString('en-IN')} u
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Delivered against student QR ID scans
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Closing Stock in Hand
              </span>
              <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {kpis.inHand.toLocaleString('en-IN')} u
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono-num">
              Selling Valuation {formatINR(kpis.handValueSelling)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Purchase Cost vs Margin
              </span>
              <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <ClipboardList className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(kpis.handValueCost)}
            </p>
            <p className="mt-1 text-xs text-emerald-700 font-mono-num font-semibold">
              Est. Margin +{formatINR(kpis.handValueSelling - kpis.handValueCost)}
            </p>
          </div>
        </div>
      </div>

      {/* Purchase Stock Entry Drawer */}
      {showImport && (
        <form
          onSubmit={handleImportSubmit}
          className="bg-white rounded-xl border border-indigo-200 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">
              Add Purchase Stock into ChaloSchools
            </h2>
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Branch
            </label>
            <select
              value={impBranch}
              onChange={(e) => setImpBranch(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SKU Code
            </label>
            <input
              type="text"
              required
              value={impSku}
              onChange={(e) => setImpSku(e.target.value)}
              placeholder="e.g. BK-205"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono-num"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Item Description
            </label>
            <input
              type="text"
              required
              value={impName}
              onChange={(e) => setImpName(e.target.value)}
              placeholder="e.g. Term 3 Science Lab Workbook"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              value={impCat}
              onChange={(e) => setImpCat(e.target.value as ItemCategory)}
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
              value={impVoucher}
              onChange={(e) => setImpVoucher(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase / Selling Price (₹)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={impPurchase}
                onChange={(e) => setImpPurchase(e.target.value)}
                placeholder="Cost"
                className="w-1/2 px-2.5 py-2 text-xs rounded-lg border border-slate-300 font-mono-num"
              />
              <input
                type="number"
                min={1}
                value={impSelling}
                onChange={(e) => setImpSelling(e.target.value)}
                placeholder="Sell"
                className="w-1/2 px-2.5 py-2 text-xs rounded-lg border border-slate-300 font-mono-num"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Qty Purchased
              </label>
              <input
                type="number"
                min={1}
                value={impQty}
                onChange={(e) => setImpQty(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 whitespace-nowrap"
            >
              Save Stock
            </button>
          </div>
        </form>
      )}

      {/* Filter & Sub-tab Bar */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex p-1 rounded-lg bg-slate-100 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stock in Hand Register
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('movements')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'movements'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Movement Audit Trail ({filteredMovements.length})
              </button>
            </div>

            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700"
            >
              <option value="ALL">All 5 Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.name}
                </option>
              ))}
            </select>

            {activeTab === 'register' && (
              <>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as 'ALL' | 'LOW_STOCK' | 'BELOW_COST'
                    )
                  }
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 font-medium text-slate-700"
                >
                  <option value="ALL">All Control States</option>
                  <option value="LOW_STOCK">Low Stock Alerts</option>
                  <option value="BELOW_COST">Below Cost Blocked</option>
                </select>
              </>
            )}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU, item, ref..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'register' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Item &amp; SKU</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Purchase Ref</th>
                  <th className="py-3 px-4 text-right">Opening</th>
                  <th className="py-3 px-4 text-right">Purchased In</th>
                  <th className="py-3 px-4 text-right">Counter Out</th>
                  <th className="py-3 px-4 text-right">In Hand</th>
                  <th className="py-3 px-4 text-right">Cost / Sell ₹</th>
                  <th className="py-3 px-4">Rule Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStock.map((item) => {
                  const inHand =
                    item.openingQty + item.purchasedQty - item.issuedQty;
                  const belowCost = item.sellingPrice < item.purchasePrice;
                  const lowStock = inHand <= item.reorderLevel;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.sku} · {item.category}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700">
                        {branchName(item.branchId)}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono-num text-slate-600">
                        {item.purchaseVoucherRef}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                        {item.openingQty}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-sky-700 font-medium">
                        +{item.purchasedQty}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-emerald-700 font-medium">
                        -{item.issuedQty}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                        {inHand} u
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs">
                        <span className="text-slate-500">
                          {formatINR(item.purchasePrice)}
                        </span>{' '}
                        /{' '}
                        {editingPriceId === item.id ? (
                          <span className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(e.target.value)}
                              className="w-16 px-1.5 py-0.5 rounded border border-indigo-400 text-right font-mono-num"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const v = Number(priceDraft);
                                if (v > 0) onUpdateSellingPrice(item.id, v);
                                setEditingPriceId(null);
                              }}
                              className="px-2 py-0.5 rounded bg-indigo-600 text-white font-semibold"
                            >
                              Save
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(item.id);
                              setPriceDraft(String(item.sellingPrice));
                            }}
                            className={`font-bold underline decoration-dotted ${
                              belowCost ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {formatINR(item.sellingPrice)}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {belowCost ? (
                          <span className="inline-flex items-center gap-1 text-rose-600">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Blocked (&lt; Cost)
                          </span>
                        ) : lowStock ? (
                          <span className="text-amber-600">
                            Low (Min {item.reorderLevel})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Item &amp; SKU</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Reference &amp; Operator</th>
                  <th className="py-3 px-4 text-right">Qty Change</th>
                  <th className="py-3 px-4 text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMovements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {m.timestamp}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-800">
                      {branchName(m.branchId)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{m.itemName}</p>
                      <p className="text-xs text-slate-500 font-mono-num">
                        {m.sku}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {m.movementType === 'STOCK_PURCHASE' ? (
                        <span className="inline-flex items-center gap-1 text-sky-700">
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          Stock Purchase In
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          Counter Issue
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{m.reference}</p>
                      <p>{m.actorName}</p>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-bold ${
                        m.qtyDelta > 0 ? 'text-sky-700' : 'text-rose-600'
                      }`}
                    >
                      {m.qtyDelta > 0 ? `+${m.qtyDelta}` : m.qtyDelta} u
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                      {m.balanceAfter} u
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
