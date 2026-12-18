const express = require('express');
const router = express.Router();
const financeController = require('./finance.controller');
const authMiddleware = require('../../common/middleware/auth.middleware');
const { requirePermission } = require('../../common/middleware/rbac.middleware');
const { PERMISSIONS } = require('../../common/constants');

router.use(authMiddleware);

// Chart of accounts
router.get('/accounts', requirePermission(PERMISSIONS.FINANCE_READ), financeController.getAccounts);
router.post('/accounts', requirePermission(PERMISSIONS.FINANCE_POST), financeController.createAccount);

// Journal entries
router.get('/journals', requirePermission(PERMISSIONS.FINANCE_READ), financeController.getJournalEntries);
router.post('/journals', requirePermission(PERMISSIONS.FINANCE_POST), financeController.createManualJournal);

// Receipts
router.get('/receipts', requirePermission(PERMISSIONS.FINANCE_READ), financeController.getReceipts);
router.post('/receipts', requirePermission(PERMISSIONS.FINANCE_POST), financeController.createReceipt);

// Payments
router.get('/payments', requirePermission(PERMISSIONS.FINANCE_READ), financeController.getPayments);
router.post('/payments', requirePermission(PERMISSIONS.FINANCE_POST), financeController.createPayment);

// Reports
router.get('/reports/trial-balance', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.getTrialBalance);
router.get('/reports/pnl', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.getProfitAndLoss);
router.get('/reports/balance-sheet', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.getBalanceSheet);
router.get('/reports/ageing', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.getAgeingReport);
router.get('/reports/gstr1', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.getGSTR1);
router.get('/tally-export', requirePermission(PERMISSIONS.FINANCE_REPORTS), financeController.exportTally);

module.exports = router;
