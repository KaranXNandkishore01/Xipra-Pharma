const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchIds: [{ type: String, default: 'branch-pipariya-main' }],
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: [
      'OWNER_ADMIN',
      'SALES_REP',
      'WAREHOUSE_STAFF',
      'ACCOUNTS_FINANCE',
      'PURCHASE_MANAGER',
      'HR_MANAGER',
      'CHEMIST_PORTAL'
    ],
    default: 'SALES_REP'
  },
  permissions: [{ type: String }],
  phone: { type: String },
  status: { type: String, enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' }, // For CHEMIST_PORTAL users
  lastLogin: { type: Date }
}, { timestamps: true });

UserSchema.index({ tenantId: 1, email: 1 }, { unique: true });

UserSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const RoleSchema = new mongoose.Schema({
  tenantId: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  permissions: [{ type: String, required: true }]
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
const Role = mongoose.model('Role', RoleSchema);

module.exports = {
  User,
  Role
};
