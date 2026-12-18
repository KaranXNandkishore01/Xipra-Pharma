const { Batch, Product, Customer } = require('../master/master.model');
const { StockBalance } = require('../inventory/inventory.model');
const { DRUG_SCHEDULES } = require('../../common/constants');

/**
 * Validates Drug Licence validity and schedule restrictions
 */
const validateCustomerCompliance = (customer, productLines) => {
  if (!customer.active) {
    throw new Error(`Customer Account Inactive: Cannot process orders for suspended customer.`);
  }

  const hasScheduledDrugs = productLines.some(line =>
    line.schedule && line.schedule !== DRUG_SCHEDULES.NONE
  );

  if (hasScheduledDrugs) {
    if (!customer.drugLicenceNo) {
      throw new Error(`Compliance Block: Customer does not have a registered Drug Licence (20B/21B). Cannot sell Scheduled drugs.`);
    }

    const today = new Date();
    const expiry = new Date(customer.licenceExpiry);
    if (expiry < today) {
      throw new Error(
        `Compliance Block: Customer drug licence [${customer.drugLicenceNo}] expired on ${expiry.toISOString().slice(0, 10)}. Sales of Schedule H/H1/X drugs strictly prohibited under Drugs & Cosmetics Act.`
      );
    }
  }

  return true;
};

/**
 * Checks Credit Limit and Ageing status
 */
const checkCreditCompliance = (customer, orderTotalPaise) => {
  const currentOutstanding = customer.outstandingPaise || 0;
  const creditLimit = customer.creditLimitPaise || 0;
  const projectedOutstanding = currentOutstanding + orderTotalPaise;

  if (projectedOutstanding > creditLimit) {
    const excessRupees = ((projectedOutstanding - creditLimit) / 100).toFixed(2);
    return {
      passed: false,
      requiresApproval: true,
      reason: `Credit Limit Exceeded: Projected outstanding (₹${(projectedOutstanding / 100).toFixed(2)}) exceeds credit limit of ₹${(creditLimit / 100).toFixed(2)} by ₹${excessRupees}.`
    };
  }

  return { passed: true, requiresApproval: false, reason: 'Credit check passed within policy.' };
};

/**
 * FEFO (First Expiry, First Out) Batch Allocation Engine
 * - Picks earliest expiring active batch
 * - Enforces minimum shelf-life threshold
 * - Prevents picking expired or quarantined batches
 */
const allocateBatchesFEFO = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  productId,
  requestedQty,
  minShelfLifeDays = 60,
  session = null
}) => {
  const now = new Date();
  const shelfLifeCutoff = new Date(now.getTime() + minShelfLifeDays * 24 * 60 * 60 * 1000);

  const queryOptions = session ? { session } : {};

  // Fetch batches sorted by earliest expiry
  const batches = await Batch.find({
    tenantId,
    productId,
    isQuarantined: false,
    expiryDate: { $gt: shelfLifeCutoff } // must exceed minimum shelf-life
  }, null, queryOptions).sort({ expiryDate: 1 });

  let qtyRemaining = requestedQty;
  const allocations = [];

  for (const batch of batches) {
    if (qtyRemaining <= 0) break;

    const balance = await StockBalance.findOne({
      tenantId,
      branchId,
      productId,
      batchId: batch._id,
      warehouseId: 'WH-MAIN'
    }, null, queryOptions);

    if (balance) {
      const available = Math.max(0, balance.onHand - balance.reserved);
      if (available > 0) {
        const take = Math.min(available, qtyRemaining);
        allocations.push({
          batchId: batch._id,
          batchNo: batch.batchNo,
          expiryDate: batch.expiryDate,
          mrpPaise: batch.mrpPaise,
          ptrPaise: batch.ptrPaise,
          qty: take
        });
        qtyRemaining -= take;
      }
    }
  }

  const allocatedTotal = allocations.reduce((sum, a) => sum + a.qty, 0);

  return {
    allocations,
    allocatedQty: allocatedTotal,
    shortageQty: qtyRemaining,
    isFullyAllocated: qtyRemaining === 0
  };
};

module.exports = {
  validateCustomerCompliance,
  checkCreditCompliance,
  allocateBatchesFEFO
};
