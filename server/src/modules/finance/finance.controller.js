const { Account, JournalEntry, Receipt, Payment } = require('./finance.model');
const { Customer, Supplier } = require('../master/master.model');
const financeService = require('./finance.service');
const { getNextSequence } = require('../../common/utils/counter');
const { ACCOUNT_CODES } = require('../../common/constants');
const { exportVouchersToTallyXML } = require('../../common/utils/tally');
const { withTransaction } = require('../../config/db');
const { logAudit } = require('../compliance/compliance.service');

// Accounts Master
const getAccounts = async (req, res, next) => {
  try {
    const accounts = await Account.find({ tenantId: req.user.tenantId }).sort({ code: 1 });
    res.json({ success: true, data: accounts });
  } catch (err) {
    next(err);
  }
};

const createAccount = async (req, res, next) => {
  try {
    const account = await Account.create({
      ...req.body,
      tenantId: req.user.tenantId
    });
    res.status(201).json({ success: true, data: account });
  } catch (err) {
    next(err);
  }
};

// Journal Entries
const getJournalEntries = async (req, res, next) => {
  try {
    const { refType, limit = 50 } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (refType) query.refType = refType;

    const entries = await JournalEntry.find(query)
      .sort({ date: -1, createdAt: -1 })
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: entries });
  } catch (err) {
    next(err);
  }
};

const createManualJournal = async (req, res, next) => {
  try {
    const { narration, lines } = req.body;
    const journal = await financeService.postJournalEntry({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      refType: 'MANUAL',
      refDocNo: 'MANUAL-JV',
      narration,
      lines
    });

    res.status(201).json({ success: true, data: journal });
  } catch (err) {
    next(err);
  }
};

// Receipts (Customer Payments)
const getReceipts = async (req, res, next) => {
  try {
    const { customerId } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (customerId) query.customerId = customerId;

    const receipts = await Receipt.find(query).sort({ date: -1 });
    res.json({ success: true, data: receipts });
  } catch (err) {
    next(err);
  }
};

const createReceipt = async (req, res, next) => {
  try {
    const {
      customerId,
      mode,
      amountPaise,
      chequeNo,
      chequeDate,
      upiRef,
      allocations = [],
      notes
    } = req.body;

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    const Invoice = require('mongoose').model('Invoice');

    const result = await withTransaction(async (session) => {
      const receiptNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'REC',
        session
      });

      // Update allocated invoices
      let allocatedTotal = 0;
      for (const alloc of allocations) {
        allocatedTotal += alloc.amountPaise;
        const inv = await Invoice.findById(alloc.invoiceId).session(session);
        if (inv) {
          inv.paidAmountPaise = (inv.paidAmountPaise || 0) + alloc.amountPaise;
          if (inv.paidAmountPaise >= inv.grandTotalPaise) {
            inv.status = 'PAID';
          } else {
            inv.status = 'PARTIALLY_PAID';
          }
          await inv.save({ session });
        }
      }

      // Update customer outstanding
      customer.outstandingPaise = Math.max(0, customer.outstandingPaise - amountPaise);
      await customer.save({ session });

      const receipt = new Receipt({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        receiptNo,
        customerId: customer._id,
        customerName: customer.name,
        collectedBy: req.user.name,
        mode,
        chequeNo,
        chequeDate,
        upiRef,
        amountPaise,
        unallocatedPaise: Math.max(0, amountPaise - allocatedTotal),
        allocations,
        notes
      });
      await receipt.save({ session });

      // Find Accounts for double entry
      const bankOrCashCode = mode === 'CASH' ? ACCOUNT_CODES.CASH : ACCOUNT_CODES.BANK_HDFC;
      const bankAccount = await Account.findOne({ tenantId: req.user.tenantId, code: bankOrCashCode }).session(session);
      const arAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE }).session(session);

      if (bankAccount && arAccount) {
        await financeService.postJournalEntry({
          tenantId: req.user.tenantId,
          branchId: req.user.branchId,
          refType: 'RECEIPT',
          refId: receipt._id,
          refDocNo: receipt.receiptNo,
          narration: `Payment received from ${customer.name} via ${mode} (${receipt.receiptNo})`,
          lines: [
            {
              accountId: bankAccount._id,
              accountCode: bankAccount.code,
              accountName: bankAccount.name,
              debitPaise: amountPaise,
              creditPaise: 0
            },
            {
              accountId: arAccount._id,
              accountCode: arAccount.code,
              accountName: `${arAccount.name} - ${customer.name}`,
              debitPaise: 0,
              creditPaise: amountPaise,
              partyId: customer._id.toString(),
              partyType: 'CUSTOMER'
            }
          ],
          session
        });
      }

      return receipt;
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'RECEIPT_POSTED',
      entity: 'Receipt',
      entityId: result._id,
      after: { receiptNo: result.receiptNo, amountPaise: result.amountPaise, customerName: customer.name }
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// Payments (Supplier Payments)
const getPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ tenantId: req.user.tenantId }).sort({ date: -1 });
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
};

const createPayment = async (req, res, next) => {
  try {
    const { supplierId, mode, amountPaise, refNo, notes } = req.body;
    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ success: false, error: 'Supplier not found' });

    const paymentNo = await getNextSequence({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      docType: 'PAY'
    });

    const payment = await Payment.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      paymentNo,
      supplierId: supplier._id,
      supplierName: supplier.name,
      mode,
      refNo,
      amountPaise,
      notes
    });

    // Journal Entry: Debit Accounts Payable, Credit Bank
    const bankAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.BANK_HDFC });
    const apAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_PAYABLE });

    if (bankAccount && apAccount) {
      await financeService.postJournalEntry({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        refType: 'PAYMENT',
        refId: payment._id,
        refDocNo: payment.paymentNo,
        narration: `Payment to supplier ${supplier.name} via ${mode} (${payment.paymentNo})`,
        lines: [
          {
            accountId: apAccount._id,
            accountCode: apAccount.code,
            accountName: `${apAccount.name} - ${supplier.name}`,
            debitPaise: amountPaise,
            creditPaise: 0,
            partyId: supplier._id.toString(),
            partyType: 'SUPPLIER'
          },
          {
            accountId: bankAccount._id,
            accountCode: bankAccount.code,
            accountName: bankAccount.name,
            debitPaise: 0,
            creditPaise: amountPaise
          }
        ]
      });
    }

    res.status(201).json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
};

// Financial Reports
const getTrialBalance = async (req, res, next) => {
  try {
    const report = await financeService.getTrialBalance(req.user.tenantId);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

const getProfitAndLoss = async (req, res, next) => {
  try {
    const report = await financeService.getProfitAndLoss(req.user.tenantId);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

const getBalanceSheet = async (req, res, next) => {
  try {
    const report = await financeService.getBalanceSheet(req.user.tenantId);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

const getAgeingReport = async (req, res, next) => {
  try {
    const report = await financeService.getReceivablesAgeing(req.user.tenantId);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
};

// GSTR-1 & GSTR-3B Tax Summary
const getGSTR1 = async (req, res, next) => {
  try {
    const Invoice = require('mongoose').model('Invoice');
    const invoices = await Invoice.find({ tenantId: req.user.tenantId }).populate('customerId');

    let totalB2BInvoices = 0;
    let totalTaxablePaise = 0;
    let totalCGSTPaise = 0;
    let totalSGSTPaise = 0;
    let totalIGSTPaise = 0;
    let totalGrandPaise = 0;

    const b2bList = invoices.map((inv) => {
      totalB2BInvoices++;
      totalTaxablePaise += inv.taxableAmountPaise;
      totalCGSTPaise += inv.cgstPaise;
      totalSGSTPaise += inv.sgstPaise;
      totalIGSTPaise += inv.igstPaise;
      totalGrandPaise += inv.grandTotalPaise;

      return {
        invoiceNo: inv.invoiceNo,
        date: inv.date,
        customerName: inv.customerName,
        customerGSTIN: inv.customerId?.gstin || 'URP',
        placeOfSupply: inv.buyerStateCode || '23-Madhya Pradesh',
        taxableAmountPaise: inv.taxableAmountPaise,
        cgstPaise: inv.cgstPaise,
        sgstPaise: inv.sgstPaise,
        igstPaise: inv.igstPaise,
        grandTotalPaise: inv.grandTotalPaise,
        irn: inv.irn
      };
    });

    res.json({
      success: true,
      data: {
        totalB2BInvoices,
        totalTaxablePaise,
        totalCGSTPaise,
        totalSGSTPaise,
        totalIGSTPaise,
        totalGrandPaise,
        invoices: b2bList
      }
    });
  } catch (err) {
    next(err);
  }
};

// Tally XML Export
const exportTally = async (req, res, next) => {
  try {
    const Invoice = require('mongoose').model('Invoice');
    const invoices = await Invoice.find({ tenantId: req.user.tenantId });
    const xml = exportVouchersToTallyXML(invoices, 'Sales');

    res.setHeader('Content-Type', 'text/xml');
    res.setHeader('Content-Disposition', 'attachment; filename="XIPRA_Sales_Vouchers_Tally.xml"');
    res.send(xml);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAccounts,
  createAccount,
  getJournalEntries,
  createManualJournal,
  getReceipts,
  createReceipt,
  getPayments,
  createPayment,
  getTrialBalance,
  getProfitAndLoss,
  getBalanceSheet,
  getAgeingReport,
  getGSTR1,
  exportTally
};
