const express = require('express');
const router = express.Router();
const purchaseController = require('./purchase.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');
const idempotencyMiddleware = require('../../common/middleware/idempotency.middleware');

router.use(authMiddleware);

// Purchase Orders
router.get('/purchase-orders', requirePermission(PERMISSIONS.PURCHASE_READ), purchaseController.getPurchaseOrders);
router.post('/purchase-orders', requirePermission(PERMISSIONS.PURCHASE_CREATE), purchaseController.createPurchaseOrder);

// GRN
router.get('/grns', requirePermission(PERMISSIONS.PURCHASE_READ), purchaseController.getGRNs);
router.post('/grns', requirePermission(PERMISSIONS.PURCHASE_GRN), idempotencyMiddleware, purchaseController.createAndPostGRN);

// Purchase Invoices
router.get('/purchase-invoices', requirePermission(PERMISSIONS.PURCHASE_READ), purchaseController.getPurchaseInvoices);

module.exports = router;
