const { Account, JournalEntry, Receipt, Payment } = require('./finance.model');
const { Customer, Supplier } = require('../master/master.model');
const { getNextSequence } = require('../../common/utils/counter');
const { ACCOUNT_CODES } = require('../../common/constants');

/**
 * Post a balanced journal entry with debit === credit validation
 */
const postJournalEntry = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  date = new Date(),
  refType,
  refId,
  refDocNo,
  narration,
  lines,
  session = null
}) => {
  const queryOptions = session ? { session } : {};

  // Calculate totals
  const totalDebitPaise = lines.reduce((sum, l) => sum + (l.debitPaise || 0), 0);
  const totalCreditPaise = lines.reduce((sum, l) => sum + (l.creditPaise || 0), 0);

  // Accounting Invariant: Debits MUST equal credits
  if (Math.abs(totalDebitPaise - totalCreditPaise) > 1) { // 1 paise tolerance for rounding
    throw new Error(
      `Accounting Invariant Violation: Debits (₹${totalDebitPaise / 100}) must equal Credits (₹${totalCreditPaise / 100})`
    );
  }

  const entryNo = await getNextSequence({
    tenantId,
    branchId,
    docType: 'JV',
    session
  });

  const journalEntry = new JournalEntry({
    tenantId,
    branchId,
    entryNo,
    date,
    refType,
    refId: refId?.toString(),
    refDocNo,
    narration,
    lines,
    totalDebitPaise,
    totalCreditPaise
  });

  await journalEntry.save(queryOptions);
  return journalEntry;
};

/**
 * Generate Customer Ageing Report (0-30, 31-60, 61-90, 90+ days)
 */
const getReceivablesAgeing = async (tenantId) => {
  const Invoice = require('mongoose').model('Invoice');
  const now = new Date();

  // Find all unpaid or partially paid invoices
  const unpaidInvoices = await Invoice.find({
    tenantId,
    status: { $in: ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'] }
  }).populate('customerId');

  const customerMap = {};

  unpaidInvoices.forEach((inv) => {
    const custId = inv.customerId?._id?.toString() || 'unknown';
    const custName = inv.customerId?.name || 'Unknown Chemist';
    const creditLimit = inv.customerId?.creditLimitPaise || 0;
    const creditDays = inv.customerId?.creditDays || 21;

    if (!customerMap[custId]) {
      customerMap[custId] = {
        customerId: custId,
        customerName: custName,
        drugLicenceNo: inv.customerId?.drugLicenceNo || '',
        creditLimitPaise: creditLimit,
        creditDays,
        totalOutstandingPaise: 0,
        bucket_0_30: 0,
        bucket_31_60: 0,
        bucket_61_90: 0,
        bucket_90_plus: 0,
        invoices: []
      };
    }

    const unpaidAmount = inv.grandTotalPaise - (inv.paidAmountPaise || 0);
    const invoiceDate = new Date(inv.date || inv.createdAt);
    const ageDays = Math.max(0, Math.floor((now - invoiceDate) / (1000 * 60 * 60 * 24)));

    customerMap[custId].totalOutstandingPaise += unpaidAmount;

    if (ageDays <= 30) {
      customerMap[custId].bucket_0_30 += unpaidAmount;
    } else if (ageDays <= 60) {
      customerMap[custId].bucket_31_60 += unpaidAmount;
    } else if (ageDays <= 90) {
      customerMap[custId].bucket_61_90 += unpaidAmount;
    } else {
      customerMap[custId].bucket_90_plus += unpaidAmount;
    }

    customerMap[custId].invoices.push({
      invoiceId: inv._id,
      invoiceNo: inv.invoiceNo,
      date: inv.date,
      dueDate: inv.dueDate,
      grandTotalPaise: inv.grandTotalPaise,
      unpaidPaise: unpaidAmount,
      ageDays
    });
  });

  return Object.values(customerMap).sort((a, b) => b.totalOutstandingPaise - a.totalOutstandingPaise);
};

/**
 * Generate Trial Balance from Double-Entry Journal Lines
 */
const getTrialBalance = async (tenantId) => {
  const accounts = await Account.find({ tenantId }).sort({ code: 1 });
  const entries = await JournalEntry.find({ tenantId });

  const accountBalances = {};
  accounts.forEach((acc) => {
    accountBalances[acc.code] = {
      accountId: acc._id,
      code: acc.code,
      name: acc.name,
      type: acc.type,
      totalDebitPaise: 0,
      totalCreditPaise: 0,
      netDebitPaise: 0,
      netCreditPaise: 0
    };
  });

  entries.forEach((je) => {
    je.lines.forEach((l) => {
      if (accountBalances[l.accountCode]) {
        accountBalances[l.accountCode].totalDebitPaise += l.debitPaise || 0;
        accountBalances[l.accountCode].totalCreditPaise += l.creditPaise || 0;
      }
    });
  });

  let grandDebit = 0;
  let grandCredit = 0;

  const rows = Object.values(accountBalances).map((acc) => {
    const net = acc.totalDebitPaise - acc.totalCreditPaise;
    if (net >= 0) {
      acc.netDebitPaise = net;
      acc.netCreditPaise = 0;
      grandDebit += net;
    } else {
      acc.netDebitPaise = 0;
      acc.netCreditPaise = Math.abs(net);
      grandCredit += Math.abs(net);
    }
    return acc;
  });

  return {
    rows,
    grandTotalDebitPaise: grandDebit,
    grandTotalCreditPaise: grandCredit,
    isBalanced: grandDebit === grandCredit
  };
};

/**
 * Generate Profit & Loss Statement (Income vs Expenses)
 */
const getProfitAndLoss = async (tenantId) => {
  const tb = await getTrialBalance(tenantId);
  const incomeAccounts = tb.rows.filter(r => r.type === 'INCOME');
  const expenseAccounts = tb.rows.filter(r => r.type === 'EXPENSE');

  const totalIncomePaise = incomeAccounts.reduce((sum, r) => sum + (r.netCreditPaise - r.netDebitPaise), 0);
  const totalExpensePaise = expenseAccounts.reduce((sum, r) => sum + (r.netDebitPaise - r.netCreditPaise), 0);
  const netProfitPaise = totalIncomePaise - totalExpensePaise;

  return {
    incomeAccounts,
    totalIncomePaise,
    expenseAccounts,
    totalExpensePaise,
    netProfitPaise
  };
};

/**
 * Generate Balance Sheet (Assets vs Liabilities & Equity)
 */
const getBalanceSheet = async (tenantId) => {
  const tb = await getTrialBalance(tenantId);
  const pnl = await getProfitAndLoss(tenantId);

  const assetAccounts = tb.rows.filter(r => r.type === 'ASSET');
  const liabilityAccounts = tb.rows.filter(r => r.type === 'LIABILITY');
  const equityAccounts = tb.rows.filter(r => r.type === 'EQUITY');

  const totalAssetsPaise = assetAccounts.reduce((sum, r) => sum + (r.netDebitPaise - r.netCreditPaise), 0);
  const totalLiabilitiesPaise = liabilityAccounts.reduce((sum, r) => sum + (r.netCreditPaise - r.netDebitPaise), 0);
  const totalEquityPaise = equityAccounts.reduce((sum, r) => sum + (r.netCreditPaise - r.netDebitPaise), 0) + pnl.netProfitPaise;

  return {
    assetAccounts,
    totalAssetsPaise,
    liabilityAccounts,
    totalLiabilitiesPaise,
    equityAccounts,
    totalEquityPaise,
    netProfitAddedPaise: pnl.netProfitPaise,
    isBalanced: Math.abs(totalAssetsPaise - (totalLiabilitiesPaise + totalEquityPaise)) <= 100
  };
};

module.exports = {
  postJournalEntry,
  getReceivablesAgeing,
  getTrialBalance,
  getProfitAndLoss,
  getBalanceSheet
};
