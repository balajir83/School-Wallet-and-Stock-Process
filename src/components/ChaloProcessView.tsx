import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  AppView,
  Branch,
  LedgerEntry,
  RefundRecord,
  RoleMode,
  StockItem,
} from '../types/chalo';

interface ChaloProcessViewProps {
  branches: Branch[];
  stock: StockItem[];
  ledger: LedgerEntry[];
  refunds: RefundRecord[];
  onNavigate: (view: AppView, role?: RoleMode) => void;
}

export const ChaloProcessView: React.FC<ChaloProcessViewProps> = ({
  branches,
  stock,
  ledger,
  refunds,
  onNavigate,
}) => {
  const belowCostCount = stock.filter(
    (s) => s.sellingPrice < s.purchasePrice
  ).length;
  const activeOperatorsCount = branches.reduce(
    (sum, b) => sum + b.mappedOperators.filter((o) => o.active).length,
    0
  );
  const pendingRefundsCount = refunds.filter(
    (r) => r.status === 'Requested' || r.status === 'Approved by Principal'
  ).length;

  const processSteps: {
    step: number;
    title: string;
    system: 'Chalo' | 'Chalo Student Counter' | 'Chalo & Mobile App';
    description: string;
    metric: string;
    actionLabel: string;
    targetView: AppView;
    targetRole?: RoleMode;
    accent: string;
  }[] = [
    {
      step: 1,
      title: 'Purchase stock & selling price setup',
      system: 'Chalo',
      description:
        'School admin records purchased stock with cost price and locked selling price per item in Chalo.',
      metric:
        belowCostCount > 0
          ? `${belowCostCount} item blocked (< cost)`
          : `${stock.length} SKU items active`,
      actionLabel: 'Open Stock Tracking',
      targetView: 'stock-tracking',
      accent: 'from-violet-500 to-indigo-500',
    },
    {
      step: 2,
      title: 'Counter student mapping',
      system: 'Chalo',
      description:
        'Principal or school admin maps weekly students to run the counter; usernames update automatically.',
      metric: `${activeOperatorsCount} active student operators`,
      actionLabel: 'Manage Weekly Mapping',
      targetView: 'dashboard',
      targetRole: 'principal',
      accent: 'from-indigo-500 to-blue-600',
    },
    {
      step: 3,
      title: 'Wallet recharge (Online & Counter Cash)',
      system: 'Chalo',
      description:
        'Parents recharge online or pay cash at the student counter (when ON) within the class wallet limit.',
      metric: `${
        ledger.filter(
          (l) => l.type === 'RECHARGE_ONLINE' || l.type === 'RECHARGE_CASH'
        ).length
      } recharge credits`,
      actionLabel: 'Open Wallet Recharge',
      targetView: 'wallet-recharge',
      accent: 'from-cyan-500 to-teal-500',
    },
    {
      step: 4,
      title: 'QR scan and item issue',
      system: 'Chalo Student Counter',
      description:
        'Mapped student scans ID card QR, issues stock in hand at locked rates, and saves operator name.',
      metric: `${
        ledger.filter((l) => l.type === 'COUNTER_SALE').length
      } counter QR bills`,
      actionLabel: 'Open Student QR Counter',
      targetView: 'dashboard',
      targetRole: 'student',
      accent: 'from-emerald-500 to-green-600',
    },
    {
      step: 5,
      title: 'Wallet tracking & Mobile App history',
      system: 'Chalo & Mobile App',
      description:
        'Every credit and debit appears in wallet history; parents view live balance and passbook in Mobile App.',
      metric: `${ledger.length} total ledger entries`,
      actionLabel: 'Open Mobile App Web',
      targetView: 'mobile-app',
      accent: 'from-teal-500 to-sky-500',
    },
    {
      step: 6,
      title: 'School refund entry & Principal approval',
      system: 'Chalo',
      description:
        'School office logs TC closure or item return refunds; Principal approves and settles inside Chalo.',
      metric: `${pendingRefundsCount} pending approval / settlement`,
      actionLabel: 'Open Refund Approval',
      targetView: 'refunds',
      accent: 'from-rose-500 to-orange-500',
    },
    {
      step: 7,
      title: 'Class promotion carry-forward',
      system: 'Chalo',
      description:
        'When a student is promoted to the next class, unspent wallet balance carries forward automatically.',
      metric: 'Auto carry-forward active',
      actionLabel: 'Verify Branch Settings',
      targetView: 'dashboard',
      targetRole: 'principal',
      accent: 'from-purple-500 to-violet-600',
    },
    {
      step: 8,
      title: 'Management & Principal dashboards',
      system: 'Chalo',
      description:
        'Management views collections and stock in hand across all branches; Principals view branch-wise data.',
      metric: `${branches.length} branches live`,
      actionLabel: 'Open Management View',
      targetView: 'dashboard',
      targetRole: 'management',
      accent: 'from-sky-500 to-cyan-500',
    },
    {
      step: 9,
      title: 'Chalo audit & closing reports',
      system: 'Chalo',
      description:
        'Gateway match, day-end cash closing, wallet liability, refunds register, and low-balance alerts.',
      metric: '5 live operational reports',
      actionLabel: 'Open Chalo Reports',
      targetView: 'reports',
      accent: 'from-amber-500 to-yellow-500',
    },
  ];

  const systemColor = (sys: string) => {
    if (sys === 'Chalo Student Counter') return 'bg-emerald-100 text-emerald-800';
    if (sys === 'Chalo & Mobile App') return 'bg-teal-100 text-teal-800';
    return 'bg-sky-100 text-sky-800';
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-gradient-to-r from-[#0B3B5B] via-indigo-700 to-sky-600 p-6 text-white shadow-sm">
        <div className="space-y-1">
          <p className="text-xs font-medium text-sky-200">
            ChaloSchools Process Architecture · End-to-End Chalo &amp; Mobile App Flow
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            School Wallet &amp; Stock Chalo Process
          </h1>
          <p className="text-sm text-sky-100 max-w-3xl">
            Interactive map of every step across Chalo Stock, Student Counter, Wallet Ledger, and the Parent Mobile App. Click any step to jump directly into its live screen.
          </p>
        </div>
      </div>

      {/* Visual End-to-End Flow Row */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-bold text-slate-900">
            Every Stock Issue, Recharge &amp; Refund Passes Through One Wallet Ledger in Chalo
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
              Chalo Core
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Student Counter
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" />
              Mobile App
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('stock-tracking')}
            className="text-left p-4 rounded-xl bg-violet-50 border border-violet-200 hover:border-violet-400 transition-colors"
          >
            <p className="font-bold text-violet-900">1. Stock &amp; Price Setup</p>
            <p className="text-violet-800/80 mt-1">
              Record purchased stock with cost and selling price per branch.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wallet-recharge')}
            className="text-left p-4 rounded-xl bg-sky-50 border border-sky-200 hover:border-sky-400 transition-colors"
          >
            <p className="font-bold text-sky-900">2. Wallet Recharge &amp; Ledger</p>
            <p className="text-sky-800/80 mt-1">
              Online or counter cash top-up within class-wise ₹ ceiling.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard', 'student')}
            className="text-left p-4 rounded-xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400 transition-colors"
          >
            <p className="font-bold text-emerald-900">
              3. Student Counter &amp; Mobile App
            </p>
            <p className="text-emerald-800/80 mt-1">
              QR scan &amp; item issue by mapped student; Mobile App shows live history.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('refunds')}
            className="text-left p-4 rounded-xl bg-rose-50 border border-rose-200 hover:border-rose-400 transition-colors"
          >
            <p className="font-bold text-rose-900">
              4. School Refund &amp; Approval
            </p>
            <p className="text-rose-800/80 mt-1">
              Office logs refund → Principal approves → settled in Chalo ledger.
            </p>
          </button>
        </div>
      </div>

      {/* 9 Process Steps Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {processSteps.map((s) => (
          <div
            key={s.step}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className={`h-1.5 bg-gradient-to-r ${s.accent}`} />
              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-bold text-slate-500">
                    Step {String(s.step).padStart(2, '0')}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${systemColor(
                      s.system
                    )}`}
                  >
                    {s.system}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {s.description}
                </p>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs font-mono-num font-semibold text-slate-700 truncate">
                {s.metric}
              </span>
              <button
                type="button"
                onClick={() => onNavigate(s.targetView, s.targetRole)}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0"
              >
                {s.actionLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Business Rules & Controls Compliance Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">
          Active Chalo Controls &amp; Business Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            {belowCostCount > 0 ? (
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <div>
              <p className="font-bold text-slate-900">Selling Price Check</p>
              <p className="text-slate-600 mt-1">
                Items priced below purchase cost cannot be billed at the counter ({belowCostCount} currently blocked).
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-slate-900">
                No Price Change at Counter
              </p>
              <p className="text-slate-600 mt-1">
                Counter student operators issue items at locked item-master rates only.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-slate-900">
                Checks Before Sale &amp; Recharge Limits
              </p>
              <p className="text-slate-600 mt-1">
                Validates wallet balance, frozen card status, cash collection toggle, and class-wise ₹ ceilings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
