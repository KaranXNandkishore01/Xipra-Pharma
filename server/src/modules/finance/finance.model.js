const mongoose = require('mongoose');

// Chart of Accounts
const AccountSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  code: { type: String, required: true }, // e.g. '1001', '1100', '4001'
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'],
    required: true
  },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  description: { type: String },
  isSystem: { type: Boolean, default: false }
}, { timestamps: true });

AccountSchema.index({ tenantId: 1, code: 1 }, { unique: true });

// Double-Entry Journal Voucher (Debits Must Equal Credits)
const JournalEntrySchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  entryNo: { type: String, required: true },
  date: { type: Date, required: true, default: Date.now },
  refType: {
    type: String,
    enum: ['INVOICE', 'RECEIPT', 'PURCHASE_INVOICE', 'PAYMENT', 'CREDIT_NOTE', 'DEBIT_NOTE', 'PAYROLL', 'MANUAL'],
    required: true
  },
  refId: { type: String },
  refDocNo: { type: String },
  narration: { type: String, required: true },
  lines: [{
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    accountCode: { type: String, required: true },
    accountName: { type: String, required: true },
    debitPaise: { type: Number, default: 0, min: 0 },
    creditPaise: { type: Number, default: 0, min: 0 },
    partyId: { type: String },
    partyType: { type: String, enum: ['CUSTOMER', 'SUPPLIER', 'EMPLOYEE', 'NONE'], default: 'NONE' }
  }],
  totalDebitPaise: { type: Number, required: true },
  totalCreditPaise: { type: Number, required: true }
}, { timestamps: true });

JournalEntrySchema.index({ tenantId: 1, date: -1 });

// Customer Receipts (Money Collection)
const ReceiptSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  receiptNo: { type: String, required: true },
  date: { type: Date, default: Date.now },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  customerName: { type: String, required: true },
  collectedBy: { type: String }, // Rep Name
  mode: { type: String, enum: ['CASH', 'UPI', 'NEFT_RTGS', 'CHEQUE'], required: true },
  chequeNo: { type: String },
  chequeDate: { type: Date },
  upiRef: { type: String },
  amountPaise: { type: Number, required: true, min: 1 },
  unallocatedPaise: { type: Number, default: 0 },
  allocations: [{
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
    invoiceNo: { type: String, required: true },
    amountPaise: { type: Number, required: true }
  }],
  notes: { type: String }
}, { timestamps: true });

// Supplier Payments
const PaymentSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  paymentNo: { type: String, required: true },
  date: { type: Date, default: Date.now },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
  supplierName: { type: String, required: true },
  mode: { type: String, enum: ['NEFT_RTGS', 'CHEQUE', 'UPI', 'CASH'], required: true },
  refNo: { type: String },
  amountPaise: { type: Number, required: true, min: 1 },
  allocations: [{
    purchaseInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseInvoice' },
    invoiceNo: { type: String },
    amountPaise: { type: Number }
  }],
  notes: { type: String }
}, { timestamps: true });

const Account = mongoose.model('Account', AccountSchema);
const JournalEntry = mongoose.model('JournalEntry', JournalEntrySchema);
const Receipt = mongoose.model('Receipt', ReceiptSchema);
const Payment = mongoose.model('Payment', PaymentSchema);

module.exports = {
  Account,
  JournalEntry,
  Receipt,
  Payment
};
