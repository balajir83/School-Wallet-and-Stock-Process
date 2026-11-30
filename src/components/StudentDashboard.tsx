import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Coins,
  Lock,
  Package,
  QrCode,
  Search,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import {
  Branch,
  LedgerEntry,
  StockItem,
  StudentAccount,
} from '../types/chalo';
import { formatINR } from '../data/seedData';

interface StudentDashboardProps {
  branches: Branch[];
  selectedBranchId: string;
  onSelectBranch: (id: string) => void;
  stock: StockItem[];
  students: StudentAccount[];
  ledger: LedgerEntry[];
  onCompleteCounterSale: (payload: {
    branchId: string;
    studentId: string;
    operatorName: string;
    operatorUsername: string;
    cart: { stockId: string; qty: number }[];
  }) => void;
  onCompleteCashRecharge: (payload: {
    branchId: string;
    studentId: string;
    operatorName: string;
    operatorUsername: string;
    amount: number;
  }) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  branches,
  selectedBranchId,
  onSelectBranch,
  stock,
  students,
  ledger,
  onCompleteCounterSale,
  onCompleteCashRecharge,
}) => {
  const branch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const branchStudents = useMemo(
    () => students.filter((s) => s.branchId === branch.id),
    [students, branch.id]
  );

  const branchStock = useMemo(
    () => stock.filter((s) => s.branchId === branch.id),
    [stock, branch.id]
  );

  const branchLedger = useMemo(
    () => ledger.filter((l) => l.branchId === branch.id),
    [ledger, branch.id]
  );

  const activeOperators = branch.mappedOperators.filter((o) => o.active);
  const currentOperator =
    activeOperators[0] || branch.mappedOperators[0] || {
      studentName: 'Unassigned',
      username: 'counter.temp',
      classSection: 'N/A',
      shift: 'Full Day',
    };

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    branchStudents[0]?.id || ''
  );
  const [qrInput, setQrInput] = useState('');
  const [counterMode, setCounterMode] = useState<'sale' | 'recharge'>('sale');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cashAmount, setCashAmount] = useState<string>('500');
  const [stockQuery, setStockQuery] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Keep selected student synced when branch changes
  const activeStudent =
    branchStudents.find((s) => s.id === selectedStudentId) || branchStudents[0];

  const classLimitObj = activeStudent
    ? branch.classLimits.find((c) => c.className === activeStudent.className)
    : undefined;
  const classLimit = classLimitObj ? classLimitObj.limitAmount : 3000;

  // Today's counter collection metrics for this branch
  const todayStats = useMemo(() => {
    const todayEntries = branchLedger.filter((l) =>
      l.dateLabel.startsWith('Today')
    );
    const salesTotal = todayEntries
      .filter((l) => l.type === 'COUNTER_SALE')
      .reduce((s, l) => s + l.amount, 0);
    const cashTotal = todayEntries
      .filter((l) => l.type === 'RECHARGE_CASH')
      .reduce((s, l) => s + l.amount, 0);
    const onlineTotal = todayEntries
      .filter((l) => l.type === 'RECHARGE_ONLINE')
      .reduce((s, l) => s + l.amount, 0);

    const stockUnits = branchStock.reduce(
      (sum, i) => sum + (i.openingQty + i.purchasedQty - i.issuedQty),
      0
    );
    const stockValue = branchStock.reduce(
      (sum, i) =>
        sum + (i.openingQty + i.purchasedQty - i.issuedQty) * i.sellingPrice,
      0
    );

    return { salesTotal, cashTotal, onlineTotal, stockUnits, stockValue };
  }, [branchLedger, branchStock]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([stockId, qty]) => {
        const item = branchStock.find((s) => s.id === stockId);
        return item ? { item, qty } : null;
      })
      .filter(Boolean) as { item: StockItem; qty: number }[];
  }, [cart, branchStock]);

  const cartTotal = cartItems.reduce(
    (sum, ci) => sum + ci.item.sellingPrice * ci.qty,
    0
  );

  const handleQrScanLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = qrInput.trim().toLowerCase();
    if (!q) return;
    const match = branchStudents.find(
      (s) =>
        s.qrCode.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q)
    );
    if (match) {
      setSelectedStudentId(match.id);
      setFeedback({
        type: 'success',
        message: `ID card scanned: ${match.name} (${match.qrCode})`,
      });
    } else {
      setFeedback({
        type: 'error',
        message: `No student ID card matching "${qrInput}" in ${branch.name}.`,
      });
    }
  };

  const adjustCart = (stockId: string, delta: number, maxInHand: number) => {
    setCart((prev) => {
      const next = Math.max(0, Math.min(maxInHand, (prev[stockId] || 0) + delta));
      const updated = { ...prev, [stockId]: next };
      if (next === 0) delete updated[stockId];
      return updated;
    });
  };

  const handleCheckout = () => {
    if (!activeStudent) return;
    if (activeStudent.cardStatus === 'Frozen') {
      setFeedback({
        type: 'error',
        message: `Sale blocked: ${activeStudent.name}'s ID card is Frozen.`,
      });
      return;
    }
    if (cartItems.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Select at least one item from Stock in Hand to issue.',
      });
      return;
    }
    if (activeStudent.walletBalance < cartTotal) {
      setFeedback({
        type: 'error',
        message: `Sale blocked: Wallet balance (${formatINR(
          activeStudent.walletBalance
        )}) is less than bill (${formatINR(cartTotal)}).`,
      });
      return;
    }

    onCompleteCounterSale({
      branchId: branch.id,
      studentId: activeStudent.id,
      operatorName: currentOperator.studentName,
      operatorUsername: currentOperator.username,
      cart: cartItems.map((ci) => ({ stockId: ci.item.id, qty: ci.qty })),
    });
    setCart({});
    setFeedback({
      type: 'success',
      message: `Issued ${cartItems.length} item line(s) for ${formatINR(
        cartTotal
      )} to ${activeStudent.name}. Saved under operator ${currentOperator.studentName} (@${currentOperator.username}).`,
    });
  };

  const handleCashRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;

    if (!branch.settings.walletRechargeEnabled) {
      setFeedback({
        type: 'error',
        message: `Recharge refused: Wallet recharge is currently switched OFF for ${branch.name}.`,
      });
      return;
    }
    if (!branch.settings.cashCollectionEnabled) {
      setFeedback({
        type: 'error',
        message: `Cash recharge refused: Cash collection at the student counter is switched OFF for ${branch.name}.`,
      });
      return;
    }
    if (activeStudent.cardStatus === 'Frozen') {
      setFeedback({
        type: 'error',
        message: `Recharge refused: ${activeStudent.name}'s card is Frozen.`,
      });
      return;
    }

    const amt = Number(cashAmount);
    if (!amt || amt <= 0) {
      setFeedback({
        type: 'error',
        message: 'Enter a valid cash recharge amount.',
      });
      return;
    }

    if (activeStudent.walletBalance + amt > classLimit) {
      const headroom = Math.max(0, classLimit - activeStudent.walletBalance);
      setFeedback({
        type: 'error',
        message: `Recharge refused: Balance after recharge (${formatINR(
          activeStudent.walletBalance + amt
        )}) exceeds ${activeStudent.className} limit of ${formatINR(
          classLimit
        )}. Max allowed: ${formatINR(headroom)}.`,
      });
      return;
    }

    onCompleteCashRecharge({
      branchId: branch.id,
      studentId: activeStudent.id,
      operatorName: currentOperator.studentName,
      operatorUsername: currentOperator.username,
      amount: amt,
    });
    setFeedback({
      type: 'success',
      message: `Credited ${formatINR(amt)} cash to ${activeStudent.name}'s wallet. Logged by ${currentOperator.studentName} (@${currentOperator.username}).`,
    });
  };

  const filteredStock = branchStock.filter(
    (s) =>
      s.name.toLowerCase().includes(stockQuery.toLowerCase()) ||
      s.sku.toLowerCase().includes(stockQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(stockQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Branch Switcher */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {branches.map((b) => {
            const active = b.id === branch.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  onSelectBranch(b.id);
                  setCart({});
                  setFeedback(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {b.code} · {b.name}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span
            className={
              branch.settings.cashCollectionEnabled
                ? 'text-emerald-700'
                : 'text-rose-600'
            }
          >
            Cash Counter: {branch.settings.cashCollectionEnabled ? 'ON' : 'OFF'}
          </span>
          <span className="text-slate-300">·</span>
          <span
            className={
              branch.settings.walletRechargeEnabled
                ? 'text-sky-700'
                : 'text-rose-600'
            }
          >
            Recharge: {branch.settings.walletRechargeEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      {/* Vibrant Student Counter Hero */}
      <div className="rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-100">
              Chalo Student Counter · {branch.name}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Counter Collection &amp; Live Stock in Hand
            </h1>
            <p className="text-sm text-emerald-50/90">
              Scan student QR ID cards, issue counter stock at locked item-master prices, and track cash &amp; wallet collections.
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-xl px-4 py-3 shrink-0">
            <p className="text-[11px] font-medium text-emerald-100">
              Mapped Counter Student (This Week)
            </p>
            <p className="text-base font-bold text-white mt-0.5 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-amber-300" />
              {currentOperator.studentName}
            </p>
            <p className="text-xs font-mono-num text-emerald-100">
              @{currentOperator.username} · {currentOperator.classSection} ·{' '}
              {currentOperator.shift}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Colourful Student Dashboard KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Counter Sales Today
              </span>
              <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(todayStats.salesTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              QR ID-card debits billed at counter
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Cash Recharges Today
              </span>
              <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Banknote className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(todayStats.cashTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {branch.settings.cashCollectionEnabled
                ? 'Cash counter active for top-ups'
                : 'Cash collection switched OFF by Principal'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-violet-500 to-indigo-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Stocks in Hand
              </span>
              <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {todayStats.stockUnits.toLocaleString('en-IN')} units
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono-num">
              Value {formatINR(todayStats.stockValue)} at item-master rate
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-sky-500 to-cyan-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Today&apos;s Total Collection
              </span>
              <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </span>
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(
                todayStats.salesTotal +
                  todayStats.cashTotal +
                  todayStats.onlineTotal
              )}
            </p>
            <p className="mt-1 text-xs text-slate-500 font-mono-num">
              Online {formatINR(todayStats.onlineTotal)} + Counter
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Left = Counter QR POS | Right = Live Stock in Hand & Collection Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Chalo Student Counter POS */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                Student ID QR Counter
              </h2>
              <p className="text-xs text-slate-500">
                Scan QR code or select student to bill or recharge
              </p>
            </div>
          </div>

          {/* QR Lookup & Quick Picker */}
          <form onSubmit={handleQrScanLookup} className="flex gap-2">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Scan QR (e.g. QR-CH01-1042)..."
              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 focus:bg-white font-mono-num focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              Scan QR
            </button>
          </form>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Or pick student ID card ({branchStudents.length} in {branch.code})
            </label>
            <select
              value={activeStudent?.id || ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setFeedback(null);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {branchStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.qrCode} — {s.name} ({s.className}) · Bal{' '}
                  {formatINR(s.walletBalance)}
                </option>
              ))}
            </select>
          </div>

          {/* Active Student Wallet Card */}
          {activeStudent && (
            <div className="rounded-xl p-4 bg-gradient-to-br from-slate-900 to-[#0B3B5B] text-white space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono-num text-xs text-sky-300">
                    {activeStudent.qrCode} · {activeStudent.className}
                  </p>
                  <p className="text-lg font-bold">{activeStudent.name}</p>
                  <p className="text-xs text-slate-300">
                    Parent: {activeStudent.parentName}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded ${
                    activeStudent.cardStatus === 'Active'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/25 text-rose-200'
                  }`}
                >
                  Card: {activeStudent.cardStatus}
                </span>
              </div>
              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-300 block">Wallet Balance</span>
                  <span className="font-mono-num text-xl font-bold text-white">
                    {formatINR(activeStudent.walletBalance)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-300 block">Class Limit</span>
                  <span className="font-mono-num text-sm font-semibold text-amber-300">
                    Max {formatINR(classLimit)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex p-1 rounded-lg bg-slate-100 gap-1">
            <button
              type="button"
              onClick={() => {
                setCounterMode('sale');
                setFeedback(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                counterMode === 'sale'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Issue Items (QR Sale)
            </button>
            <button
              type="button"
              onClick={() => {
                setCounterMode('recharge');
                setFeedback(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                counterMode === 'recharge'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cash Wallet Recharge
            </button>
          </div>

          {feedback && (
            <div
              className={`rounded-lg p-3 text-xs flex items-start gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {counterMode === 'sale' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" />
                  Item-master prices locked
                </span>
                <span className="font-mono-num font-semibold text-slate-700">
                  {cartItems.length} item(s) selected
                </span>
              </div>

              {cartItems.length > 0 ? (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/70 px-3">
                  {cartItems.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-slate-500 font-mono-num">
                          {qty} × {formatINR(item.sellingPrice)}
                        </p>
                      </div>
                      <span className="font-mono-num font-bold text-slate-900">
                        {formatINR(item.sellingPrice * qty)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-3 px-3 rounded-lg bg-slate-50 border border-dashed border-slate-200">
                  Use the &ldquo;+ Add&rdquo; buttons in the Stocks in Hand list on the right to build the student&apos;s counter issue bill.
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-sm font-semibold text-slate-700">
                  Bill Total
                </span>
                <span className="font-mono-num text-xl font-bold text-slate-900">
                  {formatINR(cartTotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                Confirm &amp; Issue Items from Stock
              </button>
            </div>
          ) : (
            <form onSubmit={handleCashRecharge} className="space-y-4">
              {!branch.settings.cashCollectionEnabled && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                  Cash collection is currently switched <strong>OFF</strong> for{' '}
                  {branch.name}. Parents must recharge online via the Mobile App.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cash Received at Counter (₹)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  className="w-full px-3 py-2.5 text-base font-mono-num font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                {activeStudent && (
                  <p className="mt-1.5 text-xs text-slate-500 font-mono-num">
                    Headroom before {activeStudent.className} ceiling:{' '}
                    {formatINR(
                      Math.max(0, classLimit - activeStudent.walletBalance)
                    )}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition-colors"
              >
                Credit Cash Recharge to Wallet
              </button>
            </form>
          )}
        </div>

        {/* Right: Stocks in Hand + Today's Counter Collection Feed */}
        <div className="lg:col-span-7 space-y-6">
          {/* Stocks in Hand */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Counter Stocks in Hand ({branch.code})
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time available units and locked selling prices
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stockQuery}
                  onChange={(e) => setStockQuery(e.target.value)}
                  placeholder="Filter stock items..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Item</th>
                    <th className="py-2.5 px-4 text-right">Locked Price</th>
                    <th className="py-2.5 px-4 text-right">In Hand</th>
                    <th className="py-2.5 px-4 text-right">Issue Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredStock.map((item) => {
                    const inHand =
                      item.openingQty + item.purchasedQty - item.issuedQty;
                    const belowCost = item.sellingPrice < item.purchasePrice;
                    const inCart = cart[item.id] || 0;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.sku} · {item.category}
                            {belowCost && (
                              <span className="text-rose-600 font-semibold ml-2">
                                · Blocked (Selling &lt; Cost)
                              </span>
                            )}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                          {formatINR(item.sellingPrice)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono-num font-bold ${
                            inHand <= item.reorderLevel
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {inHand} u
                        </td>
                        <td className="py-3 px-4 text-right">
                          {belowCost || inHand <= 0 ? (
                            <span className="text-xs font-semibold text-rose-600">
                              {inHand <= 0 ? 'Out of Stock' : 'Blocked'}
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {inCart > 0 && (
                                <button
                                  type="button"
                                  onClick={() => adjustCart(item.id, -1, inHand)}
                                  className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                                >
                                  -
                                </button>
                              )}
                              {inCart > 0 && (
                                <span className="font-mono-num text-xs font-bold w-5 text-center">
                                  {inCart}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setCounterMode('sale');
                                  adjustCart(item.id, 1, inHand);
                                }}
                                className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                              >
                                + Add
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Collection Ledger Tagged with Counter Student Name */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Counter Collection Log ({branch.code})
                </h2>
                <p className="text-xs text-slate-500">
                  Each purchase-to-delivery and cash entry saves the issuing student&apos;s name
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {branchLedger.slice(0, 6).map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {entry.studentName} · {entry.itemsSummary}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {entry.dateLabel}, {entry.timestamp}
                      {entry.counterOperatorName && (
                        <span className="text-sky-700 font-medium">
                          {' '}
                          · Counter Student: {entry.counterOperatorName} (@
                          {entry.counterOperatorUsername})
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono-num font-bold text-sm ${
                        entry.type === 'COUNTER_SALE'
                          ? 'text-emerald-700'
                          : entry.type === 'RECHARGE_CASH'
                          ? 'text-amber-700'
                          : 'text-sky-700'
                      }`}
                    >
                      {formatINR(entry.amount)}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      {entry.type === 'COUNTER_SALE'
                        ? 'QR Sale'
                        : entry.type === 'RECHARGE_CASH'
                        ? 'Cash Top-Up'
                        : 'Online App'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
