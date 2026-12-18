const { StockLedger, StockBalance } = require('./inventory.model');
const { Batch, Product } = require('../master/master.model');

/**
 * Record stock movement in append-only stock ledger and update materialized stock balance.
 * Enforces ZERO NEGATIVE STOCK strictly.
 */
const recordStockMovement = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  productId,
  batchId,
  batchNo,
  warehouseId = 'WH-MAIN',
  binId = 'Bin-A1',
  qtyChange,
  type,
  refType,
  refId,
  refDocNo,
  unitCostPaise = 0,
  notes = '',
  session = null
}) => {
  const queryOptions = session ? { session } : {};

  // Find or create current balance
  let balance = await StockBalance.findOne(
    { tenantId, branchId, productId, batchId, warehouseId },
    null,
    queryOptions
  );

  if (!balance) {
    balance = new StockBalance({
      tenantId,
      branchId,
      productId,
      batchId,
      warehouseId,
      onHand: 0,
      reserved: 0
    });
  }

  const newOnHand = balance.onHand + qtyChange;
  if (newOnHand < 0) {
    throw new Error(
      `Stock Integrity Error: Negative stock not allowed! Current on-hand: ${balance.onHand}, requested change: ${qtyChange}`
    );
  }

  balance.onHand = newOnHand;
  await balance.save(queryOptions);

  // Write append-only ledger record
  const ledgerEntry = new StockLedger({
    tenantId,
    branchId,
    productId,
    batchId,
    batchNo,
    warehouseId,
    binId,
    qtyChange,
    type,
    refType,
    refId: refId.toString(),
    refDocNo,
    unitCostPaise,
    balanceAfter: newOnHand,
    notes
  });

  await ledgerEntry.save(queryOptions);
  return { balance, ledgerEntry };
};

/**
 * Reserve stock for an order line item
 */
const reserveStock = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  productId,
  batchId,
  warehouseId = 'WH-MAIN',
  qty,
  session = null
}) => {
  const queryOptions = session ? { session } : {};
  const balance = await StockBalance.findOne(
    { tenantId, branchId, productId, batchId, warehouseId },
    null,
    queryOptions
  );

  if (!balance) {
    throw new Error('Stock balance not found for reservation');
  }

  const available = balance.onHand - balance.reserved;
  if (available < qty) {
    throw new Error(`Insufficient unreserved stock to reserve: Available ${available}, requested ${qty}`);
  }

  balance.reserved += qty;
  await balance.save(queryOptions);
  return balance;
};

/**
 * Release reserved stock if order cancelled or backordered
 */
const releaseReservation = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  productId,
  batchId,
  warehouseId = 'WH-MAIN',
  qty,
  session = null
}) => {
  const queryOptions = session ? { session } : {};
  const balance = await StockBalance.findOne(
    { tenantId, branchId, productId, batchId, warehouseId },
    null,
    queryOptions
  );

  if (balance) {
    balance.reserved = Math.max(0, balance.reserved - qty);
    await balance.save(queryOptions);
  }
};

/**
 * Issue reserved stock upon picking/invoice confirmation
 */
const issueReservedStock = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  productId,
  batchId,
  batchNo,
  warehouseId = 'WH-MAIN',
  qty,
  refType,
  refId,
  refDocNo,
  unitCostPaise = 0,
  session = null
}) => {
  const queryOptions = session ? { session } : {};
  const balance = await StockBalance.findOne(
    { tenantId, branchId, productId, batchId, warehouseId },
    null,
    queryOptions
  );

  if (!balance || balance.onHand < qty) {
    throw new Error(`Cannot issue stock: Inadequate on-hand stock.`);
  }

  balance.onHand -= qty;
  balance.reserved = Math.max(0, balance.reserved - qty);
  await balance.save(queryOptions);

  const ledgerEntry = new StockLedger({
    tenantId,
    branchId,
    productId,
    batchId,
    batchNo,
    warehouseId,
    binId: 'Bin-A1',
    qtyChange: -qty,
    type: 'SALES_ISSUE',
    refType,
    refId: refId.toString(),
    refDocNo,
    unitCostPaise,
    balanceAfter: balance.onHand,
    notes: `Issued for invoice ${refDocNo}`
  });

  await ledgerEntry.save(queryOptions);
  return { balance, ledgerEntry };
};

module.exports = {
  recordStockMovement,
  reserveStock,
  releaseReservation,
  issueReservedStock
};
