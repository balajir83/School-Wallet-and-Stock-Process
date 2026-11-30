import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import {
  Branch,
  LedgerEntry,
  RefundRecord,
  StudentAccount,
} from '../types/chalo';
import { BRANCH_COLLECTION_SUMMARY, formatINR } from '../data/seedData';

type ReportTab =
  | 'gateway'
  | 'cash-closing'
  | 'liability'
  | 'refunds'
  | 'low-balance';

interface ReportsViewProps {
  branches: Branch[];
  ledger: LedgerEntry[];
  refunds: RefundRecord[];
  students: StudentAccount[];
  onUpdateCountedCash: (branchId: string, countedCash: number) => void;
  onSettleRefund: (refundId: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  branches,
  ledger,
  refunds,
  students,
  onUpdateCountedCash,
  onSettleRefund,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('gateway');

  const onlineEntries = ledger.filter((l) => l.type === 'RECHARGE_ONLINE');
  const lowBalanceStudents = students.filter(
    (s) => s.walletBalance < s.lowBalanceThreshold
  );

  const branchName = (branchId: string) =>
    branches.find((b) => b.id === branchId)?.name || branchId;

  const handleExportCSV = () => {
    let csv = '';
    if (activeTab === 'gateway') {
      csv = 'Date,Branch,Student,Gateway Ref,Amount,Status\n';
      onlineEntries.forEach((e) => {
        csv += `"${e.dateLabel} ${e.timestamp}","${branchName(e.branchId)}","${
          e.studentName
        }","${e.gatewayRef || '-'}",${e.amount},"${e.gatewayStatus}"\n`;
      });
    } else if (activeTab === 'cash-closing') {
      csv = 'Code,Branch,Cash Setting,Expected Cash,Counted Cash,Difference\n';
      branches.forEach((b) => {
        csv += `"${b.code}","${b.name}","${
          b.settings.cashCollectionEnabled ? 'ON' : 'OFF'
        }",${b.expectedCashToday},${b.countedCashToday},${
          b.countedCashToday - b.expectedCashToday
        }\n`;
      });
    } else if (activeTab === 'liability') {
      csv = 'Code,Branch,Unspent Wallet Liability\n';
      branches.forEach((b) => {
        const base = BRANCH_COLLECTION_SUMMARY[b.id]?.walletLiability || 0;
        csv += `"${b.code}","${b.name}",${base}\n`;
      });
    } else if (activeTab === 'refunds') {
      csv = 'Date,Branch,Student,Amount,Approver,Settlement Ref,Status\n';
      refunds.forEach((r) => {
        csv += `"${r.date}","${branchName(r.branchId)}","${r.studentName}",${
          r.amount
        },"${r.approvedBy}","${r.settlementRef}","${r.status}"\n`;
      });
    } else {
      csv = 'QR Code,Branch,Student,Class,Parent,Balance,Alert Level\n';
      lowBalanceStudents.forEach((s) => {
        csv += `"${s.qrCode}","${branchName(s.branchId)}","${s.name}","${
          s.className
        }","${s.parentName}",${s.walletBalance},${s.lowBalanceThreshold}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `chaloschools-${activeTab}-report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-gradient-to-r from-[#0B3B5B] via-[#0E5E84] to-sky-600 p-6 text-white shadow-sm">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sky-200">
            ChaloSchools Audit &amp; Closing Registers
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Chalo Financial &amp; Operational Reports
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl">
            Daily gateway reconciliation, day-end counter cash closing, month-end wallet liability, refunds register, and weekly low-balance alerts.
          </p>
        </div>
      </div>

      {/* Report Tabs + Export */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'gateway', label: 'Recharge vs Gateway (Daily)' },
                { id: 'cash-closing', label: 'Cash Day-End Closing (Daily)' },
                { id: 'liability', label: 'Wallet Liability (Month-End)' },
                { id: 'refunds', label: 'Refunds Register (Monthly)' },
                { id: 'low-balance', label: 'Low-Balance List (Weekly)' },
              ] as { id: ReportTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>

        {/* Report Body */}
        <div className="overflow-x-auto">
          {activeTab === 'gateway' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Gateway Ref</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Settlement Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {onlineEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {entry.dateLabel}, {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                      {branchName(entry.branchId)}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-800">
                      {entry.studentName}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-xs text-slate-600">
                      {entry.gatewayRef || 'PG-AUTO'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                      {formatINR(entry.amount)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {entry.gatewayStatus === 'Matched' ? (
                        <span className="text-emerald-700">Matched</span>
                      ) : (
                        <span className="text-rose-600">
                          Mismatch — Check Gateway
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'cash-closing' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Cash Counter</th>
                  <th className="py-3 px-4 text-right">Expected Cash</th>
                  <th className="py-3 px-4 text-right">Counted Cash (Editable)</th>
                  <th className="py-3 px-4 text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {branches.map((b) => {
                  const diff = b.countedCashToday - b.expectedCashToday;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {b.code} · {b.name}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {b.settings.cashCollectionEnabled ? (
                          <span className="text-emerald-700">ON</span>
                        ) : (
                          <span className="text-slate-400">OFF</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-800">
                        {formatINR(b.expectedCashToday)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          value={b.countedCashToday}
                          onChange={(e) =>
                            onUpdateCountedCash(
                              b.id,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-28 px-2.5 py-1 text-right font-mono-num font-bold text-sm rounded border border-slate-300"
                        />
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-bold ${
                          diff === 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {diff === 0 ? '₹0 Matched' : formatINR(diff)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {activeTab === 'liability' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Principal</th>
                  <th className="py-3 px-4 text-right">Enrolled Students</th>
                  <th className="py-3 px-4 text-right">
                    Unspent Parent Wallet Liability
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {branches.map((b) => {
                  const base =
                    BRANCH_COLLECTION_SUMMARY[b.id]?.walletLiability || 0;
                  const enrolled = b.classLimits.reduce(
                    (s, c) => s + c.enrolledCount,
                    0
                  );
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {b.code} · {b.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {b.principalName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                        {enrolled.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-amber-700">
                        {formatINR(base)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {activeTab === 'refunds' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Student &amp; Reason</th>
                  <th className="py-3 px-4">Approved By</th>
                  <th className="py-3 px-4">Settlement Ref</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {refunds.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {r.date}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                      {branchName(r.branchId)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {r.studentName} ({r.className})
                      </p>
                      <p className="text-xs text-slate-500">{r.reason}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {r.approvedBy}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-num">
                      {r.status === 'Settled' ? (
                        <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {r.settlementRef}
                        </span>
                      ) : r.status === 'Rejected' ? (
                        <span className="text-rose-600 font-semibold">
                          Rejected
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold">
                          {r.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                      {formatINR(r.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.status === 'Approved by Principal' ? (
                        <button
                          type="button"
                          onClick={() => onSettleRefund(r.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 whitespace-nowrap"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Mark Settled
                        </button>
                      ) : r.status === 'Settled' ? (
                        <span className="text-xs text-slate-400">
                          Tracked in Chalo
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {r.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'low-balance' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">QR ID</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Student &amp; Class</th>
                  <th className="py-3 px-4">Parent</th>
                  <th className="py-3 px-4 text-right">Alert Threshold</th>
                  <th className="py-3 px-4 text-right">Current Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {lowBalanceStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-num text-xs text-sky-700 font-semibold">
                      {s.qrCode}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                      {branchName(s.branchId)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.className}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {s.parentName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-600">
                      {formatINR(s.lowBalanceThreshold)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-rose-600">
                      {formatINR(s.walletBalance)}
                    </td>
                  </tr>
                ))}
                {lowBalanceStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-sm text-slate-500"
                    >
                      <FileSpreadsheet className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                      All parent wallets are currently above their alert threshold.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
