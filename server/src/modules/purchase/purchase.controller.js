const { PurchaseOrder, GRN, PurchaseInvoice } = require('./purchase.model');
const { Batch, Product, Supplier } = require('../master/master.model');
const inventoryService = require('../inventory/inventory.service');
const financeService = require('../finance/finance.service');
const { getNextSequence } = require('../../common/utils/counter');
const { calculateGST } = require('../../common/utils/gst');
const { ACCOUNT_CODES } = require('../../common/constants');
const { Account } = require('../finance/finance.model');
const { withTransaction } = require('../../config/db');
const { logAudit } = require('../compliance/compliance.service');

// Purchase Orders
const getPurchaseOrders = async (req, res, next) => {
  try {
    const { status, supplierId } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (status) query.status = status;
    if (supplierId) query.supplierId = supplierId;

    const pos = await PurchaseOrder.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: pos });
  } catch (err) {
    next(err);
  }
};

const createPurchaseOrder = async (req, res, next) => {
  try {
    const { supplierId, lines = [], notes, expectedDeliveryDate } = req.body;
    const supplier = await Supplier.findById(supplierId);
    if (!supplier) return res.status(404).json({ success: false, error: 'Supplier not found' });

    let orderTaxablePaise = 0;
    let orderTotalTaxPaise = 0;
    let orderGrandTotalPaise = 0;

    const processedLines = lines.map((l) => {
      const taxable = l.orderQty * l.ratePaise;
      const gst = calculateGST({
        taxableAmountPaise: taxable,
        gstRate: l.gstRate || 12,
        buyerStateCode: '23'
      });

      orderTaxablePaise += taxable;
      orderTotalTaxPaise += gst.totalTaxPaise;
      orderGrandTotalPaise += gst.grandTotalPaise;

      return {
        productId: l.productId,
        productName: l.productName,
        sku: l.sku,
        packSize: l.packSize,
        orderQty: l.orderQty,
        ratePaise: l.ratePaise,
        gstRate: l.gstRate || 12,
        taxableAmountPaise: taxable,
        totalTaxPaise: gst.totalTaxPaise,
        grandTotalPaise: gst.grandTotalPaise,
        receivedQty: 0
      };
    });

    const poNo = await getNextSequence({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      docType: 'PO'
    });

    const po = await PurchaseOrder.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      poNo,
      supplierId: supplier._id,
      supplierName: supplier.name,
      supplierGSTIN: supplier.gstin,
      expectedDeliveryDate,
      lines: processedLines,
      taxableAmountPaise: orderTaxablePaise,
      totalTaxPaise: orderTotalTaxPaise,
      grandTotalPaise: orderGrandTotalPaise,
      notes,
      status: 'APPROVED'
    });

    res.status(201).json({ success: true, data: po });
  } catch (err) {
    next(err);
  }
};

// GRN (Goods Receipt Note) with Batch Creation & 3-Way Match
const getGRNs = async (req, res, next) => {
  try {
    const grns = await GRN.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
    res.json({ success: true, data: grns });
  } catch (err) {
    next(err);
  }
};

const createAndPostGRN = async (req, res, next) => {
  try {
    const {
      poId,
      supplierInvoiceNo,
      supplierInvoiceDate,
      lines = [],
      notes,
      coldChainVerified = true
    } = req.body;

    const po = await PurchaseOrder.findById(poId);
    if (!po) return res.status(404).json({ success: false, error: 'Purchase Order not found' });

    const supplier = await Supplier.findById(po.supplierId);

    const grnResult = await withTransaction(async (session) => {
      const grnNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'GRN',
        session
      });

      let threeWayStatus = 'MATCHED';
      let grnTaxablePaise = 0;
      let grnCgstPaise = 0;
      let grnSgstPaise = 0;
      let grnIgstPaise = 0;
      let grnTotalTaxPaise = 0;
      let grnGrandTotalPaise = 0;

      const processedLines = [];

      for (const line of lines) {
        // Compare with PO line for 3-way match
        const poLine = po.lines.find(pl => pl.productId.toString() === line.productId.toString());
        if (poLine) {
          if (Math.abs(poLine.ratePaise - line.ptsPaise) > 100) {
            threeWayStatus = 'PRICE_MISMATCH';
          }
          if (line.receivedQty !== poLine.orderQty) {
            threeWayStatus = 'QTY_MISMATCH';
          }
          poLine.receivedQty += line.acceptedQty;
        }

        // Upsert Batch
        let batch = await Batch.findOne({
          tenantId: req.user.tenantId,
          productId: line.productId,
          batchNo: line.batchNo
        }).session(session);

        if (!batch) {
          batch = new Batch({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchNo: line.batchNo,
            mfgDate: line.mfgDate,
            expiryDate: line.expiryDate,
            mrpPaise: line.mrpPaise,
            ptrPaise: line.ptrPaise,
            ptsPaise: line.ptsPaise,
            supplierId: po.supplierId,
            storageLocation: line.storageLocation || 'Bin-A1'
          });
          await batch.save({ session });
        }

        // Add to append-only stock ledger for accepted units
        if (line.acceptedQty > 0) {
          await inventoryService.recordStockMovement({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchId: batch._id,
            batchNo: batch.batchNo,
            warehouseId: 'WH-MAIN',
            binId: line.storageLocation || 'Bin-A1',
            qtyChange: line.acceptedQty + (line.freeQty || 0),
            type: 'GRN_RECEIPT',
            refType: 'GRN',
            refId: grnNo,
            refDocNo: grnNo,
            unitCostPaise: line.ptsPaise,
            notes: `Receipt against PO ${po.poNo}`,
            session
          });
        }

        // If damage occurred, record into quarantine bin
        if (line.damagedQty > 0) {
          await inventoryService.recordStockMovement({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchId: batch._id,
            batchNo: batch.batchNo,
            warehouseId: 'WH-MAIN',
            binId: 'QUARANTINE-Q1',
            qtyChange: line.damagedQty,
            type: 'BREAKAGE_DUMP',
            refType: 'GRN',
            refId: grnNo,
            refDocNo: grnNo,
            unitCostPaise: line.ptsPaise,
            notes: `Damaged on arrival from supplier`,
            session
          });
        }

        const lineTaxable = line.acceptedQty * line.ptsPaise;
        const gst = calculateGST({
          taxableAmountPaise: lineTaxable,
          gstRate: line.gstRate || 12,
          buyerStateCode: '23'
        });

        grnTaxablePaise += lineTaxable;
        grnCgstPaise += gst.cgstPaise;
        grnSgstPaise += gst.sgstPaise;
        grnIgstPaise += gst.igstPaise;
        grnTotalTaxPaise += gst.totalTaxPaise;
        grnGrandTotalPaise += gst.grandTotalPaise;

        processedLines.push({
          productId: line.productId,
          productName: line.productName,
          batchNo: line.batchNo,
          mfgDate: line.mfgDate,
          expiryDate: line.expiryDate,
          mrpPaise: line.mrpPaise,
          ptrPaise: line.ptrPaise,
          ptsPaise: line.ptsPaise,
          orderedQty: line.orderedQty,
          receivedQty: line.receivedQty,
          freeQty: line.freeQty || 0,
          damagedQty: line.damagedQty || 0,
          acceptedQty: line.acceptedQty,
          storageLocation: line.storageLocation || 'Bin-A1',
          createdBatchId: batch._id
        });
      }

      await po.save({ session });

      const grn = new GRN({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        grnNo,
        poId: po._id,
        poNo: po.poNo,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        supplierInvoiceNo,
        supplierInvoiceDate,
        receivedBy: req.user.name,
        coldChainVerified,
        threeWayMatchStatus: threeWayStatus,
        lines: processedLines,
        notes
      });
      await grn.save({ session });

      // Create Purchase Invoice
      const piNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'PINV',
        session
      });

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (supplier?.paymentTermsDays || 30));

      const purchaseInvoice = new PurchaseInvoice({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        invoiceNo: piNo,
        grnId: grn._id,
        grnNo: grn.grnNo,
        supplierId: po.supplierId,
        supplierName: po.supplierName,
        supplierInvoiceNo,
        dueDate,
        taxableAmountPaise: grnTaxablePaise,
        cgstPaise: grnCgstPaise,
        sgstPaise: grnSgstPaise,
        igstPaise: grnIgstPaise,
        totalTaxPaise: grnTotalTaxPaise,
        grandTotalPaise: grnGrandTotalPaise,
        status: 'UNPAID'
      });
      await purchaseInvoice.save({ session });

      // Post Double Entry Journal:
      // Debit: Purchase Account (Inventory)
      // Debit: Input Tax Credit (Input CGST/SGST/IGST)
      // Credit: Accounts Payable (Supplier)
      const purchaseAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.PURCHASE_ACCOUNT }).session(session);
      const inputCgstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.INPUT_CGST }).session(session);
      const inputSgstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.INPUT_SGST }).session(session);
      const inputIgstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.INPUT_IGST }).session(session);
      const apAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_PAYABLE }).session(session);

      const journalLines = [
        {
          accountId: purchaseAccount._id,
          accountCode: purchaseAccount.code,
          accountName: purchaseAccount.name,
          debitPaise: grnTaxablePaise,
          creditPaise: 0
        }
      ];

      if (grnCgstPaise > 0 && inputCgstAccount) {
        journalLines.push({
          accountId: inputCgstAccount._id,
          accountCode: inputCgstAccount.code,
          accountName: inputCgstAccount.name,
          debitPaise: grnCgstPaise,
          creditPaise: 0
        });
      }
      if (grnSgstPaise > 0 && inputSgstAccount) {
        journalLines.push({
          accountId: inputSgstAccount._id,
          accountCode: inputSgstAccount.code,
          accountName: inputSgstAccount.name,
          debitPaise: grnSgstPaise,
          creditPaise: 0
        });
      }
      if (grnIgstPaise > 0 && inputIgstAccount) {
        journalLines.push({
          accountId: inputIgstAccount._id,
          accountCode: inputIgstAccount.code,
          accountName: inputIgstAccount.name,
          debitPaise: grnIgstPaise,
          creditPaise: 0
        });
      }

      journalLines.push({
        accountId: apAccount._id,
        accountCode: apAccount.code,
        accountName: `${apAccount.name} - ${po.supplierName}`,
        debitPaise: 0,
        creditPaise: grnGrandTotalPaise,
        partyId: po.supplierId.toString(),
        partyType: 'SUPPLIER'
      });

      await financeService.postJournalEntry({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        refType: 'PURCHASE_INVOICE',
        refId: purchaseInvoice._id,
        refDocNo: purchaseInvoice.invoiceNo,
        narration: `Purchase from ${po.supplierName} via GRN ${grn.grnNo} (Inv: ${supplierInvoiceNo})`,
        lines: journalLines,
        session
      });

      return { grn, purchaseInvoice };
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'GRN_POSTED',
      entity: 'GRN',
      entityId: grnResult.grn._id,
      after: { grnNo: grnResult.grn.grnNo, threeWayMatch: grnResult.grn.threeWayMatchStatus }
    });

    res.status(201).json({ success: true, data: grnResult });
  } catch (err) {
    next(err);
  }
};

const getPurchaseInvoices = async (req, res, next) => {
  try {
    const invoices = await PurchaseInvoice.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
    res.json({ success: true, data: invoices });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPurchaseOrders,
  createPurchaseOrder,
  getGRNs,
  createAndPostGRN,
  getPurchaseInvoices
};
