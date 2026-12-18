const express = require('express');
const router = express.Router();
const salesController = require('./sales.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');
const idempotencyMiddleware = require('../../common/middleware/idempotency.middleware');

router.use(authMiddleware);

// Sales Orders
router.get('/orders', requirePermission(PERMISSIONS.SALES_READ), salesController.getOrders);
router.post('/orders', requirePermission(PERMISSIONS.SALES_CREATE), idempotencyMiddleware, salesController.createOrder);
router.post('/orders/:id/approve', requirePermission(PERMISSIONS.SALES_APPROVE), salesController.approveOrder);
router.post('/orders/:id/invoice', requirePermission(PERMISSIONS.SALES_INVOICE), idempotencyMiddleware, salesController.generateInvoice);

// Invoices
router.get('/invoices', requirePermission(PERMISSIONS.SALES_READ), salesController.getInvoices);
router.get('/invoices/:id', requirePermission(PERMISSIONS.SALES_READ), salesController.getInvoiceById);

module.exports = router;
