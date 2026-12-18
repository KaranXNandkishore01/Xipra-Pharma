const { SalesReturn, CreditNote, PurchaseReturn } = require('./returns.model');
const { Customer, Supplier } = require('../master/master.model');
const inventoryService = require('../inventory/inventory.service');
const financeService = require('../finance/finance.service');
const { getNextSequence } = require('../../common/utils/counter');
const { ACCOUNT_CODES } = require('../../common/constants');
const { Account } = require('../finance/finance.model');
const { withTransaction } = require('../../config/db');
const { logAudit } = require('../compliance/compliance.service');

// Sales Returns
const getSalesReturns = async (req, res, next) => {
  try {
    const returns = await SalesReturn.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
    res.json({ success: true, data: returns });
  } catch (err) {
    next(err);
  }
};

const createSalesReturn = async (req, res, next) => {
  try {
    const { customerId, refInvoiceNo, reason, lines = [], notes } = req.body;
    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    const totalAmount = lines.reduce((sum, l) => sum + (l.grandTotalPaise || l.qty * l.ratePaise), 0);
    const returnNo = await getNextSequence({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      docType: 'SRTN'
    });

    const salesReturn = await SalesReturn.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      returnNo,
      refInvoiceNo,
      customerId: customer._id,
      customerName: customer.name,
      reason,
      lines,
      totalAmountPaise: totalAmount,
      notes,
      status: 'RECEIVED_QUARANTINE'
    });

    res.status(201).json({ success: true, data: salesReturn });
  } catch (err) {
    next(err);
  }
};

const approveSalesReturnAndIssueCreditNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    const salesReturn = await SalesReturn.findById(id);
    if (!salesReturn) return res.status(404).json({ success: false, error: 'Return request not found' });

    const customer = await Customer.findById(salesReturn.customerId);

    const result = await withTransaction(async (session) => {
      const creditNoteNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'CN',
        session
      });

      const creditNote = new CreditNote({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        creditNoteNo,
        customerId: customer._id,
        customerName: customer.name,
        salesReturnId: salesReturn._id,
        amountPaise: salesReturn.totalAmountPaise,
        reason: `Sales Return Credit Note for ${salesReturn.returnNo}`
      });
      await creditNote.save({ session });

      salesReturn.status = 'CREDIT_NOTE_ISSUED';
      salesReturn.creditNoteId = creditNote._id;
      salesReturn.creditNoteNo = creditNote.creditNoteNo;
      await salesReturn.save({ session });

      // Stock handling based on line disposition
      for (const line of salesReturn.lines) {
        if (line.disposition === 'RESTOCK') {
          await inventoryService.recordStockMovement({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchId: line.batchId,
            batchNo: line.batchNo,
            qtyChange: line.qty,
            type: 'SALES_RETURN_RESTOCK',
            refType: 'CreditNote',
            refId: creditNote._id,
            refDocNo: creditNote.creditNoteNo,
            notes: 'Restocked from customer return',
            session
          });
        }
      }

      // Reduce Customer Outstanding
      customer.outstandingPaise = Math.max(0, customer.outstandingPaise - salesReturn.totalAmountPaise);
      await customer.save({ session });

      // Post Balanced Double-Entry Journal:
      // Debit: Expiry / Breakage Loss or Sales Discount (5103)
      // Credit: Accounts Receivable (Customer)
      const lossAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.EXPIRY_BREAKAGE_LOSS }).session(session);
      const arAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE }).session(session);

      if (lossAccount && arAccount) {
        await financeService.postJournalEntry({
          tenantId: req.user.tenantId,
          branchId: req.user.branchId,
          refType: 'CREDIT_NOTE',
          refId: creditNote._id,
          refDocNo: creditNote.creditNoteNo,
          narration: `Credit Note ${creditNote.creditNoteNo} issued to ${customer.name}`,
          lines: [
            {
              accountId: lossAccount._id,
              accountCode: lossAccount.code,
              accountName: lossAccount.name,
              debitPaise: salesReturn.totalAmountPaise,
              creditPaise: 0
            },
            {
              accountId: arAccount._id,
              accountCode: arAccount.code,
              accountName: `${arAccount.name} - ${customer.name}`,
              debitPaise: 0,
              creditPaise: salesReturn.totalAmountPaise,
              partyId: customer._id.toString(),
              partyType: 'CUSTOMER'
            }
          ],
          session
        });
      }

      return creditNote;
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// Purchase Returns / Supplier Debit Notes
const getPurchaseReturns = async (req, res, next) => {
  try {
    const returns = await PurchaseReturn.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
    res.json({ success: true, data: returns });
  } catch (err) {
    next(err);
  }
};

const createPurchaseReturn = async (req, res, next) => {
  try {
    const { supplierId, lines = [], notes } = req.body;
    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ success: false, error: 'Supplier not found' });

    const totalAmount = lines.reduce((sum, l) => sum + (l.grandTotalPaise || l.qty * l.ratePaise), 0);

    const result = await withTransaction(async (session) => {
      const debitNoteNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'DN',
        session
      });

      const pr = new PurchaseReturn({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        debitNoteNo,
        supplierId: supplier._id,
        supplierName: supplier.name,
        lines,
        totalAmountPaise: totalAmount,
        notes,
        claimStatus: 'CLAIM_SUBMITTED'
      });
      await pr.save({ session });

      // Deduct stock from warehouse
      for (const line of lines) {
        await inventoryService.recordStockMovement({
          tenantId: req.user.tenantId,
          branchId: req.user.branchId,
          productId: line.productId,
          batchId: line.batchId,
          batchNo: line.batchNo,
          qtyChange: -line.qty,
          type: 'PURCHASE_RETURN',
          refType: 'DebitNote',
          refId: pr._id,
          refDocNo: pr.debitNoteNo,
          notes: 'Returned to manufacturer for credit claim',
          session
        });
      }

      // Post Double Entry Journal:
      // Debit: Accounts Payable (Supplier)
      // Credit: Purchase Account / Cost of Goods Sold
      const apAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_PAYABLE }).session(session);
      const purchaseAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.PURCHASE_ACCOUNT }).session(session);

      if (apAccount && purchaseAccount) {
        await financeService.postJournalEntry({
          tenantId: req.user.tenantId,
          branchId: req.user.branchId,
          refType: 'DEBIT_NOTE',
          refId: pr._id,
          refDocNo: pr.debitNoteNo,
          narration: `Debit Note ${pr.debitNoteNo} to ${supplier.name} for returns`,
          lines: [
            {
              accountId: apAccount._id,
              accountCode: apAccount.code,
              accountName: `${apAccount.name} - ${supplier.name}`,
              debitPaise: totalAmount,
              creditPaise: 0,
              partyId: supplier._id.toString(),
              partyType: 'SUPPLIER'
            },
            {
              accountId: purchaseAccount._id,
              accountCode: purchaseAccount.code,
              accountName: purchaseAccount.name,
              debitPaise: 0,
              creditPaise: totalAmount
            }
          ],
          session
        });
      }

      return pr;
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSalesReturns,
  createSalesReturn,
  approveSalesReturnAndIssueCreditNote,
  getPurchaseReturns,
  createPurchaseReturn
};
