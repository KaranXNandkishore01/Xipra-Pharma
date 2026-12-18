const mongoose = require('mongoose');

// Append-only Stock Ledger (Single Source of Truth)
const StockLedgerSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  batchNo: { type: String, required: true },
  warehouseId: { type: String, default: 'WH-MAIN' },
  binId: { type: String, default: 'Bin-A1' },
  qtyChange: { type: Number, required: true }, // positive for in, negative for out
  type: {
    type: String,
    enum: [
      'GRN_RECEIPT',
      'SALES_ISSUE',
      'SALES_RESERVATION',
      'SALES_RELEASE',
      'SALES_RETURN_RESTOCK',
      'SALES_RETURN_QUARANTINE',
      'PURCHASE_RETURN',
      'TRANSFER_IN',
      'TRANSFER_OUT',
      'CYCLE_COUNT_ADJUSTMENT',
      'BREAKAGE_DUMP',
      'EXPIRY_DUMP'
    ],
    required: true
  },
  refType: { type: String, required: true }, // 'SalesOrder', 'Invoice', 'GRN', 'Return', 'CycleCount'
  refId: { type: String, required: true },
  refDocNo: { type: String },
  unitCostPaise: { type: Number, default: 0 },
  balanceAfter: { type: Number, required: true }, // running onHand balance after this transaction
  notes: { type: String }
}, { timestamps: true });

StockLedgerSchema.index({ productId: 1, batchId: 1, createdAt: 1 });

// Materialised Stock Balances for fast query & FEFO allocation
const StockBalanceSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main', index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true, index: true },
  warehouseId: { type: String, default: 'WH-MAIN' },
  onHand: { type: Number, default: 0, min: 0 }, // physical stock in warehouse
  reserved: { type: Number, default: 0, min: 0 } // reserved for confirmed/picking orders
}, { timestamps: true });

StockBalanceSchema.index({ tenantId: 1, productId: 1, batchId: 1, warehouseId: 1 }, { unique: true });

// Inter-warehouse / Bin Transfers
const StockTransferSchema = new mongoose.Schema({
  tenantId: { type: String, required: true },
  branchId: { type: String, required: true },
  transferNo: { type: String, required: true },
  fromWarehouse: { type: String, required: true },
  toWarehouse: { type: String, required: true },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    batchNo: { type: String },
    qty: { type: Number, required: true }
  }],
  status: { type: String, enum: ['REQUESTED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'], default: 'IN_TRANSIT' },
  dispatchedAt: { type: Date, default: Date.now },
  receivedAt: { type: Date }
}, { timestamps: true });

// Cycle Counts & Physical Audits
const CycleCountSchema = new mongoose.Schema({
  tenantId: { type: String, required: true },
  branchId: { type: String, required: true },
  countNo: { type: String, required: true },
  auditedBy: { type: String, required: true },
  lines: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch' },
    batchNo: { type: String },
    systemQty: { type: Number, required: true },
    physicalQty: { type: Number, required: true },
    variance: { type: Number, required: true }
  }],
  status: { type: String, enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'], default: 'PENDING_APPROVAL' },
  approvedBy: { type: String },
  approvalReason: { type: String }
}, { timestamps: true });

// Cold-chain Temperature Logs
const ColdChainLogSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  equipmentCode: { type: String, default: 'CHILLER-CH-01' },
  equipmentName: { type: String, default: 'Walk-in Chiller (2-8°C)' },
  temperatureCelsius: { type: Number, required: true },
  humidityPercent: { type: Number },
  status: { type: String, enum: ['NORMAL', 'WARNING', 'BREACH'], default: 'NORMAL' },
  loggedBy: { type: String, default: 'IoT Sensor Sensor-01' },
  notes: { type: String }
}, { timestamps: true });

const StockLedger = mongoose.model('StockLedger', StockLedgerSchema);
const StockBalance = mongoose.model('StockBalance', StockBalanceSchema);
const StockTransfer = mongoose.model('StockTransfer', StockTransferSchema);
const CycleCount = mongoose.model('CycleCount', CycleCountSchema);
const ColdChainLog = mongoose.model('ColdChainLog', ColdChainLogSchema);

module.exports = {
  StockLedger,
  StockBalance,
  StockTransfer,
  CycleCount,
  ColdChainLog
};
