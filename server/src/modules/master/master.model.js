const mongoose = require('mongoose');

// Product Master
const ProductSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  composition: { type: String, required: true },
  manufacturer: { type: String, required: true },
  hsn: { type: String, required: true, default: '3004' },
  gstRate: { type: Number, required: true, default: 12 }, // 0, 5, 12, 18
  schedule: {
    type: String,
    enum: ['NONE', 'SCHEDULE_H', 'SCHEDULE_H1', 'SCHEDULE_X', 'NARCOTICS'],
    default: 'NONE'
  },
  packSize: { type: String, required: true, default: '10x10 Tablets' },
  storageClass: {
    type: String,
    enum: ['ROOM_TEMPERATURE', 'COLD_CHAIN', 'DEEP_FREEZE'],
    default: 'ROOM_TEMPERATURE'
  },
  temperatureRange: { type: String, default: '15-25°C' },
  minShelfLifeDays: { type: Number, default: 60 }, // Customer minimum shelf life threshold
  reorderLevel: { type: Number, default: 50 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

ProductSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
ProductSchema.index({ name: 'text', composition: 'text' });

// Batch Master
const BatchSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  batchNo: { type: String, required: true },
  mfgDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true, index: true },
  mrpPaise: { type: Number, required: true }, // in paise
  ptrPaise: { type: Number, required: true }, // Price to Retailer
  ptsPaise: { type: Number, required: true }, // Price to Stockist
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  storageLocation: { type: String, default: 'Bin-A1' },
  isQuarantined: { type: Boolean, default: false }
}, { timestamps: true });

BatchSchema.index({ tenantId: 1, productId: 1, batchNo: 1 }, { unique: true });

// Customer Master (Chemists & Hospitals)
const CustomerSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  code: { type: String, required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['CHEMIST', 'HOSPITAL', 'DISPENSARY', 'NURSING_HOME'], default: 'CHEMIST' },
  gstin: { type: String },
  state: { type: String, default: 'Madhya Pradesh' },
  stateCode: { type: String, default: '23' },
  drugLicenceNo: { type: String, required: true }, // 20B/21B
  licenceExpiry: { type: Date, required: true, index: true },
  creditLimitPaise: { type: Number, default: 20000000 }, // e.g. 2 Lakhs INR in paise
  creditDays: { type: Number, default: 21 },
  outstandingPaise: { type: Number, default: 0 }, // Live running outstanding
  routeId: { type: String, default: 'Route-Pipariya-Town' },
  repId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  repName: { type: String },
  phone: { type: String, required: true },
  email: { type: String },
  address: { type: String, required: true },
  pincode: { type: String, default: '461775' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

CustomerSchema.index({ tenantId: 1, code: 1 }, { unique: true });

// Supplier Master (Pharma Manufacturers)
const SupplierSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  code: { type: String, required: true },
  name: { type: String, required: true },
  gstin: { type: String, required: true },
  state: { type: String, default: 'Madhya Pradesh' },
  stateCode: { type: String, default: '23' },
  drugLicenceNo: { type: String },
  paymentTermsDays: { type: Number, default: 30 },
  bankDetails: {
    bankName: { type: String },
    accountNo: { type: String },
    ifsc: { type: String }
  },
  contactPerson: { type: String },
  phone: { type: String },
  email: { type: String },
  address: { type: String }
}, { timestamps: true });

SupplierSchema.index({ tenantId: 1, code: 1 }, { unique: true });

// Trade Scheme Engine Master
const SchemeSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  name: { type: String, required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  buyQty: { type: Number, required: true }, // e.g. 10
  freeQty: { type: Number, default: 0 },    // e.g. 1 (Bonus unit 10+1)
  discountPercent: { type: Number, default: 0 }, // e.g. 5%
  validFrom: { type: Date, default: Date.now },
  validTo: { type: Date, required: true },
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Warehouse Master
const WarehouseSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  code: { type: String, required: true },
  name: { type: String, required: true },
  location: { type: String, default: 'Main Distribution Center, Station Road, Pipariya' },
  bins: [{
    code: { type: String, required: true },
    type: { type: String, enum: ['REGULAR', 'COLD_STORAGE', 'QUARANTINE', 'EXPIRED_DUMP'], default: 'REGULAR' },
    temperatureClass: { type: String, default: 'ROOM_TEMPERATURE' }
  }]
}, { timestamps: true });

const Product = mongoose.model('Product', ProductSchema);
const Batch = mongoose.model('Batch', BatchSchema);
const Customer = mongoose.model('Customer', CustomerSchema);
const Supplier = mongoose.model('Supplier', SupplierSchema);
const Scheme = mongoose.model('Scheme', SchemeSchema);
const Warehouse = mongoose.model('Warehouse', WarehouseSchema);

module.exports = {
  Product,
  Batch,
  Customer,
  Supplier,
  Scheme,
  Warehouse
};
