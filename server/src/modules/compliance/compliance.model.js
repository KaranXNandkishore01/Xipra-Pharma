const mongoose = require('mongoose');

// Audit Log Model - Append-only
const AuditLogSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  branchId: { type: String, required: true, index: true },
  actorId: { type: String, required: true },
  actorName: { type: String, required: true },
  action: { type: String, required: true }, // e.g. 'ORDER_CONFIRMED', 'CREDIT_LIMIT_OVERRIDE', 'STOCK_ADJUSTMENT'
  entity: { type: String, required: true }, // e.g. 'SalesOrder', 'Customer', 'Batch'
  entityId: { type: String, required: true },
  reason: { type: String },
  before: { type: mongoose.Schema.Types.Mixed },
  after: { type: mongoose.Schema.Types.Mixed },
  ip: { type: String }
}, { timestamps: true });

// Drug Licences Model (Agencies, Customers, Suppliers)
const LicenceSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  branchId: { type: String, required: true },
  ownerType: { type: String, enum: ['AGENCY', 'CUSTOMER', 'SUPPLIER'], required: true },
  ownerId: { type: String, required: true, index: true },
  ownerName: { type: String, required: true },
  licenceType: { type: String, enum: ['20B', '21B', '20F', 'FSSAI', 'NARCOTICS'], required: true },
  licenceNo: { type: String, required: true },
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true, index: true },
  status: { type: String, enum: ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'], default: 'ACTIVE' },
  documentUrl: { type: String },
  notes: { type: String }
}, { timestamps: true });

// Schedule H / H1 / Narcotics Register Model
const ScheduleHRegisterSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, index: true },
  branchId: { type: String, required: true, index: true },
  date: { type: Date, required: true, default: Date.now },
  invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
  invoiceNo: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  customerLicenceNo: { type: String, required: true },
  doctorName: { type: String, default: 'Registered Medical Practitioner (RMP)' },
  patientName: { type: String, default: 'As per Prescription Slip' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  composition: { type: String },
  drugSchedule: { type: String, enum: ['SCHEDULE_H', 'SCHEDULE_H1', 'SCHEDULE_X', 'NARCOTICS'], required: true },
  batchNo: { type: String, required: true },
  expiryDate: { type: Date, required: true },
  qty: { type: Number, required: true }
}, { timestamps: true });

ScheduleHRegisterSchema.index({ date: -1, drugSchedule: 1 });

const AuditLog = mongoose.model('AuditLog', AuditLogSchema);
const Licence = mongoose.model('Licence', LicenceSchema);
const ScheduleHRegister = mongoose.model('ScheduleHRegister', ScheduleHRegisterSchema);

module.exports = {
  AuditLog,
  Licence,
  ScheduleHRegister
};
