const jwt = require('jsonwebtoken');
const config = require('../../config/env');

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      return res.status(401).json({ success: false, error: 'Authentication token required' });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    req.user = {
      userId: decoded.userId,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role,
      permissions: decoded.permissions || [],
      tenantId: decoded.tenantId || config.DEFAULT_TENANT_ID,
      branchId: decoded.branchId || config.DEFAULT_BRANCH_ID,
      is2FAVerified: decoded.is2FAVerified || false
    };

    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid or expired authentication token' });
  }
};

module.exports = authMiddleware;
