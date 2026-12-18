const express = require('express');
const router = express.Router();
const reportsController = require('./reports.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

router.get('/dashboard', requirePermission(PERMISSIONS.REPORTS_READ), reportsController.getDashboardSummary);
router.get('/analytics/products', requirePermission(PERMISSIONS.REPORTS_READ), reportsController.getProductSalesAnalytics);
router.get('/analytics/demand-forecast', requirePermission(PERMISSIONS.REPORTS_READ), reportsController.getDemandForecast);

module.exports = router;
