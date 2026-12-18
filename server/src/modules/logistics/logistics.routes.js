const express = require('express');
const router = express.Router();
const logisticsController = require('./logistics.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Routes
router.get('/routes', requirePermission(PERMISSIONS.LOGISTICS_READ), logisticsController.getRoutes);
router.post('/routes', requirePermission(PERMISSIONS.LOGISTICS_DISPATCH), logisticsController.createRoute);

// Vehicles
router.get('/vehicles', requirePermission(PERMISSIONS.LOGISTICS_READ), logisticsController.getVehicles);
router.post('/vehicles', requirePermission(PERMISSIONS.LOGISTICS_DISPATCH), logisticsController.createVehicle);

// Shipments
router.get('/shipments', requirePermission(PERMISSIONS.LOGISTICS_READ), logisticsController.getShipments);
router.post('/shipments', requirePermission(PERMISSIONS.LOGISTICS_DISPATCH), logisticsController.createShipment);
router.post('/shipments/:id/pod/:stopIndex', requirePermission(PERMISSIONS.LOGISTICS_POD), logisticsController.recordPOD);

module.exports = router;
