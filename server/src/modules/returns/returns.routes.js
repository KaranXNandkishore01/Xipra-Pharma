const express = require('express');
const router = express.Router();
const returnsController = require('./returns.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Sales Returns
router.get('/sales-returns', requirePermission(PERMISSIONS.RETURNS_READ), returnsController.getSalesReturns);
router.post('/sales-returns', requirePermission(PERMISSIONS.RETURNS_CREATE), returnsController.createSalesReturn);
router.post('/sales-returns/:id/credit-note', requirePermission(PERMISSIONS.RETURNS_APPROVE), returnsController.approveSalesReturnAndIssueCreditNote);

// Purchase Returns
router.get('/purchase-returns', requirePermission(PERMISSIONS.RETURNS_READ), returnsController.getPurchaseReturns);
router.post('/purchase-returns', requirePermission(PERMISSIONS.RETURNS_CREATE), returnsController.createPurchaseReturn);

module.exports = router;
