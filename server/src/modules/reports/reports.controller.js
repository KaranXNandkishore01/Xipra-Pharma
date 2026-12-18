const { Invoice } = require('../sales/sales.model');
const { PurchaseInvoice } = require('../purchase/purchase.model');
const { StockBalance } = require('../inventory/inventory.model');
const { Customer, Product, Batch } = require('../master/master.model');
const { SalesOrder } = require('../sales/sales.model');

const getDashboardSummary = async (req, res, next) => {
  try {
    const tenantId = req.user.tenantId;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);

    // Invoices summary
    const todayInvoices = await Invoice.find({ tenantId, createdAt: { $gte: startOfDay } });
    const todaySalesPaise = todayInvoices.reduce((sum, inv) => sum + inv.grandTotalPaise, 0);

    const monthInvoices = await Invoice.find({ tenantId, createdAt: { $gte: startOfMonth } });
    const monthSalesPaise = monthInvoices.reduce((sum, inv) => sum + inv.grandTotalPaise, 0);

    // Purchases summary
    const todayPurchases = await PurchaseInvoice.find({ tenantId, createdAt: { $gte: startOfDay } });
    const todayPurchasesPaise = todayPurchases.reduce((sum, p) => sum + p.grandTotalPaise, 0);

    // Inventory value calculation (onHand * ptrPaise)
    const stockBalances = await StockBalance.find({ tenantId, onHand: { $gt: 0 } }).populate('batchId');
    let inventoryValuePaise = 0;
    stockBalances.forEach((b) => {
      const rate = b.batchId?.ptrPaise || 0;
      inventoryValuePaise += b.onHand * rate;
    });

    // Receivables summary
    const customers = await Customer.find({ tenantId });
    const totalReceivablesPaise = customers.reduce((sum, c) => sum + (c.outstandingPaise || 0), 0);

    // Near expiry batches (< 60 days)
    const cutoff60 = new Date();
    cutoff60.setDate(cutoff60.getDate() + 60);
    const expiringBatchesCount = await Batch.countDocuments({
      tenantId,
      expiryDate: { $lte: cutoff60 }
    });

    // Orders pending credit approval
    const pendingApprovalCount = await SalesOrder.countDocuments({
      tenantId,
      status: 'PENDING_APPROVAL'
    });

    // Confirmed orders ready for dispatch
    const readyForInvoiceCount = await SalesOrder.countDocuments({
      tenantId,
      status: { $in: ['CONFIRMED', 'PICKED'] }
    });

    res.json({
      success: true,
      data: {
        todaySalesPaise,
        monthSalesPaise,
        todayPurchasesPaise,
        inventoryValuePaise,
        totalReceivablesPaise,
        expiringBatchesCount,
        pendingApprovalCount,
        readyForInvoiceCount,
        customerCount: customers.length
      }
    });
  } catch (err) {
    next(err);
  }
};

const getProductSalesAnalytics = async (req, res, next) => {
  try {
    const tenantId = req.user.tenantId;
    const invoices = await Invoice.find({ tenantId });

    const productSalesMap = {};

    invoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        const prodId = l.productId?.toString() || l.productName;
        if (!productSalesMap[prodId]) {
          productSalesMap[prodId] = {
            productId: l.productId,
            productName: l.productName,
            hsn: l.hsn,
            totalQtySold: 0,
            totalRevenuePaise: 0
          };
        }
        productSalesMap[prodId].totalQtySold += l.qty;
        productSalesMap[prodId].totalRevenuePaise += l.taxableAmountPaise;
      });
    });

    const results = Object.values(productSalesMap).sort((a, b) => b.totalRevenuePaise - a.totalRevenuePaise);
    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
};

const getDemandForecast = async (req, res, next) => {
  try {
    const tenantId = req.user.tenantId;
    const products = await Product.find({ tenantId, active: true });
    const forecasts = [];

    for (const p of products) {
      const balances = await StockBalance.find({ tenantId, productId: p._id });
      const totalOnHand = balances.reduce((sum, b) => sum + b.onHand, 0);

      // Simple velocity estimate
      const dailyVelocity = Math.max(2, Math.floor(p.reorderLevel / 15));
      const daysOfCover = dailyVelocity > 0 ? Math.floor(totalOnHand / dailyVelocity) : 99;
      const suggestedPOQty = daysOfCover <= 15 ? Math.max(50, (30 - daysOfCover) * dailyVelocity) : 0;

      forecasts.push({
        productId: p._id,
        productName: p.name,
        sku: p.sku,
        packSize: p.packSize,
        currentOnHand: totalOnHand,
        reorderLevel: p.reorderLevel,
        dailyVelocity,
        daysOfCover,
        suggestedPOQty,
        needsImmediateOrder: daysOfCover <= 7
      });
    }

    forecasts.sort((a, b) => a.daysOfCover - b.daysOfCover);
    res.json({ success: true, data: forecasts });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDashboardSummary,
  getProductSalesAnalytics,
  getDemandForecast
};
