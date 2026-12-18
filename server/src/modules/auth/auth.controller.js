const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, Role } = require('./auth.model');
const config = require('../../config/env');
const { PERMISSIONS, ROLES } = require('../../common/constants');
const { logAudit } = require('../compliance/compliance.service');

// Map default permissions for each role if not customized
const ROLE_DEFAULT_PERMISSIONS = {
  [ROLES.OWNER_ADMIN]: Object.values(PERMISSIONS),
  [ROLES.SALES_REP]: [
    PERMISSIONS.SALES_READ,
    PERMISSIONS.SALES_CREATE,
    PERMISSIONS.MASTER_READ,
    PERMISSIONS.REPORTS_READ
  ],
  [ROLES.WAREHOUSE_STAFF]: [
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_ADJUST,
    PERMISSIONS.INVENTORY_TRANSFER,
    PERMISSIONS.PURCHASE_GRN,
    PERMISSIONS.LOGISTICS_READ,
    PERMISSIONS.LOGISTICS_DISPATCH,
    PERMISSIONS.LOGISTICS_POD,
    PERMISSIONS.MASTER_READ
  ],
  [ROLES.ACCOUNTS_FINANCE]: [
    PERMISSIONS.FINANCE_READ,
    PERMISSIONS.FINANCE_POST,
    PERMISSIONS.FINANCE_REPORTS,
    PERMISSIONS.SALES_INVOICE,
    PERMISSIONS.SALES_APPROVE,
    PERMISSIONS.RETURNS_APPROVE,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.MASTER_READ
  ],
  [ROLES.PURCHASE_MANAGER]: [
    PERMISSIONS.PURCHASE_READ,
    PERMISSIONS.PURCHASE_CREATE,
    PERMISSIONS.PURCHASE_APPROVE,
    PERMISSIONS.MASTER_READ,
    PERMISSIONS.MASTER_WRITE,
    PERMISSIONS.INVENTORY_READ
  ],
  [ROLES.HR_MANAGER]: [
    PERMISSIONS.HR_READ,
    PERMISSIONS.HR_ATTENDANCE,
    PERMISSIONS.HR_PAYROLL
  ],
  [ROLES.CHEMIST_PORTAL]: [
    PERMISSIONS.SALES_READ,
    PERMISSIONS.SALES_CREATE,
    PERMISSIONS.MASTER_READ
  ]
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.status !== 'ACTIVE') {
      return res.status(401).json({ success: false, error: 'Invalid credentials or inactive account' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Role permissions fallback
    const effectivePermissions = user.permissions && user.permissions.length > 0
      ? user.permissions
      : (ROLE_DEFAULT_PERMISSIONS[user.role] || []);

    const tokenPayload = {
      userId: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      permissions: effectivePermissions,
      tenantId: user.tenantId,
      branchId: user.branchIds[0] || config.DEFAULT_BRANCH_ID,
      is2FAVerified: !user.twoFactorEnabled
    };

    const accessToken = jwt.sign(tokenPayload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
    const refreshToken = jwt.sign({ userId: user._id.toString() }, config.JWT_REFRESH_SECRET, { expiresIn: config.JWT_REFRESH_EXPIRES_IN });

    user.lastLogin = new Date();
    await user.save();

    res.cookie('accessToken', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          permissions: effectivePermissions,
          branchId: user.branchIds[0] || config.DEFAULT_BRANCH_ID,
          customerId: user.customerId
        },
        accessToken,
        refreshToken
      }
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

const listUsers = async (req, res, next) => {
  try {
    const users = await User.find({ tenantId: req.user.tenantId }).select('-passwordHash');
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, permissions, phone } = req.body;
    const passwordHash = await bcrypt.hash(password || 'Xipra@123', 10);
    const user = await User.create({
      tenantId: req.user.tenantId,
      branchIds: [req.user.branchId],
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || ROLES.SALES_REP,
      permissions: permissions || ROLE_DEFAULT_PERMISSIONS[role] || [],
      phone
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'USER_CREATED',
      entity: 'User',
      entityId: user._id,
      after: { email: user.email, role: user.role }
    });

    res.status(201).json({ success: true, data: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  getMe,
  listUsers,
  createUser,
  ROLE_DEFAULT_PERMISSIONS
};
