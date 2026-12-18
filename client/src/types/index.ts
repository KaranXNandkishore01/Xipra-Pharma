export type UserRole =
  | 'OWNER_ADMIN'
  | 'SALES_REP'
  | 'WAREHOUSE_STAFF'
  | 'ACCOUNTS_FINANCE'
  | 'PURCHASE_MANAGER'
  | 'HR_MANAGER'
  | 'CHEMIST_PORTAL';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: string[];
  branchId: string;
  customerId?: string;
}

export interface Product {
  _id: string;
  sku: string;
  name: string;
  composition: string;
  manufacturer: string;
  hsn: string;
  gstRate: number;
  schedule: 'NONE' | 'SCHEDULE_H' | 'SCHEDULE_H1' | 'SCHEDULE_X' | 'NARCOTICS';
  packSize: string;
  storageClass: 'ROOM_TEMPERATURE' | 'COLD_CHAIN' | 'DEEP_FREEZE';
  temperatureRange: string;
  minShelfLifeDays: number;
  reorderLevel: number;
  active: boolean;
}

export interface StockItem {
  _id: string;
  productId: string;
  productName: string;
  sku: string;
  composition: string;
  manufacturer: string;
  hsn: string;
  gstRate: number;
  schedule: string;
  storageClass: string;
  temperatureRange: string;
  batchId: string;
  batchNo: string;
  mfgDate: string;
  expiryDate: string;
  mrpPaise: number;
  ptrPaise: number;
  ptsPaise: number;
  warehouseId: string;
  onHand: number;
  reserved: number;
  available: number;
  daysToExpiry: number;
  expiryStatus: 'NORMAL' | 'ALERT_90' | 'NEAR_60' | 'CRITICAL_30' | 'EXPIRED';
}

export interface Customer {
  _id: string;
  code: string;
  name: string;
  type: string;
  gstin?: string;
  state: string;
  stateCode: string;
  drugLicenceNo: string;
  licenceExpiry: string;
  creditLimitPaise: number;
  creditDays: number;
  outstandingPaise: number;
  routeId: string;
  phone: string;
  email?: string;
  address: string;
  pincode: string;
  active: boolean;
}

export interface Supplier {
  _id: string;
  code: string;
  name: string;
  gstin: string;
  state: string;
  stateCode: string;
  drugLicenceNo?: string;
  paymentTermsDays: number;
  contactPerson?: string;
  phone: string;
  email?: string;
  address: string;
}

export interface SalesOrder {
  _id: string;
  orderNo: string;
  customerId: string;
  customerName: string;
  repName?: string;
  orderDate: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'PICKED' | 'INVOICED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  approvalReason?: string;
  approvedBy?: string;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  grandTotalPaise: number;
  deliveryRoute?: string;
  lines: Array<{
    productId: string;
    productName: string;
    sku: string;
    schedule: string;
    qty: number;
    bonusQty: number;
    ratePaise: number;
    mrpPaise: number;
    discountPercent: number;
    taxableAmountPaise: number;
    gstRate: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalTaxPaise: number;
    grandTotalPaise: number;
    allocations: Array<{
      batchId: string;
      batchNo: string;
      expiryDate: string;
      qty: number;
    }>;
  }>;
}

export interface Invoice {
  _id: string;
  invoiceNo: string;
  orderId?: string;
  orderNo?: string;
  date: string;
  dueDate: string;
  customerId: string | Customer;
  customerName: string;
  customerGSTIN?: string;
  customerLicenceNo: string;
  buyerStateCode: string;
  lines: Array<{
    productId?: string;
    productName: string;
    hsn: string;
    schedule: string;
    batchNo: string;
    expiryDate: string;
    qty: number;
    bonusQty: number;
    mrpPaise: number;
    ratePaise: number;
    discountPercent: number;
    taxableAmountPaise: number;
    gstRate: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalTaxPaise: number;
    grandTotalPaise: number;
  }>;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  grandTotalPaise: number;
  paidAmountPaise: number;
  status: 'ISSUED' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED' | 'OVERDUE';
  irn?: string;
  ewayBillNo?: string;
  ewayBillValidUntil?: string;
}

export interface PurchaseOrder {
  _id: string;
  poNo: string;
  supplierId: string;
  supplierName: string;
  orderDate: string;
  status: string;
  taxableAmountPaise: number;
  totalTaxPaise: number;
  grandTotalPaise: number;
  lines: Array<{
    productId: string;
    productName: string;
    orderQty: number;
    ratePaise: number;
    gstRate: number;
    taxableAmountPaise: number;
    totalTaxPaise: number;
    grandTotalPaise: number;
    receivedQty: number;
  }>;
}

export interface GRN {
  _id: string;
  grnNo: string;
  poNo: string;
  supplierName: string;
  supplierInvoiceNo: string;
  receivedDate: string;
  receivedBy: string;
  coldChainVerified: boolean;
  threeWayMatchStatus: 'MATCHED' | 'PRICE_MISMATCH' | 'QTY_MISMATCH';
  lines: Array<{
    productName: string;
    batchNo: string;
    expiryDate: string;
    orderedQty: number;
    receivedQty: number;
    acceptedQty: number;
    damagedQty: number;
    mrpPaise: number;
    ptrPaise: number;
    ptsPaise: number;
  }>;
}

export interface StockLedgerEntry {
  _id: string;
  createdAt: string;
  productId: { name: string; sku: string };
  batchNo: string;
  warehouseId: string;
  binId: string;
  qtyChange: number;
  type: string;
  refType: string;
  refDocNo: string;
  balanceAfter: number;
  notes?: string;
}

export interface ColdChainLog {
  _id: string;
  createdAt: string;
  equipmentCode: string;
  equipmentName: string;
  temperatureCelsius: number;
  humidityPercent?: number;
  status: 'NORMAL' | 'WARNING' | 'BREACH';
  loggedBy: string;
  notes?: string;
}

export interface ReceivablesAgeingCustomer {
  customerId: string;
  customerName: string;
  drugLicenceNo: string;
  creditLimitPaise: number;
  creditDays: number;
  totalOutstandingPaise: number;
  bucket_0_30: number;
  bucket_31_60: number;
  bucket_61_90: number;
  bucket_90_plus: number;
  invoices: Array<{
    invoiceId: string;
    invoiceNo: string;
    date: string;
    dueDate: string;
    grandTotalPaise: number;
    unpaidPaise: number;
    ageDays: number;
  }>;
}

export interface JournalEntry {
  _id: string;
  entryNo: string;
  date: string;
  refType: string;
  refDocNo: string;
  narration: string;
  totalDebitPaise: number;
  totalCreditPaise: number;
  lines: Array<{
    accountCode: string;
    accountName: string;
    debitPaise: number;
    creditPaise: number;
    partyType: string;
  }>;
}

export interface ScheduleHRecord {
  _id: string;
  date: string;
  invoiceNo: string;
  customerName: string;
  customerLicenceNo: string;
  doctorName: string;
  patientName: string;
  productName: string;
  composition: string;
  drugSchedule: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
}

export interface Licence {
  _id: string;
  ownerType: string;
  ownerName: string;
  licenceType: string;
  licenceNo: string;
  validFrom: string;
  validTo: string;
  status: string;
}

export interface DashboardSummary {
  todaySalesPaise: number;
  monthSalesPaise: number;
  todayPurchasesPaise: number;
  inventoryValuePaise: number;
  totalReceivablesPaise: number;
  expiringBatchesCount: number;
  pendingApprovalCount: number;
  readyForInvoiceCount: number;
  customerCount: number;
}
