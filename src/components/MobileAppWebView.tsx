import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  QrCode,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Branch, LedgerEntry, StudentAccount } from '../types/chalo';
import { formatINR } from '../data/seedData';

interface MobileAppWebViewProps {
  branches: Branch[];
  students: StudentAccount[];
  ledger: LedgerEntry[];
  onOnlineRecharge: (payload: {
    branchId: string;
    studentId: string;
    amount: number;
    channelLabel: string;
  }) => void;
}

export const MobileAppWebView: React.FC<MobileAppWebViewProps> = ({
  branches,
  students,
  ledger,
  onOnlineRecharge,
}) => {
  const [studentId, setStudentId] = useState(students[0]?.id || 'stu-1');
  const student = students.find((s) => s.id === studentId) || students[0];
  const branch =
    branches.find((b) => b.id === student?.branchId) || branches[0];

  const [historyFilter, setHistoryFilter] = useState<
    'ALL' | 'CREDITS' | 'DEBITS'
  >('ALL');
  const [rechargeAmt, setRechargeAmt] = useState('500');
  const [paymentMethod, setPaymentMethod] = useState<
    'UPI (GPay / PhonePe)' | 'Debit / Credit Card' | 'NetBanking'
  >('UPI (GPay / PhonePe)');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const classLimit = student
    ? branch.classLimits.find((c) => c.className === student.className)
        ?.limitAmount || 3000
    : 3000;

  const studentLedger = useMemo(() => {
    if (!student) return [];
    return ledger.filter((l) => l.studentId === student.id);
  }, [ledger, student]);

  const filteredHistory = useMemo(() => {
    return studentLedger.filter((l) => {
      if (historyFilter === 'CREDITS') {
        return (
          l.type === 'RECHARGE_ONLINE' ||
          l.type === 'RECHARGE_CASH' ||
          l.type === 'REFUND_SETTLED'
        );
      }
      if (historyFilter === 'DEBITS') {
        return l.type === 'COUNTER_SALE';
      }
      return true;
    });
  }, [studentLedger, historyFilter]);

  const summary = useMemo(() => {
    const totalCredited = studentLedger
      .filter(
        (l) => l.type === 'RECHARGE_ONLINE' || l.type === 'RECHARGE_CASH'
      )
      .reduce((s, l) => s + l.amount, 0);
    const totalSpent = studentLedger
      .filter((l) => l.type === 'COUNTER_SALE')
      .reduce((s, l) => s + l.amount, 0);
    return { totalCredited, totalSpent };
  }, [studentLedger]);

  const handleMobileRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    if (!branch.settings.walletRechargeEnabled) {
      setFeedback({
        type: 'error',
        message: `Online recharge is temporarily switched OFF by ${branch.name}.`,
      });
      return;
    }
    if (student.cardStatus === 'Frozen') {
      setFeedback({
        type: 'error',
        message: `Wallet recharge blocked: ${student.name}'s card is Frozen.`,
      });
      return;
    }

    const amt = Number(rechargeAmt);
    if (!amt || amt <= 0) {
      setFeedback({ type: 'error', message: 'Enter a valid amount.' });
      return;
    }

    if (student.walletBalance + amt > classLimit) {
      const headroom = Math.max(0, classLimit - student.walletBalance);
      setFeedback({
        type: 'error',
        message: `Declined: Adding ${formatINR(amt)} exceeds ${
          student.className
        } limit (${formatINR(classLimit)}). Max allowed: ${formatINR(
          headroom
        )}.`,
      });
      return;
    }

    onOnlineRecharge({
      branchId: branch.id,
      studentId: student.id,
      amount: amt,
      channelLabel: `Parent Mobile App (${paymentMethod})`,
    });

    setFeedback({
      type: 'success',
      message: `${formatINR(amt)} recharged via ${paymentMethod} and credited to ${
        student.name
      }'s wallet.`,
    });
  };

  const limitPct = student
    ? Math.min(100, Math.round((student.walletBalance / classLimit) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl bg-gradient-to-r from-emerald-600 via-sky-600 to-indigo-600 p-6 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-sky-100">
              Chalo Parent &amp; Student Mobile App Web
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Mobile Wallet Recharge &amp; Ledger History
            </h1>
            <p className="text-sm text-sky-50/90 max-w-2xl">
              Parent view of live student wallet balance, digital QR ID card, online UPI/Card recharge, and complete credit/debit history.
            </p>
          </div>
          <div className="w-full lg:w-72 shrink-0">
            <label className="block text-[11px] font-medium text-sky-100 mb-1">
              Switch Parent / Student Account
            </label>
            <select
              value={student?.id || ''}
              onChange={(e) => {
                setStudentId(e.target.value);
                setFeedback(null);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-white text-slate-900 font-semibold focus:outline-none"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.parentName} ({s.className})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Split Layout: Left = Mobile App Frame | Right = Online Recharge & Complete History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Mobile App Screen */}
        <div className="lg:col-span-4 flex justify-center">
          <div className="w-full max-w-[360px] rounded-[28px] bg-slate-900 p-3 shadow-md border border-slate-800">
            <div className="rounded-[22px] bg-[#F8FAFC] overflow-hidden">
              {/* Mobile Top Header */}
              <div className="bg-gradient-to-br from-[#0B3B5B] to-sky-600 p-5 text-white space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-sky-200" />
                    <span className="font-display font-bold text-sm">
                      Chalo Parent App
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-num text-sky-100">
                    {branch.code}
                  </span>
                </div>

                {student && (
                  <div className="rounded-xl bg-white/15 border border-white/20 p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[11px] text-sky-100">
                          Available Wallet Balance
                        </p>
                        <p className="font-mono-num text-3xl font-extrabold text-white">
                          {formatINR(student.walletBalance)}
                        </p>
                      </div>
                      <div className="h-10 w-10 rounded-lg bg-white text-slate-900 flex items-center justify-center">
                        <QrCode className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="pt-1">
                      <div className="flex justify-between text-[11px] text-sky-100 mb-1">
                        <span>{student.name}</span>
                        <span className="font-mono-num">
                          Limit {formatINR(classLimit)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                        <div
                          className="h-full bg-emerald-300"
                          style={{ width: `${limitPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {[250, 500, 1000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRechargeAmt(String(preset))}
                      className="py-2 rounded-lg bg-white text-[#0B3B5B] text-xs font-bold hover:bg-sky-50 transition-colors font-mono-num"
                    >
                      +{formatINR(preset)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Recent Passbook Feed */}
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Recent Wallet Activity
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono-num">
                    {studentLedger.length} entries
                  </span>
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {studentLedger.slice(0, 6).map((entry) => {
                    const isCredit = entry.type !== 'COUNTER_SALE';
                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-indigo-50 text-indigo-600'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {entry.itemsSummary}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {entry.dateLabel} · {entry.timestamp}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono-num text-xs font-bold shrink-0 ${
                            isCredit ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatINR(entry.amount)}
                        </span>
                      </div>
                    );
                  })}
                  {studentLedger.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-6">
                      No transactions yet for this student.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Web Online Recharge & Full Wallet History */}
        <div className="lg:col-span-8 space-y-6">
          {/* Online Recharge Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {student?.name} · {branch.name}
                </h2>
                <p className="text-xs text-slate-500">
                  QR ID {student?.qrCode} · Parent: {student?.parentName} · Total Credited{' '}
                  <strong className="font-mono-num text-emerald-700">
                    {formatINR(summary.totalCredited)}
                  </strong>{' '}
                  · Total Spent{' '}
                  <strong className="font-mono-num text-indigo-700">
                    {formatINR(summary.totalSpent)}
                  </strong>
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-700">
                Online Wallet Recharge
              </span>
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

            <form
              onSubmit={handleMobileRecharge}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(
                      e.target.value as
                        | 'UPI (GPay / PhonePe)'
                        | 'Debit / Credit Card'
                        | 'NetBanking'
                    )
                  }
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                >
                  <option value="UPI (GPay / PhonePe)">
                    UPI (GPay / PhonePe)
                  </option>
                  <option value="Debit / Credit Card">
                    Debit / Credit Card
                  </option>
                  <option value="NetBanking">NetBanking</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount (₹) — Max{' '}
                  {formatINR(
                    Math.max(0, classLimit - (student?.walletBalance || 0))
                  )}
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={rechargeAmt}
                  onChange={(e) => setRechargeAmt(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num font-bold rounded-lg border border-slate-300"
                />
              </div>
              <button
                type="submit"
                className="py-2.5 px-4 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors flex items-center justify-center gap-2"
              >
                <Wallet className="w-4 h-4" />
                Pay &amp; Credit Wallet
              </button>
            </form>
          </div>

          {/* Complete Wallet History Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Complete Wallet Ledger History ({student?.name})
                </h2>
                <p className="text-xs text-slate-500">
                  Every online recharge, cash recharge, counter item issue, and refund adjustment
                </p>
              </div>
              <div className="flex p-1 rounded-lg bg-slate-100 gap-1">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'CREDITS', label: 'Credits (+)' },
                    { id: 'DEBITS', label: 'Counter Debits (-)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      historyFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Details &amp; Issuing Student</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredHistory.map((entry) => {
                    const isCredit = entry.type !== 'COUNTER_SALE';
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {entry.dateLabel}, {entry.timestamp}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          {entry.type === 'RECHARGE_ONLINE' ? (
                            <span className="text-sky-700">Online Recharge</span>
                          ) : entry.type === 'RECHARGE_CASH' ? (
                            <span className="text-amber-700">Cash Recharge</span>
                          ) : entry.type === 'REFUND_SETTLED' ? (
                            <span className="text-violet-700">
                              Refund Adjustment
                            </span>
                          ) : (
                            <span className="text-indigo-700">Counter Issue</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <p className="font-semibold text-slate-900">
                            {entry.itemsSummary}
                          </p>
                          {entry.counterOperatorName && (
                            <p className="text-slate-500">
                              Counter Student: {entry.counterOperatorName} (@
                              {entry.counterOperatorUsername})
                            </p>
                          )}
                          {entry.gatewayRef && (
                            <p className="text-slate-500 font-mono-num">
                              Ref: {entry.gatewayRef} ({entry.gatewayStatus})
                            </p>
                          )}
                          {entry.settlementVoucherNo && (
                            <p className="text-slate-500 font-mono-num">
                              Settlement Ref: {entry.settlementVoucherNo}
                            </p>
                          )}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono-num font-bold ${
                            isCredit ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatINR(entry.amount)}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-xs text-slate-500"
                      >
                        No wallet entries match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
