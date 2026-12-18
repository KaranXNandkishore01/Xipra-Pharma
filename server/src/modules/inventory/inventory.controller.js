const { StockLedger, StockBalance, StockTransfer, CycleCount, ColdChainLog } = require('./inventory.model');
const { Product, Batch } = require('../master/master.model');
const inventoryService = require('./inventory.service');
const { logAudit } = require('../compliance/compliance.service');
const { withTransaction } = require('../../config/db');

// Batch-wise Stock List
const getStockList = async (req, res, next) => {
  try {
    const { productId, search, storageClass } = req.query;
    const query = { tenantId: req.user.tenantId, onHand: { $gt: 0 } };
    if (productId) query.productId = productId;

    const balances = await StockBalance.find(query)
      .populate('productId')
      .populate('batchId')
      .sort({ 'batchId.expiryDate': 1 });

    let filtered = balances.map((b) => {
      const now = new Date();
      const exp = b.batchId?.expiryDate ? new Date(b.batchId.expiryDate) : null;
      const daysToExpiry = exp ? Math.ceil((exp - now) / (1000 * 60 * 60 * 24)) : null;

      let expiryStatus = 'NORMAL';
      if (daysToExpiry !== null) {
        if (daysToExpiry <= 0) expiryStatus = 'EXPIRED';
        else if (daysToExpiry <= 30) expiryStatus = 'CRITICAL_30';
        else if (daysToExpiry <= 60) expiryStatus = 'NEAR_60';
        else if (daysToExpiry <= 90) expiryStatus = 'ALERT_90';
      }

      return {
        _id: b._id,
        productId: b.productId?._id,
        productName: b.productId?.name,
        sku: b.productId?.sku,
        composition: b.productId?.composition,
        manufacturer: b.productId?.manufacturer,
        hsn: b.productId?.hsn,
        gstRate: b.productId?.gstRate,
        schedule: b.productId?.schedule,
        storageClass: b.productId?.storageClass,
        temperatureRange: b.productId?.temperatureRange,
        batchId: b.batchId?._id,
        batchNo: b.batchId?.batchNo,
        mfgDate: b.batchId?.mfgDate,
        expiryDate: b.batchId?.expiryDate,
        mrpPaise: b.batchId?.mrpPaise,
        ptrPaise: b.batchId?.ptrPaise,
        ptsPaise: b.batchId?.ptsPaise,
        warehouseId: b.warehouseId,
        onHand: b.onHand,
        reserved: b.reserved,
        available: Math.max(0, b.onHand - b.reserved),
        daysToExpiry,
        expiryStatus
      };
    });

    if (storageClass) {
      filtered = filtered.filter(item => item.storageClass === storageClass);
    }
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(item =>
        item.productName?.toLowerCase().includes(s) ||
        item.batchNo?.toLowerCase().includes(s) ||
        item.composition?.toLowerCase().includes(s)
      );
    }

    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
};

// Stock Ledger (Audit Trail)
const getStockLedger = async (req, res, next) => {
  try {
    const { productId, batchNo, type, limit = 100 } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (productId) query.productId = productId;
    if (batchNo) query.batchNo = batchNo;
    if (type) query.type = type;

    const entries = await StockLedger.find(query)
      .populate('productId', 'name sku composition')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10));

    res.json({ success: true, data: entries });
  } catch (err) {
    next(err);
  }
};

// Near Expiry Alert Report (90, 60, 30 days)
const getNearExpiryReport = async (req, res, next) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + 90);

    const batches = await Batch.find({
      tenantId: req.user.tenantId,
      expiryDate: { $lte: cutoffDate }
    }).populate('productId');

    const result = [];
    for (const b of batches) {
      const balance = await StockBalance.findOne({
        tenantId: req.user.tenantId,
        batchId: b._id
      });
      const onHand = balance ? balance.onHand : 0;
      if (onHand > 0) {
        const days = Math.ceil((new Date(b.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
        result.push({
          batch: b,
          product: b.productId,
          onHand,
          daysToExpiry: days,
          status: days <= 0 ? 'EXPIRED' : days <= 30 ? 'CRITICAL_30' : days <= 60 ? 'NEAR_60' : 'ALERT_90'
        });
      }
    }

    result.sort((a, b) => a.daysToExpiry - b.daysToExpiry);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

// Reorder Level Alerts
const getReorderAlerts = async (req, res, next) => {
  try {
    const products = await Product.find({ tenantId: req.user.tenantId, active: true });
    const alerts = [];

    for (const p of products) {
      const balances = await StockBalance.find({ tenantId: req.user.tenantId, productId: p._id });
      const totalOnHand = balances.reduce((sum, b) => sum + b.onHand, 0);
      if (totalOnHand <= p.reorderLevel) {
        alerts.push({
          product: p,
          totalOnHand,
          reorderLevel: p.reorderLevel,
          suggestedReorderQty: Math.max(100, p.reorderLevel * 2 - totalOnHand)
        });
      }
    }

    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
};

// Warehouse Stock Transfer
const createTransfer = async (req, res, next) => {
  try {
    const { fromWarehouse, toWarehouse, lines } = req.body;
    const transferNo = `TRF-${Date.now().toString().slice(-6)}`;

    const transfer = await StockTransfer.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      transferNo,
      fromWarehouse,
      toWarehouse,
      lines,
      status: 'IN_TRANSIT'
    });

    res.status(201).json({ success: true, data: transfer });
  } catch (err) {
    next(err);
  }
};

// Cycle Count creation and approval
const createCycleCount = async (req, res, next) => {
  try {
    const { lines } = req.body;
    const countNo = `CC-${Date.now().toString().slice(-6)}`;

    const cycleCount = await CycleCount.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      countNo,
      auditedBy: req.user.name,
      lines,
      status: 'PENDING_APPROVAL'
    });

    res.status(201).json({ success: true, data: cycleCount });
  } catch (err) {
    next(err);
  }
};

const approveCycleCount = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const count = await CycleCount.findById(id);
    if (!count) return res.status(404).json({ success: false, error: 'Cycle count not found' });
    if (count.status === 'APPROVED') return res.status(400).json({ success: false, error: 'Already approved' });

    await withTransaction(async (session) => {
      for (const line of count.lines) {
        if (line.variance !== 0) {
          await inventoryService.recordStockMovement({
            tenantId: count.tenantId,
            branchId: count.branchId,
            productId: line.productId,
            batchId: line.batchId,
            batchNo: line.batchNo,
            qtyChange: line.variance,
            type: 'CYCLE_COUNT_ADJUSTMENT',
            refType: 'CycleCount',
            refId: count._id,
            refDocNo: count.countNo,
            notes: `Physical count adjustment by ${req.user.name}: ${reason || 'Variance reconciliation'}`,
            session
          });
        }
      }

      count.status = 'APPROVED';
      count.approvedBy = req.user.name;
      count.approvalReason = reason;
      await count.save({ session });
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'CYCLE_COUNT_APPROVED',
      entity: 'CycleCount',
      entityId: count._id,
      reason
    });

    res.json({ success: true, data: count });
  } catch (err) {
    next(err);
  }
};

// Cold-chain Monitoring
const getColdChainLogs = async (req, res, next) => {
  try {
    const logs = await ColdChainLog.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
};

const addColdChainLog = async (req, res, next) => {
  try {
    const { temperatureCelsius, humidityPercent, equipmentCode, equipmentName, notes } = req.body;
    let status = 'NORMAL';
    if (temperatureCelsius < 2 || temperatureCelsius > 8) {
      status = 'BREACH';
    } else if (temperatureCelsius <= 2.5 || temperatureCelsius >= 7.5) {
      status = 'WARNING';
    }

    const log = await ColdChainLog.create({
      tenantId: req.user.tenantId,
      equipmentCode: equipmentCode || 'CHILLER-CH-01',
      equipmentName: equipmentName || 'Walk-in Chiller (2-8°C)',
      temperatureCelsius,
      humidityPercent,
      status,
      loggedBy: req.user.name,
      notes
    });

    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStockList,
  getStockLedger,
  getNearExpiryReport,
  getReorderAlerts,
  createTransfer,
  createCycleCount,
  approveCycleCount,
  getColdChainLogs,
  addColdChainLog
};
