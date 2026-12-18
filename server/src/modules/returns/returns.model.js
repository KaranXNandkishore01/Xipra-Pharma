const mongoose = require('mongoose');

// Sales Return (Customer Returns)
const SalesReturnSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  returnNo: { type: String, required: true },
  refInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
  refInvoiceNo: { type: String },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  reason: {
    type: String,
    enum: ['EXPIRED', 'NEAR_EXPIRY', 'BREAKAGE', 'WRONG_SUPPLY', 'SLOW_MOVING'],
    required: true
  },
  status: {
    type: String,
    enum: ['RECEIVED_QUARANTINE', 'INSPECTED', 'CREDIT_NOTE_ISSUED', 'REJECTED'],
    default: 'RECEIVED_QUARANTINE'
  },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
    batchNo: { type: String, required: true },
    expiryDate: { type: Date },
    qty: { type: Number, required: true },
    ratePaise: { type: Number, required: true },
    taxableAmountPaise: { type: Number, required: true },
    gstRate: { type: Number, default: 12 },
    totalTaxPaise: { type: Number, required: true },
    grandTotalPaise: { type: Number, required: true },
    disposition: { type: String, enum: ['RESTOCK', 'SUPPLIER_RETURN', 'DESTROY'], default: 'SUPPLIER_RETURN' }
  }],
  totalAmountPaise: { type: Number, required: true },
  creditNoteId: { type: mongoose.Schema.Types.ObjectId, ref: 'CreditNote' },
  creditNoteNo: { type: String },
  notes: { type: String }
}, { timestamps: true });

// Credit Note (Issued to Customer)
const CreditNoteSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  creditNoteNo: { type: String, required: true },
  date: { type: Date, default: Date.now },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  salesReturnId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesReturn' },
  amountPaise: { type: Number, required: true },
  reason: { type: String, required: true }
}, { timestamps: true });

// Purchase Return / Supplier Debit Note
const PurchaseReturnSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  debitNoteNo: { type: String, required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String, required: true },
  claimStatus: {
    type: String,
    enum: ['CLAIM_SUBMITTED', 'SETTLED_CREDIT_NOTE', 'REPLACED', 'REJECTED'],
    default: 'CLAIM_SUBMITTED'
  },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
    batchNo: { type: String, required: true },
    qty: { type: Number, required: true },
    ratePaise: { type: Number, required: true },
    grandTotalPaise: { type: Number, required: true }
  }],
  totalAmountPaise: { type: Number, required: true },
  supplierCreditNoteRef: { type: String },
  notes: { type: String }
}, { timestamps: true });

const SalesReturn = mongoose.model('SalesReturn', SalesReturnSchema);
const CreditNote = mongoose.model('CreditNote', CreditNoteSchema);
const PurchaseReturn = mongoose.model('PurchaseReturn', PurchaseReturnSchema);

module.exports = {
  SalesReturn,
  CreditNote,
  PurchaseReturn
};
