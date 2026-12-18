const { ROLES } = require('../constants');

/**
 * RBAC Permission Middleware
 * Checks if req.user has the specified permission string (e.g. 'sales:create', 'finance:post')
 * OWNER_ADMIN role always passes.
 */
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (req.user.role === ROLES.OWNER_ADMIN) {
      return next();
    }

    const userPermissions = req.user.permissions || [];
    if (!userPermissions.includes(permission) && !userPermissions.includes('*')) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: Missing required permission [${permission}]`
      });
    }

    next();
  };
};

/**
 * Role checking middleware
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (req.user.role === ROLES.OWNER_ADMIN || roles.includes(req.user.role)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: `Forbidden: Action restricted to roles: ${roles.join(', ')}`
    });
  };
};

module.exports = {
  requirePermission,
  requireRole
};
