const mongoose = require('mongoose');

// Sales Order Model
const SalesOrderSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  orderNo: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  customerName: { type: String, required: true },
  repId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  repName: { type: String },
  orderDate: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: [
      'DRAFT',
      'PENDING_APPROVAL',
      'CONFIRMED',
      'PICKED',
      'INVOICED',
      'DISPATCHED',
      'DELIVERED',
      'CANCELLED'
    ],
    default: 'CONFIRMED'
  },
  approvalReason: { type: String },
  approvedBy: { type: String },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    sku: { type: String },
    composition: { type: String },
    schedule: { type: String, default: 'NONE' },
    storageClass: { type: String, default: 'ROOM_TEMPERATURE' },
    qty: { type: Number, required: true },
    bonusQty: { type: Number, default: 0 }, // free units from scheme
    ratePaise: { type: Number, required: true },
    mrpPaise: { type: Number, required: true },
    discountPercent: { type: Number, default: 0 },
    taxableAmountPaise: { type: Number, required: true },
    gstRate: { type: Number, required: true },
    cgstPaise: { type: Number, default: 0 },
    sgstPaise: { type: Number, default: 0 },
    igstPaise: { type: Number, default: 0 },
    totalTaxPaise: { type: Number, required: true },
    grandTotalPaise: { type: Number, required: true },
    allocations: [{
      batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
      batchNo: { type: String, required: true },
      expiryDate: { type: Date, required: true },
      qty: { type: Number, required: true }
    }]
  }],
  taxableAmountPaise: { type: Number, required: true },
  cgstPaise: { type: Number, default: 0 },
  sgstPaise: { type: Number, default: 0 },
  igstPaise: { type: Number, default: 0 },
  totalTaxPaise: { type: Number, required: true },
  grandTotalPaise: { type: Number, required: true },
  deliveryRoute: { type: String, default: 'Pipariya Town' },
  notes: { type: String }
}, { timestamps: true });

SalesOrderSchema.index({ tenantId: 1, orderNo: 1 }, { unique: true });

// GST Tax Invoice Model
const InvoiceSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  invoiceNo: { type: String, required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder' },
  orderNo: { type: String },
  date: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  customerName: { type: String, required: true },
  customerGSTIN: { type: String },
  customerLicenceNo: { type: String, required: true },
  buyerStateCode: { type: String, default: '23' },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String, required: true },
    hsn: { type: String, default: '3004' },
    schedule: { type: String, default: 'NONE' },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    batchNo: { type: String, required: true },
    expiryDate: { type: Date, required: true },
    qty: { type: Number, required: true },
    bonusQty: { type: Number, default: 0 },
    mrpPaise: { type: Number, required: true },
    ratePaise: { type: Number, required: true },
    discountPercent: { type: Number, default: 0 },
    taxableAmountPaise: { type: Number, required: true },
    gstRate: { type: Number, required: true },
    cgstPaise: { type: Number, default: 0 },
    sgstPaise: { type: Number, default: 0 },
    igstPaise: { type: Number, default: 0 },
    totalTaxPaise: { type: Number, required: true },
    grandTotalPaise: { type: Number, required: true }
  }],
  taxableAmountPaise: { type: Number, required: true },
  cgstPaise: { type: Number, default: 0 },
  sgstPaise: { type: Number, default: 0 },
  igstPaise: { type: Number, default: 0 },
  totalTaxPaise: { type: Number, required: true },
  grandTotalPaise: { type: Number, required: true },
  paidAmountPaise: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'OVERDUE'],
    default: 'ISSUED'
  },
  irn: { type: String }, // E-Invoice 64-char IRN hash
  ewayBillNo: { type: String }, // E-Way Bill Number
  ewayBillValidUntil: { type: Date }
}, { timestamps: true });

InvoiceSchema.index({ tenantId: 1, invoiceNo: 1 }, { unique: true });

// Delivery Challan
const DeliveryChallanSchema = new mongoose.Schema({
  tenantId: { type: String, required: true },
  challanNo: { type: String, required: true },
  invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
  invoiceNo: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  vehicleNo: { type: String },
  transporterName: { type: String, default: 'Xipra Local Delivery Fleet' },
  dispatchedAt: { type: Date, default: Date.now },
  deliveredAt: { type: Date },
  podSignature: { type: String },
  podReceiverName: { type: String }
}, { timestamps: true });

const SalesOrder = mongoose.model('SalesOrder', SalesOrderSchema);
const Invoice = mongoose.model('Invoice', InvoiceSchema);
const DeliveryChallan = mongoose.model('DeliveryChallan', DeliveryChallanSchema);

module.exports = {
  SalesOrder,
  Invoice,
  DeliveryChallan
};
