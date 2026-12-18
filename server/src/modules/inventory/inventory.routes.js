const express = require('express');
const router = express.Router();
const inventoryController = require('./inventory.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Stock queries
router.get('/stock', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.getStockList);
router.get('/stock/ledger', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.getStockLedger);
router.get('/stock/near-expiry', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.getNearExpiryReport);
router.get('/stock/reorder-alerts', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.getReorderAlerts);

// Transfers & Audits
router.post('/transfers', requirePermission(PERMISSIONS.INVENTORY_TRANSFER), inventoryController.createTransfer);
router.post('/cycle-counts', requirePermission(PERMISSIONS.INVENTORY_ADJUST), inventoryController.createCycleCount);
router.post('/cycle-counts/:id/approve', requirePermission(PERMISSIONS.INVENTORY_ADJUST), inventoryController.approveCycleCount);

// Cold-chain logs
router.get('/cold-chain', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.getColdChainLogs);
router.post('/cold-chain', requirePermission(PERMISSIONS.INVENTORY_READ), inventoryController.addColdChainLog);

module.exports = router;
