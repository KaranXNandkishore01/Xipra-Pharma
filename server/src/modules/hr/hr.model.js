const mongoose = require('mongoose');

// Employee Profile
const EmployeeSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  code: { type: String, required: true },
  name: { type: String, required: true },
  designation: { type: String, required: true }, // 'Medical Rep (MR)', 'Warehouse Manager', 'Accountant', 'Delivery Driver'
  department: { type: String, enum: ['SALES', 'WAREHOUSE', 'ACCOUNTS', 'LOGISTICS', 'MANAGEMENT'], default: 'SALES' },
  phone: { type: String, required: true },
  email: { type: String },
  joiningDate: { type: Date, default: Date.now },
  salaryStructure: {
    basicPaise: { type: Number, required: true },
    hraPaise: { type: Number, default: 0 },
    allowancesPaise: { type: Number, default: 0 },
    pfPercent: { type: Number, default: 12 },
    esiPercent: { type: Number, default: 0.75 }
  },
  bankAccount: {
    accountNo: { type: String },
    ifsc: { type: String },
    bankName: { type: String }
  },
  active: { type: Boolean, default: true }
}, { timestamps: true });

EmployeeSchema.index({ tenantId: 1, code: 1 }, { unique: true });

// Daily Attendance with Geo Check-in for Field Reps
const AttendanceSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  employeeName: { type: String, required: true },
  date: { type: Date, required: true, default: Date.now },
  status: { type: String, enum: ['PRESENT', 'ABSENT', 'HALF_DAY', 'ON_DUTY_FIELD', 'LEAVE'], default: 'PRESENT' },
  checkInTime: { type: String },
  checkOutTime: { type: String },
  fieldLocation: {
    latitude: { type: Number },
    longitude: { type: Number },
    address: { type: String }
  },
  chemistVisited: { type: String },
  notes: { type: String }
}, { timestamps: true });

// Monthly Payroll Run & Pay Slips
const PayrollSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  payrollMonth: { type: String, required: true }, // '2026-11'
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  employeeCode: { type: String, required: true },
  employeeName: { type: String, required: true },
  designation: { type: String },
  daysPresent: { type: Number, required: true },
  basicPaise: { type: Number, required: true },
  hraPaise: { type: Number, default: 0 },
  allowancesPaise: { type: Number, default: 0 },
  incentivesPaise: { type: Number, default: 0 },
  grossSalaryPaise: { type: Number, required: true },
  deductions: {
    pfPaise: { type: Number, default: 0 },
    esiPaise: { type: Number, default: 0 },
    tdsPaise: { type: Number, default: 0 }
  },
  totalDeductionsPaise: { type: Number, required: true },
  netSalaryPaise: { type: Number, required: true },
  isPaid: { type: Boolean, default: false },
  journalEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry' }
}, { timestamps: true });

PayrollSchema.index({ tenantId: 1, payrollMonth: 1, employeeId: 1 }, { unique: true });

// Sales Target & Incentive Tracking
const SalesTargetSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  employeeName: { type: String, required: true },
  month: { type: String, required: true }, // '2026-11'
  targetPaise: { type: Number, required: true },
  achievedPaise: { type: Number, default: 0 },
  incentivePercent: { type: Number, default: 2 } // 2% on achieved target
}, { timestamps: true });

const Employee = mongoose.model('Employee', EmployeeSchema);
const Attendance = mongoose.model('Attendance', AttendanceSchema);
const Payroll = mongoose.model('Payroll', PayrollSchema);
const SalesTarget = mongoose.model('SalesTarget', SalesTargetSchema);

module.exports = {
  Employee,
  Attendance,
  Payroll,
  SalesTarget
};
