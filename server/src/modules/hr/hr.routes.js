const express = require('express');
const router = express.Router();
const hrController = require('./hr.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Employees
router.get('/employees', requirePermission(PERMISSIONS.HR_READ), hrController.getEmployees);
router.post('/employees', requirePermission(PERMISSIONS.HR_READ), hrController.createEmployee);

// Attendance
router.get('/attendance', requirePermission(PERMISSIONS.HR_ATTENDANCE), hrController.getAttendance);
router.post('/attendance', requirePermission(PERMISSIONS.HR_ATTENDANCE), hrController.markAttendance);

// Payroll
router.post('/payroll/run', requirePermission(PERMISSIONS.HR_PAYROLL), hrController.runMonthlyPayroll);
router.get('/payroll', requirePermission(PERMISSIONS.HR_PAYROLL), hrController.getPayrolls);

// Sales targets
router.get('/targets', requirePermission(PERMISSIONS.HR_READ), hrController.getSalesTargets);

module.exports = router;
