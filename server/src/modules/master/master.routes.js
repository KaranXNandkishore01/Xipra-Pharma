const express = require('express');
const router = express.Router();
const masterController = require('./master.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Products
router.get('/products', requirePermission(PERMISSIONS.MASTER_READ), masterController.getProducts);
router.post('/products', requirePermission(PERMISSIONS.MASTER_WRITE), masterController.createProduct);

// Batches
router.get('/batches', requirePermission(PERMISSIONS.MASTER_READ), masterController.getBatches);

// Customers
router.get('/customers', requirePermission(PERMISSIONS.MASTER_READ), masterController.getCustomers);
router.post('/customers', requirePermission(PERMISSIONS.MASTER_WRITE), masterController.createCustomer);

// Suppliers
router.get('/suppliers', requirePermission(PERMISSIONS.MASTER_READ), masterController.getSuppliers);
router.post('/suppliers', requirePermission(PERMISSIONS.MASTER_WRITE), masterController.createSupplier);

// Schemes
router.get('/schemes', requirePermission(PERMISSIONS.MASTER_READ), masterController.getSchemes);
router.post('/schemes', requirePermission(PERMISSIONS.MASTER_WRITE), masterController.createScheme);

// Warehouses
router.get('/warehouses', requirePermission(PERMISSIONS.MASTER_READ), masterController.getWarehouses);

module.exports = router;
