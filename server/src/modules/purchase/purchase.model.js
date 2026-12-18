const mongoose = require('mongoose');

// Purchase Order Model
const PurchaseOrderSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  poNo: { type: String, required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
  supplierName: { type: String, required: true },
  supplierGSTIN: { type: String },
  orderDate: { type: Date, default: Date.now },
  expectedDeliveryDate: { type: Date },
  status: {
    type: String,
    enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PARTIALLY_RECEIVED', 'COMPLETED', 'CANCELLED'],
    default: 'APPROVED'
  },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    sku: { type: String },
    packSize: { type: String },
    orderQty: { type: Number, required: true },
    ratePaise: { type: Number, required: true }, // Estimated PTS
    gstRate: { type: Number, required: true },
    taxableAmountPaise: { type: Number, required: true },
    totalTaxPaise: { type: Number, required: true },
    grandTotalPaise: { type: Number, required: true },
    receivedQty: { type: Number, default: 0 }
  }],
  taxableAmountPaise: { type: Number, required: true },
  totalTaxPaise: { type: Number, required: true },
  grandTotalPaise: { type: Number, required: true },
  approvedBy: { type: String },
  notes: { type: String }
}, { timestamps: true });

PurchaseOrderSchema.index({ tenantId: 1, poNo: 1 }, { unique: true });

// Goods Receipt Note (GRN) Model
const GRNSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  grnNo: { type: String, required: true },
  poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
  poNo: { type: String, required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String, required: true },
  supplierInvoiceNo: { type: String, required: true },
  supplierInvoiceDate: { type: Date, default: Date.now },
  receivedDate: { type: Date, default: Date.now },
  receivedBy: { type: String, required: true },
  status: { type: String, enum: ['DRAFT', 'POSTED', 'FLAGGED_MISMATCH'], default: 'POSTED' },
  coldChainVerified: { type: Boolean, default: true },
  threeWayMatchStatus: {
    type: String,
    enum: ['MATCHED', 'PRICE_MISMATCH', 'QTY_MISMATCH', 'PENDING'],
    default: 'MATCHED'
  },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    batchNo: { type: String, required: true },
    mfgDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    mrpPaise: { type: Number, required: true },
    ptrPaise: { type: Number, required: true },
    ptsPaise: { type: Number, required: true },
    orderedQty: { type: Number, required: true },
    receivedQty: { type: Number, required: true },
    freeQty: { type: Number, default: 0 },
    damagedQty: { type: Number, default: 0 },
    acceptedQty: { type: Number, required: true },
    storageLocation: { type: String, default: 'Bin-A1' },
    createdBatchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' }
  }],
  notes: { type: String }
}, { timestamps: true });

GRNSchema.index({ tenantId: 1, grnNo: 1 }, { unique: true });

// Purchase Invoice Model
const PurchaseInvoiceSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  invoiceNo: { type: String, required: true },
  grnId: { type: mongoose.Schema.Types.ObjectId, ref: 'GRN', required: true },
  grnNo: { type: String, required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String, required: true },
  supplierInvoiceNo: { type: String, required: true },
  date: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  taxableAmountPaise: { type: Number, required: true },
  cgstPaise: { type: Number, default: 0 },
  sgstPaise: { type: Number, default: 0 },
  igstPaise: { type: Number, default: 0 },
  totalTaxPaise: { type: Number, required: true },
  grandTotalPaise: { type: Number, required: true },
  paidAmountPaise: { type: Number, default: 0 },
  status: { type: String, enum: ['UNPAID', 'PARTIALLY_PAID', 'PAID'], default: 'UNPAID' }
}, { timestamps: true });

const PurchaseOrder = mongoose.model('PurchaseOrder', PurchaseOrderSchema);
const GRN = mongoose.model('GRN', GRNSchema);
const PurchaseInvoice = mongoose.model('PurchaseInvoice', PurchaseInvoiceSchema);

module.exports = {
  PurchaseOrder,
  GRN,
  PurchaseInvoice
};
