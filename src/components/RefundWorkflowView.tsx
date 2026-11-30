import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  Branch,
  RefundRecord,
  RefundStatus,
  StudentAccount,
} from '../types/chalo';
import { formatINR } from '../data/seedData';

interface RefundWorkflowViewProps {
  branches: Branch[];
  students: StudentAccount[];
  refunds: RefundRecord[];
  onCreateRefundEntry: (payload: {
    branchId: string;
    studentId: string;
    amount: number;
    reason: string;
  }) => void;
  onApproveRefund: (refundId: string) => void;
  onRejectRefund: (refundId: string) => void;
  onSettleRefund: (refundId: string) => void;
}

export const RefundWorkflowView: React.FC<RefundWorkflowViewProps> = ({
  branches,
  students,
  refunds,
  onCreateRefundEntry,
  onApproveRefund,
  onRejectRefund,
  onSettleRefund,
}) => {
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br-chn-main');
  const branchStudents = useMemo(
    () => students.filter((s) => s.branchId === branchId),
    [students, branchId]
  );
  const [studentId, setStudentId] = useState(branchStudents[0]?.id || '');
  const activeStudent =
    branchStudents.find((s) => s.id === studentId) || branchStudents[0];

  const [amount, setAmount] = useState('500');
  const [reason, setReason] = useState(
    'Transfer Certificate (TC) — Wallet Closure'
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | RefundStatus>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(() => {
    const requested = refunds.filter((r) => r.status === 'Requested').length;
    const approved = refunds.filter(
      (r) => r.status === 'Approved by Principal'
    ).length;
    const settled = refunds.filter((r) => r.status === 'Settled');
    const settledTotal = settled.reduce((s, r) => s + r.amount, 0);
    return {
      requested,
      approved,
      settledCount: settled.length,
      settledTotal,
    };
  }, [refunds]);

  const filteredRefunds = refunds.filter(
    (r) => statusFilter === 'ALL' || r.status === statusFilter
  );

  const branchName = (id: string) =>
    branches.find((b) => b.id === id)?.name || id;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setNotice('Enter a valid refund amount greater than ₹0.');
      return;
    }
    onCreateRefundEntry({
      branchId,
      studentId: activeStudent.id,
      amount: amt,
      reason: reason.trim() || 'Wallet Closure & Refund',
    });
    setNotice(
      `Refund entry for ${activeStudent.name} (${formatINR(
        amt
      )}) logged for Principal approval.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-gradient-to-r from-rose-600 via-orange-600 to-amber-500 p-6 text-white shadow-sm">
        <div className="space-y-1">
          <p className="text-xs font-medium text-rose-100">
            ChaloSchools Refund Administration · Office Entry → Principal Approval → Settlement
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Refund Entry &amp; Approval Console
          </h1>
          <p className="text-sm text-orange-50/95 max-w-2xl">
            School administration logs TC wallet closures or item return refunds, Principals approve per branch, and Chalo tracks every settlement entry.
          </p>
        </div>
      </div>

      {/* 4 Colourful Workflow KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Awaiting Principal Approval
              </span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {counts.requested}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Logged by school office admin
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-sky-500 to-blue-600" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Approved — Ready to Settle
              </span>
              <FileCheck2 className="w-4 h-4 text-sky-600" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {counts.approved}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approved by branch Principal
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Settled &amp; Tracked
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {counts.settledCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Recorded in Chalo wallet ledger
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-rose-500 to-pink-500" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total Settled Value
              </span>
              <RotateCcw className="w-4 h-4 text-rose-600" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">
              {formatINR(counts.settledTotal)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Total closed &amp; adjusted refunds
            </p>
          </div>
        </div>
      </div>

      {/* Main Split: Entry Form + Approval Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              School Admin Refund Entry
            </h2>
            <p className="text-xs text-slate-500">
              Internal office entry for TC wallet closure or item return adjustments
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Campus Branch
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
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
              Student &amp; Current Wallet Balance
            </label>
            <select
              value={activeStudent?.id || ''}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium"
            >
              {branchStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.className}) — Bal {formatINR(s.walletBalance)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Refund Amount (₹)
            </label>
            <input
              type="number"
              min={10}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num font-bold rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason / Closure Note
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white mb-2"
            >
              <option value="Transfer Certificate (TC) — Wallet Closure">
                Transfer Certificate (TC) — Wallet Closure
              </option>
              <option value="Duplicate Online Recharge Reversal">
                Duplicate Online Recharge Reversal
              </option>
              <option value="Returned Unused Uniform / Book Item">
                Returned Unused Uniform / Book Item
              </option>
              <option value="Excess Wallet Balance Adjustment">
                Excess Wallet Balance Adjustment
              </option>
            </select>
          </div>

          {notice && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
              {notice}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors"
          >
            Log Refund Entry
          </button>
        </form>

        {/* Right: Approval & Settlement Queue */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Refund Approval &amp; Settlement Queue
              </h2>
              <p className="text-xs text-slate-500">
                Principal approves branch refunds, then marks settlement in Chalo ledger
              </p>
            </div>
            <div className="flex flex-wrap p-1 rounded-lg bg-slate-100 gap-1">
              {(
                [
                  'ALL',
                  'Requested',
                  'Approved by Principal',
                  'Settled',
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Student &amp; Branch</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Stage &amp; Ref</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRefunds.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {r.studentName} ({r.className})
                      </p>
                      <p className="text-xs text-slate-500">
                        {branchName(r.branchId)} · {r.date}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">{r.reason}</p>
                      <p className="text-slate-500">Logged by: {r.requestedBy}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900">
                      {formatINR(r.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {r.status === 'Requested' && (
                        <span className="text-amber-700 font-semibold">
                          Awaiting Principal
                        </span>
                      )}
                      {r.status === 'Approved by Principal' && (
                        <span className="text-sky-700 font-semibold">
                          Approved ({r.approvedBy})
                        </span>
                      )}
                      {r.status === 'Settled' && (
                        <span className="text-emerald-700 font-semibold font-mono-num">
                          Settled · {r.settlementRef}
                        </span>
                      )}
                      {r.status === 'Rejected' && (
                        <span className="text-rose-600 font-semibold">
                          Rejected
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {r.status === 'Requested' && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onApproveRefund(r.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 whitespace-nowrap"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectRefund(r.id)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                            title="Reject refund"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      {r.status === 'Approved by Principal' && (
                        <button
                          type="button"
                          onClick={() => onSettleRefund(r.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap"
                        >
                          Mark Settled
                        </button>
                      )}
                      {r.status === 'Settled' && (
                        <span className="text-xs text-slate-400">
                          Tracked in Chalo
                        </span>
                      )}
                      {r.status === 'Rejected' && (
                        <span className="text-xs text-slate-400">Closed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
