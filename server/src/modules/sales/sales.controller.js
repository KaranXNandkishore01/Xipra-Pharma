const { SalesOrder, Invoice, DeliveryChallan } = require('./sales.model');
const { Product, Batch, Customer, Scheme } = require('../master/master.model');
const fefoService = require('./fefo.service');
const inventoryService = require('../inventory/inventory.service');
const financeService = require('../finance/finance.service');
const { recordScheduleHTransaction, logAudit } = require('../compliance/compliance.service');
const { getNextSequence } = require('../../common/utils/counter');
const { calculateGST, generateEInvoiceIRN, generateEWayBill } = require('../../common/utils/gst');
const { ACCOUNT_CODES, DRUG_SCHEDULES } = require('../../common/constants');
const { Account } = require('../finance/finance.model');
const { withTransaction } = require('../../config/db');

// List Orders
const getOrders = async (req, res, next) => {
  try {
    const { status, customerId, limit = 50 } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;

    // For chemist portal users, restrict to own customerId
    if (req.user.role === 'CHEMIST_PORTAL' && req.user.customerId) {
      query.customerId = req.user.customerId;
    }

    const orders = await SalesOrder.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
};

// Create Order with FEFO Allocation & Credit Check
const createOrder = async (req, res, next) => {
  try {
    const { customerId, items = [], notes } = req.body;

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    // 1. Fetch products & validate compliance
    const productIds = items.map(i => i.productId);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = {};
    products.forEach(p => { productMap[p._id.toString()] = p; });

    // Validate drug licence validity for scheduled drugs
    fefoService.validateCustomerCompliance(customer, products);

    // 2. Process lines, schemes, and FEFO allocations
    const processedLines = [];
    let orderTaxablePaise = 0;
    let orderCgstPaise = 0;
    let orderSgstPaise = 0;
    let orderIgstPaise = 0;
    let orderTotalTaxPaise = 0;
    let orderGrandTotalPaise = 0;

    for (const item of items) {
      const prod = productMap[item.productId];
      if (!prod) continue;

      // Check applicable scheme
      let bonusQty = 0;
      let schemeDiscount = 0;
      const activeScheme = await Scheme.findOne({
        productId: prod._id,
        active: true,
        validTo: { $gte: new Date() }
      });

      if (activeScheme && activeScheme.buyQty > 0 && item.qty >= activeScheme.buyQty) {
        const factor = Math.floor(item.qty / activeScheme.buyQty);
        bonusQty = factor * (activeScheme.freeQty || 0);
        schemeDiscount = activeScheme.discountPercent || 0;
      }

      // FEFO Batch Allocation (allocate item.qty + bonusQty)
      const totalUnitsToAllocate = item.qty + bonusQty;
      const allocationResult = await fefoService.allocateBatchesFEFO({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        productId: prod._id,
        requestedQty: totalUnitsToAllocate,
        minShelfLifeDays: prod.minShelfLifeDays || 60
      });

      if (allocationResult.allocations.length === 0) {
        throw new Error(`Out of Stock: No unreserved batch available for ${prod.name}`);
      }

      // Financials for this line
      const firstAlloc = allocationResult.allocations[0];
      const ratePaise = item.ratePaise || firstAlloc.ptrPaise || 10000;
      const mrpPaise = firstAlloc.mrpPaise || 12000;
      const discountPercent = item.discountPercent || schemeDiscount || 0;

      const grossPaise = item.qty * ratePaise;
      const discountPaise = Math.round((grossPaise * discountPercent) / 100);
      const lineTaxablePaise = grossPaise - discountPaise;

      const gst = calculateGST({
        taxableAmountPaise: lineTaxablePaise,
        gstRate: prod.gstRate,
        buyerStateCode: customer.stateCode || '23'
      });

      orderTaxablePaise += lineTaxablePaise;
      orderCgstPaise += gst.cgstPaise;
      orderSgstPaise += gst.sgstPaise;
      orderIgstPaise += gst.igstPaise;
      orderTotalTaxPaise += gst.totalTaxPaise;
      orderGrandTotalPaise += gst.grandTotalPaise;

      processedLines.push({
        productId: prod._id,
        productName: prod.name,
        sku: prod.sku,
        composition: prod.composition,
        schedule: prod.schedule,
        storageClass: prod.storageClass,
        qty: item.qty,
        bonusQty,
        ratePaise,
        mrpPaise,
        discountPercent,
        taxableAmountPaise: lineTaxablePaise,
        gstRate: prod.gstRate,
        cgstPaise: gst.cgstPaise,
        sgstPaise: gst.sgstPaise,
        igstPaise: gst.igstPaise,
        totalTaxPaise: gst.totalTaxPaise,
        grandTotalPaise: gst.grandTotalPaise,
        allocations: allocationResult.allocations
      });
    }

    // 3. Credit limit validation
    const creditCheck = fefoService.checkCreditCompliance(customer, orderGrandTotalPaise);
    const initialStatus = creditCheck.requiresApproval ? 'PENDING_APPROVAL' : 'CONFIRMED';

    // 4. Atomic order creation & stock reservation
    const order = await withTransaction(async (session) => {
      const orderNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'SO',
        session
      });

      const so = new SalesOrder({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        orderNo,
        customerId: customer._id,
        customerName: customer.name,
        repId: req.user.userId,
        repName: req.user.name,
        status: initialStatus,
        approvalReason: creditCheck.requiresApproval ? creditCheck.reason : undefined,
        lines: processedLines,
        taxableAmountPaise: orderTaxablePaise,
        cgstPaise: orderCgstPaise,
        sgstPaise: orderSgstPaise,
        igstPaise: orderIgstPaise,
        totalTaxPaise: orderTotalTaxPaise,
        grandTotalPaise: orderGrandTotalPaise,
        deliveryRoute: customer.routeId || 'Pipariya Town',
        notes
      });

      await so.save({ session });

      // Reserve allocated batch units
      for (const line of processedLines) {
        for (const alloc of line.allocations) {
          await inventoryService.reserveStock({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchId: alloc.batchId,
            qty: alloc.qty,
            session
          });
        }
      }

      return so;
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'ORDER_CREATED',
      entity: 'SalesOrder',
      entityId: order._id,
      after: { orderNo: order.orderNo, status: order.status, grandTotalPaise: order.grandTotalPaise }
    });

    res.status(201).json({ success: true, data: order, creditCheck });
  } catch (err) {
    next(err);
  }
};

// Manager Approval for Credit Limit Override
const approveOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await SalesOrder.findById(id);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({ success: false, error: `Order is not in PENDING_APPROVAL status (current: ${order.status})` });
    }

    order.status = 'CONFIRMED';
    order.approvedBy = req.user.name;
    order.approvalReason = reason || 'Manager credit limit override approved';
    await order.save();

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'ORDER_APPROVED_OVERRIDE',
      entity: 'SalesOrder',
      entityId: order._id,
      reason: order.approvalReason
    });

    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// Generate GST Tax Invoice from Order
const generateInvoice = async (req, res, next) => {
  try {
    const { id } = req.params; // orderId

    const order = await SalesOrder.findById(id);
    if (!order) return res.status(404).json({ success: false, error: 'Sales Order not found' });
    if (!['CONFIRMED', 'PICKED'].includes(order.status)) {
      return res.status(400).json({ success: false, error: `Order must be CONFIRMED or PICKED before invoicing (current: ${order.status})` });
    }

    const customer = await Customer.findById(order.customerId);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    const invoiceResult = await withTransaction(async (session) => {
      const invoiceNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'INV',
        session
      });

      // Prepare invoice lines from order lines
      const invoiceLines = [];
      const scheduleHRecords = [];

      for (const line of order.lines) {
        for (const alloc of line.allocations) {
          invoiceLines.push({
            productId: line.productId,
            productName: line.productName,
            hsn: '3004',
            schedule: line.schedule,
            batchId: alloc.batchId,
            batchNo: alloc.batchNo,
            expiryDate: alloc.expiryDate,
            qty: line.qty,
            bonusQty: line.bonusQty,
            mrpPaise: line.mrpPaise,
            ratePaise: line.ratePaise,
            discountPercent: line.discountPercent,
            taxableAmountPaise: line.taxableAmountPaise,
            gstRate: line.gstRate,
            cgstPaise: line.cgstPaise,
            sgstPaise: line.sgstPaise,
            igstPaise: line.igstPaise,
            totalTaxPaise: line.totalTaxPaise,
            grandTotalPaise: line.grandTotalPaise
          });

          // Deduct stock from ledger (append-only) and reduce reservation
          await inventoryService.issueReservedStock({
            tenantId: req.user.tenantId,
            branchId: req.user.branchId,
            productId: line.productId,
            batchId: alloc.batchId,
            batchNo: alloc.batchNo,
            qty: alloc.qty,
            refType: 'Invoice',
            refId: invoiceNo,
            refDocNo: invoiceNo,
            unitCostPaise: line.ratePaise,
            session
          });

          // Schedule H Register Record if applicable
          if ([DRUG_SCHEDULES.SCHEDULE_H, DRUG_SCHEDULES.SCHEDULE_H1, DRUG_SCHEDULES.SCHEDULE_X, DRUG_SCHEDULES.NARCOTICS].includes(line.schedule)) {
            scheduleHRecords.push({
              tenantId: req.user.tenantId,
              branchId: req.user.branchId,
              invoiceId: null, // will update with invoice._id
              invoiceNo,
              customerId: customer._id,
              customerName: customer.name,
              customerLicenceNo: customer.drugLicenceNo,
              productId: line.productId,
              productName: line.productName,
              composition: line.composition,
              drugSchedule: line.schedule,
              batchNo: alloc.batchNo,
              expiryDate: alloc.expiryDate,
              qty: alloc.qty
            });
          }
        }
      }

      // Due date based on customer creditDays
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (customer.creditDays || 21));

      // Generate E-Invoice IRN
      const irn = generateEInvoiceIRN(invoiceNo, customer.gstin || '23AABCX1234D1Z5', new Date().toISOString());

      // Generate E-Way Bill if grand total > 50,000 INR (5,000,000 paise)
      let ewayBillData = null;
      if (order.grandTotalPaise >= 5000000) {
        ewayBillData = generateEWayBill(invoiceNo, 55);
      }

      const invoice = new Invoice({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        invoiceNo,
        orderId: order._id,
        orderNo: order.orderNo,
        dueDate,
        customerId: customer._id,
        customerName: customer.name,
        customerGSTIN: customer.gstin,
        customerLicenceNo: customer.drugLicenceNo,
        buyerStateCode: customer.stateCode || '23',
        lines: invoiceLines,
        taxableAmountPaise: order.taxableAmountPaise,
        cgstPaise: order.cgstPaise,
        sgstPaise: order.sgstPaise,
        igstPaise: order.igstPaise,
        totalTaxPaise: order.totalTaxPaise,
        grandTotalPaise: order.grandTotalPaise,
        status: 'ISSUED',
        irn,
        ewayBillNo: ewayBillData?.ewayBillNo,
        ewayBillValidUntil: ewayBillData?.validUntil
      });

      await invoice.save({ session });

      // Update Order Status
      order.status = 'INVOICED';
      await order.save({ session });

      // Update Customer Running Outstanding
      customer.outstandingPaise = (customer.outstandingPaise || 0) + order.grandTotalPaise;
      await customer.save({ session });

      // Post Balanced Double-Entry Journal
      // Debit: Accounts Receivable (Customer)
      // Credit: Sales Revenue
      // Credit: Output CGST / SGST / IGST
      const arAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE }).session(session);
      const salesAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.SALES_REVENUE }).session(session);
      const cgstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.OUTPUT_CGST }).session(session);
      const sgstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.OUTPUT_SGST }).session(session);
      const igstAccount = await Account.findOne({ tenantId: req.user.tenantId, code: ACCOUNT_CODES.OUTPUT_IGST }).session(session);

      const journalLines = [
        {
          accountId: arAccount._id,
          accountCode: arAccount.code,
          accountName: `${arAccount.name} - ${customer.name}`,
          debitPaise: order.grandTotalPaise,
          creditPaise: 0,
          partyId: customer._id.toString(),
          partyType: 'CUSTOMER'
        },
        {
          accountId: salesAccount._id,
          accountCode: salesAccount.code,
          accountName: salesAccount.name,
          debitPaise: 0,
          creditPaise: order.taxableAmountPaise
        }
      ];

      if (order.cgstPaise > 0 && cgstAccount) {
        journalLines.push({
          accountId: cgstAccount._id,
          accountCode: cgstAccount.code,
          accountName: cgstAccount.name,
          debitPaise: 0,
          creditPaise: order.cgstPaise
        });
      }
      if (order.sgstPaise > 0 && sgstAccount) {
        journalLines.push({
          accountId: sgstAccount._id,
          accountCode: sgstAccount.code,
          accountName: sgstAccount.name,
          debitPaise: 0,
          creditPaise: order.sgstPaise
        });
      }
      if (order.igstPaise > 0 && igstAccount) {
        journalLines.push({
          accountId: igstAccount._id,
          accountCode: igstAccount.code,
          accountName: igstAccount.name,
          debitPaise: 0,
          creditPaise: order.igstPaise
        });
      }

      await financeService.postJournalEntry({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        refType: 'INVOICE',
        refId: invoice._id,
        refDocNo: invoice.invoiceNo,
        narration: `Tax Invoice ${invoice.invoiceNo} issued to ${customer.name}`,
        lines: journalLines,
        session
      });

      // Save Schedule H Register entries
      if (scheduleHRecords.length > 0) {
        scheduleHRecords.forEach(r => { r.invoiceId = invoice._id; });
        await recordScheduleHTransaction(scheduleHRecords, session);
      }

      // Generate Delivery Challan
      const challanNo = await getNextSequence({
        tenantId: req.user.tenantId,
        branchId: req.user.branchId,
        docType: 'DC',
        session
      });

      await DeliveryChallan.create([{
        tenantId: req.user.tenantId,
        challanNo,
        invoiceId: invoice._id,
        invoiceNo: invoice.invoiceNo,
        customerId: customer._id,
        customerName: customer.name,
        vehicleNo: 'MP-05-GA-4890',
        dispatchedAt: new Date()
      }], { session });

      return invoice;
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'INVOICE_GENERATED',
      entity: 'Invoice',
      entityId: invoiceResult._id,
      after: { invoiceNo: invoiceResult.invoiceNo, grandTotalPaise: invoiceResult.grandTotalPaise }
    });

    res.status(201).json({ success: true, data: invoiceResult });
  } catch (err) {
    next(err);
  }
};

// List Invoices
const getInvoices = async (req, res, next) => {
  try {
    const { customerId, status, limit = 50 } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (customerId) query.customerId = customerId;
    if (status) query.status = status;

    if (req.user.role === 'CHEMIST_PORTAL' && req.user.customerId) {
      query.customerId = req.user.customerId;
    }

    const invoices = await Invoice.find(query).sort({ createdAt: -1 }).limit(parseInt(limit, 10));
    res.json({ success: true, data: invoices });
  } catch (err) {
    next(err);
  }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id).populate('customerId');
    if (!invoice) return res.status(404).json({ success: false, error: 'Invoice not found' });
    res.json({ success: true, data: invoice });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOrders,
  createOrder,
  approveOrder,
  generateInvoice,
  getInvoices,
  getInvoiceById
};
