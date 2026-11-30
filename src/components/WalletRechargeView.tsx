import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Branch, LedgerEntry, StudentAccount } from '../types/chalo';
import { formatINR } from '../data/seedData';

interface WalletRechargeViewProps {
  branches: Branch[];
  students: StudentAccount[];
  ledger: LedgerEntry[];
  onRechargeWallet: (payload: {
    branchId: string;
    studentId: string;
    mode: 'ONLINE' | 'CASH';
    amount: number;
    channelLabel: string;
  }) => void;
}

export const WalletRechargeView: React.FC<WalletRechargeViewProps> = ({
  branches,
  students,
  ledger,
  onRechargeWallet,
}) => {
  const [selectedBranchId, setSelectedBranchId] = useState(
    branches[0]?.id || 'br-chn-main'
  );
  const branch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const branchStudents = useMemo(
    () => students.filter((s) => s.branchId === branch.id),
    [students, branch.id]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(
    branchStudents[0]?.id || ''
  );
  const activeStudent =
    branchStudents.find((s) => s.id === selectedStudentId) || branchStudents[0];

  const [mode, setMode] = useState<'ONLINE' | 'CASH'>('ONLINE');
  const [onlineChannel, setOnlineChannel] = useState<
    'UPI AutoPay' | 'Debit / Credit Card' | 'NetBanking'
  >('UPI AutoPay');
  const [amount, setAmount] = useState('500');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const classLimit = activeStudent
    ? branch.classLimits.find((c) => c.className === activeStudent.className)
        ?.limitAmount || 3000
    : 3000;

  const rechargeEntries = useMemo(
    () =>
      ledger.filter(
        (l) => l.type === 'RECHARGE_ONLINE' || l.type === 'RECHARGE_CASH'
      ),
    [ledger]
  );

  const totals = useMemo(() => {
    const online = rechargeEntries
      .filter((l) => l.type === 'RECHARGE_ONLINE')
      .reduce((s, l) => s + l.amount, 0);
    const cash = rechargeEntries
      .filter((l) => l.type === 'RECHARGE_CASH')
      .reduce((s, l) => s + l.amount, 0);
    return { online, cash, count: rechargeEntries.length };
  }, [rechargeEntries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;

    if (!branch.settings.walletRechargeEnabled) {
      setFeedback({
        type: 'error',
        message: `Wallet recharge is currently switched OFF for ${branch.name}.`,
      });
      return;
    }
    if (mode === 'CASH' && !branch.settings.cashCollectionEnabled) {
      setFeedback({
        type: 'error',
        message: `Cash collection at the student counter is switched OFF for ${branch.name}. Use Online Recharge instead.`,
      });
      return;
    }
    if (activeStudent.cardStatus === 'Frozen') {
      setFeedback({
        type: 'error',
        message: `Cannot recharge: ${activeStudent.name}'s ID card is Frozen.`,
      });
      return;
    }

    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setFeedback({
        type: 'error',
        message: 'Enter a valid recharge amount greater than ₹0.',
      });
      return;
    }

    if (activeStudent.walletBalance + amt > classLimit) {
      const maxAllowed = Math.max(0, classLimit - activeStudent.walletBalance);
      setFeedback({
        type: 'error',
        message: `Recharge refused: ${formatINR(
          activeStudent.walletBalance + amt
        )} exceeds ${activeStudent.className} wallet limit of ${formatINR(
          classLimit
        )}. Max allowed: ${formatINR(maxAllowed)}.`,
      });
      return;
    }

    onRechargeWallet({
      branchId: branch.id,
      studentId: activeStudent.id,
      mode,
      amount: amt,
      channelLabel:
        mode === 'ONLINE'
          ? `Parent Online (${onlineChannel})`
          : 'Cash Wallet Top-Up at Counter',
    });

    setFeedback({
      type: 'success',
      message: `Successfully credited ${formatINR(amt)} to ${
        activeStudent.name
      }'s wallet via ${mode === 'ONLINE' ? onlineChannel : 'Counter Cash'}.`,
    });
  };

  const headroom = activeStudent
    ? Math.max(0, classLimit - activeStudent.walletBalance)
    : 0;
  const limitPct = activeStudent
    ? Math.min(100, Math.round((activeStudent.walletBalance / classLimit) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-500 p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-sky-100">
              Chalo Prepaid Wallet · Class-Wise Limit &amp; Recharge Controls
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Wallet Recharge Console (Online &amp; Cash)
            </h1>
            <p className="text-sm text-sky-50/90 max-w-2xl">
              Credit student wallets online or at the student counter while enforcing branch recharge toggles and class-wise maximum balance limits.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-white/15 border border-white/25 px-4 py-2.5">
              <p className="text-[11px] text-sky-100">Live Online Credits</p>
              <p className="font-mono-num text-lg font-bold">
                {formatINR(totals.online)}
              </p>
            </div>
            <div className="rounded-xl bg-white/15 border border-white/25 px-4 py-2.5">
              <p className="text-[11px] text-sky-100">Live Cash Credits</p>
              <p className="font-mono-num text-lg font-bold">
                {formatINR(totals.cash)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Recharge + Recent Recharges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recharge Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-sky-600" />
              New Wallet Recharge
            </h2>
            <p className="text-xs text-slate-500">
              Select branch, student, and payment channel
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Branch
              </label>
              <select
                value={branch.id}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value);
                  setFeedback(null);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium"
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
                Student Account
              </label>
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setFeedback(null);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium"
              >
                {branchStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.className})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Balance & Class Limit Meter */}
          {activeStudent && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900 text-sm">
                    {activeStudent.name}
                  </p>
                  <p className="text-slate-500">
                    {activeStudent.qrCode} · Parent: {activeStudent.parentName}
                  </p>
                </div>
                <span
                  className={`font-semibold ${
                    activeStudent.cardStatus === 'Active'
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  Card {activeStudent.cardStatus}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <span className="font-mono-num text-xl font-bold text-slate-900">
                  {formatINR(activeStudent.walletBalance)}
                </span>
                <span className="font-mono-num text-xs text-slate-600">
                  Class Limit {formatINR(classLimit)} · Headroom{' '}
                  <strong className="text-sky-700">{formatINR(headroom)}</strong>
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    limitPct >= 90 ? 'bg-amber-500' : 'bg-sky-500'
                  }`}
                  style={{ width: `${limitPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Mode Toggle */}
          <div className="flex p-1 rounded-lg bg-slate-100 gap-1">
            <button
              type="button"
              onClick={() => setMode('ONLINE')}
              className={`flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'ONLINE'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Online Recharge
            </button>
            <button
              type="button"
              onClick={() => setMode('CASH')}
              className={`flex-1 py-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'CASH'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              Cash at Counter
            </button>
          </div>

          {mode === 'ONLINE' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Online Payment Channel
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    'UPI AutoPay',
                    'Debit / Credit Card',
                    'NetBanking',
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setOnlineChannel(ch)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                      onlineChannel === ch
                        ? 'bg-sky-50 border-sky-500 text-sky-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg p-3 text-xs border bg-amber-50 border-amber-200 text-amber-900">
              Branch Cash Collection setting is currently{' '}
              <strong>
                {branch.settings.cashCollectionEnabled ? 'ON' : 'OFF'}
              </strong>
              . Counter operator username will be stamped on the ledger.
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Recharge Amount (₹)
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {[250, 500, 1000, 2000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-sky-100 hover:text-sky-800 text-xs font-mono-num font-semibold text-slate-700 transition-colors"
                >
                  +{formatINR(preset)}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={50}
              step={50}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2.5 text-base font-mono-num font-bold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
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

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors flex items-center justify-center gap-2"
          >
            <CreditCard className="w-4 h-4" />
            Confirm {mode === 'ONLINE' ? 'Online' : 'Cash'} Recharge
          </button>
        </form>

        {/* Right: Recharge History Ledger */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Wallet Recharge Ledger (All Branches)
              </h2>
              <p className="text-xs text-slate-500">
                Every online gateway credit and cash counter recharge recorded in Chalo
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Channel &amp; Ref</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rechargeEntries.map((entry) => {
                  const brName =
                    branches.find((b) => b.id === entry.branchId)?.code ||
                    entry.branchId;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {entry.dateLabel}, {entry.timestamp}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {entry.studentName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {entry.className}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <p className="font-semibold text-slate-800">
                          {entry.itemsSummary}
                        </p>
                        <p className="text-slate-500 font-mono-num">
                          {entry.type === 'RECHARGE_ONLINE'
                            ? `${entry.gatewayRef || 'PG-LIVE'} · ${
                                entry.gatewayStatus
                              }`
                            : `Cash Operator: ${
                                entry.counterOperatorName || 'Counter'
                              }`}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-xs font-semibold text-slate-700">
                        {brName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-emerald-700">
                        +{formatINR(entry.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
