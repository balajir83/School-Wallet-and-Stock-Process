import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import {
  AppView,
  Branch,
  ItemCategory,
  LedgerEntry,
  RefundRecord,
  RoleMode,
  StockItem,
  StockMovement,
  StudentAccount,
} from './types/chalo';
import {
  INITIAL_BRANCHES,
  INITIAL_LEDGER,
  INITIAL_REFUNDS,
  INITIAL_STOCK,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_STUDENTS,
} from './data/seedData';
import { Sidebar } from './components/Sidebar';
import { ManagementDashboard } from './components/ManagementDashboard';
import { PrincipalDashboard } from './components/PrincipalDashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { ReportsView } from './components/ReportsView';
import { StockTrackingView } from './components/StockTrackingView';
import { WalletRechargeView } from './components/WalletRechargeView';
import { MobileAppWebView } from './components/MobileAppWebView';
import { RefundWorkflowView } from './components/RefundWorkflowView';
import { ChaloProcessView } from './components/ChaloProcessView';

export default function App() {
  const [role, setRole] = useState<RoleMode>('management');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    INITIAL_BRANCHES[0].id
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [branches, setBranches] = useState<Branch[]>(INITIAL_BRANCHES);
  const [stock, setStock] = useState<StockItem[]>(INITIAL_STOCK);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(
    INITIAL_STOCK_MOVEMENTS
  );
  const [students, setStudents] = useState<StudentAccount[]>(INITIAL_STUDENTS);
  const [ledger, setLedger] = useState<LedgerEntry[]>(INITIAL_LEDGER);
  const [refunds, setRefunds] = useState<RefundRecord[]>(INITIAL_REFUNDS);

  const selectedBranch =
    branches.find((b) => b.id === selectedBranchId) || branches[0];

  const handleDrillToBranch = (branchId: string) => {
    setSelectedBranchId(branchId);
    setRole('principal');
    setActiveView('dashboard');
  };

  const handleNavigate = (view: AppView, nextRole?: RoleMode) => {
    if (nextRole) setRole(nextRole);
    setActiveView(view);
  };

  const handleToggleBranchSetting = (
    branchId: string,
    key: 'cashCollectionEnabled' | 'walletRechargeEnabled'
  ) => {
    setBranches((prev) =>
      prev.map((b) =>
        b.id === branchId
          ? {
              ...b,
              settings: {
                ...b.settings,
                [key]: !b.settings[key],
              },
            }
          : b
      )
    );
  };

  const handleUpdateSellingPrice = (stockId: string, newPrice: number) => {
    setStock((prev) =>
      prev.map((s) =>
        s.id === stockId ? { ...s, sellingPrice: newPrice } : s
      )
    );
  };

  const handleAddStockPurchase = (payload: {
    branchId: string;
    sku: string;
    name: string;
    category: ItemCategory;
    purchasePrice: number;
    sellingPrice: number;
    qty: number;
    purchaseVoucher: string;
  }) => {
    const newId = `stk-${Date.now()}`;
    const newItem: StockItem = {
      id: newId,
      branchId: payload.branchId,
      sku: payload.sku,
      name: payload.name,
      category: payload.category,
      purchasePrice: payload.purchasePrice,
      sellingPrice: payload.sellingPrice,
      openingQty: 0,
      purchasedQty: payload.qty,
      issuedQty: 0,
      reorderLevel: Math.max(10, Math.round(payload.qty * 0.2)),
      purchaseVoucherRef: payload.purchaseVoucher,
    };
    setStock((prev) => [newItem, ...prev]);

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setStockMovements((prev) => [
      {
        id: `mov-${Date.now()}`,
        timestamp: `Today, ${timeStr}`,
        branchId: payload.branchId,
        stockId: newId,
        sku: payload.sku,
        itemName: payload.name,
        movementType: 'STOCK_PURCHASE',
        qtyDelta: payload.qty,
        balanceAfter: payload.qty,
        reference: payload.purchaseVoucher,
        actorName: 'School Admin Stock Entry',
      },
      ...prev,
    ]);
  };

  const handleAddCounterOperator = (
    branchId: string,
    studentName: string,
    username: string,
    classSection: string,
    shift: 'Morning Break' | 'Lunch Counter' | 'Full Day'
  ) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id !== branchId) return b;
        return {
          ...b,
          mappedOperators: [
            {
              id: `op-${Date.now()}`,
              studentName,
              username,
              classSection,
              weekLabel: 'Nov 30 – Dec 06',
              shift,
              active: true,
            },
            ...b.mappedOperators,
          ],
        };
      })
    );
  };

  const handleToggleOperatorActive = (branchId: string, operatorId: string) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id !== branchId) return b;
        return {
          ...b,
          mappedOperators: b.mappedOperators.map((op) =>
            op.id === operatorId ? { ...op, active: !op.active } : op
          ),
        };
      })
    );
  };

  const handleUpdateClassLimit = (
    branchId: string,
    className: string,
    newLimit: number
  ) => {
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id !== branchId) return b;
        return {
          ...b,
          classLimits: b.classLimits.map((cl) =>
            cl.className === className ? { ...cl, limitAmount: newLimit } : cl
          ),
        };
      })
    );
  };

  const handleCompleteCounterSale = (payload: {
    branchId: string;
    studentId: string;
    operatorName: string;
    operatorUsername: string;
    cart: { stockId: string; qty: number }[];
  }) => {
    const student = students.find((s) => s.id === payload.studentId);
    if (!student) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newMovements: StockMovement[] = [];
    const computedTotal = payload.cart.reduce((sum, c) => {
      const found = stock.find((s) => s.id === c.stockId);
      if (!found) return sum;
      const inHandAfter =
        found.openingQty + found.purchasedQty - (found.issuedQty + c.qty);
      newMovements.push({
        id: `mov-${Date.now()}-${found.id}`,
        timestamp: `Today, ${timeStr}`,
        branchId: payload.branchId,
        stockId: found.id,
        sku: found.sku,
        itemName: found.name,
        movementType: 'COUNTER_ISSUE',
        qtyDelta: -c.qty,
        balanceAfter: Math.max(0, inHandAfter),
        reference: `${student.qrCode} (${student.name})`,
        actorName: `${payload.operatorName} (@${payload.operatorUsername})`,
      });
      return sum + found.sellingPrice * c.qty;
    }, 0);

    const computedSummary = payload.cart
      .map((c) => {
        const found = stock.find((s) => s.id === c.stockId);
        return found ? `${c.qty}× ${found.name}` : '';
      })
      .filter(Boolean)
      .join(', ');

    setStock((prev) =>
      prev.map((item) => {
        const line = payload.cart.find((c) => c.stockId === item.id);
        if (!line) return item;
        return { ...item, issuedQty: item.issuedQty + line.qty };
      })
    );

    if (newMovements.length > 0) {
      setStockMovements((prev) => [...newMovements, ...prev]);
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.id === payload.studentId
          ? {
              ...s,
              walletBalance: Math.max(0, s.walletBalance - computedTotal),
            }
          : s
      )
    );

    const newEntry: LedgerEntry = {
      id: `led-${Date.now()}`,
      timestamp: timeStr,
      dateLabel: 'Today, Nov 30',
      branchId: payload.branchId,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      type: 'COUNTER_SALE',
      amount: computedTotal,
      itemsSummary: computedSummary,
      counterOperatorName: payload.operatorName,
      counterOperatorUsername: payload.operatorUsername,
      gatewayStatus: 'N/A',
    };

    setLedger((prev) => [newEntry, ...prev]);
  };

  const handleCompleteCashRecharge = (payload: {
    branchId: string;
    studentId: string;
    operatorName: string;
    operatorUsername: string;
    amount: number;
  }) => {
    const student = students.find((s) => s.id === payload.studentId);
    if (!student) return;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === payload.studentId
          ? { ...s, walletBalance: s.walletBalance + payload.amount }
          : s
      )
    );

    setBranches((prev) =>
      prev.map((b) =>
        b.id === payload.branchId
          ? {
              ...b,
              expectedCashToday: b.expectedCashToday + payload.amount,
              countedCashToday: b.countedCashToday + payload.amount,
            }
          : b
      )
    );

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newEntry: LedgerEntry = {
      id: `led-${Date.now()}`,
      timestamp: timeStr,
      dateLabel: 'Today, Nov 30',
      branchId: payload.branchId,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      type: 'RECHARGE_CASH',
      amount: payload.amount,
      itemsSummary: 'Cash Wallet Top-Up at Student Counter',
      counterOperatorName: payload.operatorName,
      counterOperatorUsername: payload.operatorUsername,
      gatewayStatus: 'N/A',
    };

    setLedger((prev) => [newEntry, ...prev]);
  };

  const handleWalletRecharge = (payload: {
    branchId: string;
    studentId: string;
    mode: 'ONLINE' | 'CASH';
    amount: number;
    channelLabel: string;
  }) => {
    const branch = branches.find((b) => b.id === payload.branchId);
    const activeOp =
      branch?.mappedOperators.find((o) => o.active) ||
      branch?.mappedOperators[0];

    if (payload.mode === 'CASH') {
      handleCompleteCashRecharge({
        branchId: payload.branchId,
        studentId: payload.studentId,
        operatorName: activeOp?.studentName || 'Counter Student',
        operatorUsername: activeOp?.username || 'counter.op',
        amount: payload.amount,
      });
      return;
    }

    const student = students.find((s) => s.id === payload.studentId);
    if (!student) return;

    setStudents((prev) =>
      prev.map((s) =>
        s.id === payload.studentId
          ? { ...s, walletBalance: s.walletBalance + payload.amount }
          : s
      )
    );

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newEntry: LedgerEntry = {
      id: `led-${Date.now()}`,
      timestamp: timeStr,
      dateLabel: 'Today, Nov 30',
      branchId: payload.branchId,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      type: 'RECHARGE_ONLINE',
      amount: payload.amount,
      itemsSummary: payload.channelLabel,
      gatewayRef: `PG-RZP-${Math.floor(88500 + Math.random() * 400)}`,
      gatewayStatus: 'Matched',
    };

    setLedger((prev) => [newEntry, ...prev]);
  };

  const handleCreateRefundEntry = (payload: {
    branchId: string;
    studentId: string;
    amount: number;
    reason: string;
  }) => {
    const student = students.find((s) => s.id === payload.studentId);
    if (!student) return;

    const newRefund: RefundRecord = {
      id: `ref-${Date.now()}`,
      branchId: payload.branchId,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      amount: payload.amount,
      reason: payload.reason,
      requestedBy: 'School Admin Office',
      approvedBy: 'Awaiting Principal',
      settlementRef: 'Pending Approval',
      status: 'Requested',
      date: 'Nov 30, 2026',
    };
    setRefunds((prev) => [newRefund, ...prev]);
  };

  const handleApproveRefund = (refundId: string) => {
    setRefunds((prev) =>
      prev.map((r) => {
        if (r.id !== refundId) return r;
        const br = branches.find((b) => b.id === r.branchId);
        return {
          ...r,
          status: 'Approved by Principal',
          approvedBy: br?.principalName || 'School Principal',
          settlementRef: 'Pending Settlement',
        };
      })
    );
  };

  const handleRejectRefund = (refundId: string) => {
    setRefunds((prev) =>
      prev.map((r) =>
        r.id === refundId
          ? {
              ...r,
              status: 'Rejected',
              approvedBy: 'Declined by Principal',
              settlementRef: 'N/A',
            }
          : r
      )
    );
  };

  const handleSettleRefund = (refundId: string) => {
    const target = refunds.find((r) => r.id === refundId);
    if (!target || target.status === 'Settled') return;

    const voucherRef = `REF-SET-${Math.floor(9050 + Math.random() * 900)}`;

    setRefunds((prev) =>
      prev.map((r) =>
        r.id === refundId
          ? {
              ...r,
              status: 'Settled',
              settlementRef: voucherRef,
            }
          : r
      )
    );

    setStudents((prev) =>
      prev.map((s) =>
        s.id === target.studentId
          ? { ...s, walletBalance: Math.max(0, s.walletBalance - target.amount) }
          : s
      )
    );

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const trackingEntry: LedgerEntry = {
      id: `led-${Date.now()}`,
      timestamp: timeStr,
      dateLabel: 'Today, Nov 30',
      branchId: target.branchId,
      studentId: target.studentId,
      studentName: target.studentName,
      className: target.className,
      type: 'REFUND_SETTLED',
      amount: target.amount,
      itemsSummary: `Refund Settled: ${target.reason}`,
      settlementVoucherNo: voucherRef,
      gatewayStatus: 'N/A',
    };

    setLedger((prev) => [trackingEntry, ...prev]);
  };

  const handleUpdateCountedCash = (branchId: string, countedCash: number) => {
    setBranches((prev) =>
      prev.map((b) =>
        b.id === branchId ? { ...b, countedCashToday: countedCash } : b
      )
    );
  };

  const breadcrumbText = (() => {
    switch (activeView) {
      case 'chalo-process':
        return 'ChaloSchools / Chalo Process / End-to-End Flow';
      case 'stock-tracking':
        return 'ChaloSchools / Stock Tracking / In Hand & Movements';
      case 'wallet-recharge':
        return 'ChaloSchools / Wallet Recharge / Online & Counter Cash';
      case 'mobile-app':
        return 'ChaloSchools / Mobile App Web / Parent Wallet & History';
      case 'refunds':
        return 'ChaloSchools / Refunds & Approval / School Admin & Principal';
      case 'reports':
        return 'ChaloSchools / Chalo Reports / 5 Audit Registers';
      default:
        return role === 'management'
          ? 'ChaloSchools / Management / All Branches Overview'
          : role === 'principal'
          ? `ChaloSchools / Principal / ${selectedBranch.name}`
          : `ChaloSchools / Student Counter / ${selectedBranch.name}`;
    }
  })();

  return (
    <div className="min-h-screen flex bg-[#F4F7FB] text-slate-900">
      <Sidebar
        role={role}
        activeView={activeView}
        onChangeRole={setRole}
        onChangeView={setActiveView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, Role Quick-Switch / Action on right */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
              {breadcrumbText}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-slate-100">
              {(
                [
                  { id: 'management', label: 'Management' },
                  { id: 'principal', label: 'Principal' },
                  { id: 'student', label: 'Student' },
                ] as { id: RoleMode; label: string }[]
              ).map((r) => {
                const isActive =
                  activeView === 'dashboard' && role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRole(r.id);
                      setActiveView('dashboard');
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                setActiveView(
                  activeView === 'chalo-process'
                    ? 'dashboard'
                    : 'chalo-process'
                )
              }
              className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              {activeView === 'chalo-process'
                ? 'Back to Dashboard'
                : 'Chalo Process'}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'chalo-process' ? (
            <ChaloProcessView
              branches={branches}
              stock={stock}
              ledger={ledger}
              refunds={refunds}
              onNavigate={handleNavigate}
            />
          ) : activeView === 'stock-tracking' ? (
            <StockTrackingView
              branches={branches}
              stock={stock}
              movements={stockMovements}
              onAddStockPurchase={handleAddStockPurchase}
              onUpdateSellingPrice={handleUpdateSellingPrice}
            />
          ) : activeView === 'wallet-recharge' ? (
            <WalletRechargeView
              branches={branches}
              students={students}
              ledger={ledger}
              onRechargeWallet={handleWalletRecharge}
            />
          ) : activeView === 'mobile-app' ? (
            <MobileAppWebView
              branches={branches}
              students={students}
              ledger={ledger}
              onOnlineRecharge={(p) =>
                handleWalletRecharge({ ...p, mode: 'ONLINE' })
              }
            />
          ) : activeView === 'refunds' ? (
            <RefundWorkflowView
              branches={branches}
              students={students}
              refunds={refunds}
              onCreateRefundEntry={handleCreateRefundEntry}
              onApproveRefund={handleApproveRefund}
              onRejectRefund={handleRejectRefund}
              onSettleRefund={handleSettleRefund}
            />
          ) : activeView === 'reports' ? (
            <ReportsView
              branches={branches}
              ledger={ledger}
              refunds={refunds}
              students={students}
              onUpdateCountedCash={handleUpdateCountedCash}
              onSettleRefund={handleSettleRefund}
            />
          ) : role === 'management' ? (
            <ManagementDashboard
              branches={branches}
              stock={stock}
              ledger={ledger}
              onDrillToBranch={handleDrillToBranch}
              onOpenReports={() => setActiveView('reports')}
            />
          ) : role === 'principal' ? (
            <PrincipalDashboard
              branches={branches}
              selectedBranchId={selectedBranchId}
              onSelectBranch={setSelectedBranchId}
              stock={stock}
              ledger={ledger}
              onToggleSetting={handleToggleBranchSetting}
              onUpdateSellingPrice={handleUpdateSellingPrice}
              onAddStockPurchase={handleAddStockPurchase}
              onAddCounterOperator={handleAddCounterOperator}
              onToggleOperatorActive={handleToggleOperatorActive}
              onUpdateClassLimit={handleUpdateClassLimit}
              onOpenCounter={() => {
                setRole('student');
                setActiveView('dashboard');
              }}
            />
          ) : (
            <StudentDashboard
              branches={branches}
              selectedBranchId={selectedBranchId}
              onSelectBranch={setSelectedBranchId}
              stock={stock}
              students={students}
              ledger={ledger}
              onCompleteCounterSale={handleCompleteCounterSale}
              onCompleteCashRecharge={handleCompleteCashRecharge}
            />
          )}
        </main>
      </div>
    </div>
  );
}
