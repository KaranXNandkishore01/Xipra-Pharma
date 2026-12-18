const express = require('express');
const router = express.Router();
const complianceController = require('./compliance.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

router.get('/audit-logs', requirePermission(PERMISSIONS.COMPLIANCE_READ), complianceController.getAuditLogs);
router.get('/licences', requirePermission(PERMISSIONS.COMPLIANCE_READ), complianceController.getLicences);
router.get('/licences/alerts', requirePermission(PERMISSIONS.COMPLIANCE_READ), complianceController.getLicenceAlerts);
router.post('/licences', requirePermission(PERMISSIONS.COMPLIANCE_MANAGE), complianceController.createLicence);
router.get('/registers/schedule-h', requirePermission(PERMISSIONS.COMPLIANCE_READ), complianceController.getScheduleHRegister);

module.exports = router;
