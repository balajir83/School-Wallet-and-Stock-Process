export type RoleMode = 'management' | 'principal' | 'student';

export type AppView =
  | 'dashboard'
  | 'chalo-process'
  | 'stock-tracking'
  | 'wallet-recharge'
  | 'mobile-app'
  | 'refunds'
  | 'reports';

export type ItemCategory =
  | 'Books'
  | 'Notebooks'
  | 'Uniforms'
  | 'Stationery'
  | 'Lab & Kits';

export interface CounterStudentMapping {
  id: string;
  studentName: string;
  username: string;
  classSection: string;
  weekLabel: string;
  shift: 'Morning Break' | 'Lunch Counter' | 'Full Day';
  active: boolean;
}

export interface ClassWalletLimit {
  className: string;
  limitAmount: number;
  enrolledCount: number;
}

export interface BranchSettings {
  cashCollectionEnabled: boolean;
  walletRechargeEnabled: boolean;
  autoPromotionCarryForward: boolean;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  principalName: string;
  accentHex: string;
  settings: BranchSettings;
  classLimits: ClassWalletLimit[];
  mappedOperators: CounterStudentMapping[];
  expectedCashToday: number;
  countedCashToday: number;
}

export interface StockItem {
  id: string;
  branchId: string;
  sku: string;
  name: string;
  category: ItemCategory;
  purchasePrice: number;
  sellingPrice: number;
  openingQty: number;
  purchasedQty: number;
  issuedQty: number;
  reorderLevel: number;
  purchaseVoucherRef: string;
}

export interface StockMovement {
  id: string;
  timestamp: string;
  branchId: string;
  stockId: string;
  sku: string;
  itemName: string;
  movementType: 'STOCK_PURCHASE' | 'COUNTER_ISSUE' | 'OPENING';
  qtyDelta: number;
  balanceAfter: number;
  reference: string;
  actorName: string;
}

export interface StudentAccount {
  id: string;
  qrCode: string;
  name: string;
  className: string;
  branchId: string;
  parentName: string;
  walletBalance: number;
  cardStatus: 'Active' | 'Frozen';
  lowBalanceThreshold: number;
}

export type LedgerEntryType =
  | 'RECHARGE_ONLINE'
  | 'RECHARGE_CASH'
  | 'COUNTER_SALE'
  | 'REFUND_SETTLED';

export interface LedgerEntry {
  id: string;
  timestamp: string;
  dateLabel: string;
  branchId: string;
  studentId: string;
  studentName: string;
  className: string;
  type: LedgerEntryType;
  amount: number;
  itemsSummary: string;
  counterOperatorUsername?: string;
  counterOperatorName?: string;
  settlementVoucherNo?: string;
  gatewayRef?: string;
  gatewayStatus: 'Matched' | 'Mismatch' | 'N/A';
}

export type RefundStatus =
  | 'Requested'
  | 'Approved by Principal'
  | 'Settled'
  | 'Rejected';

export interface RefundRecord {
  id: string;
  branchId: string;
  studentId: string;
  studentName: string;
  className: string;
  amount: number;
  reason: string;
  requestedBy: string;
  approvedBy: string;
  settlementRef: string;
  status: RefundStatus;
  date: string;
}

export interface DailyTrendPoint {
  day: string;
  onlineRecharge: number;
  cashRecharge: number;
  counterSales: number;
}
