const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requireRole } = require('../../common/middleware/rbac.middleware');
const { ROLES } = require('../../common/constants');

router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.get('/users', authMiddleware, requireRole(ROLES.OWNER_ADMIN), authController.listUsers);
router.post('/users', authMiddleware, requireRole(ROLES.OWNER_ADMIN), authController.createUser);

module.exports = router;
