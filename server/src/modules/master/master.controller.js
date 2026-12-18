const { Product, Batch, Customer, Supplier, Scheme, Warehouse } = require('./master.model');
const { logAudit } = require('../compliance/compliance.service');

// Products
const getProducts = async (req, res, next) => {
  try {
    const { search, schedule, storageClass, active } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (active !== undefined) query.active = active === 'true';
    if (schedule) query.schedule = schedule;
    if (storageClass) query.storageClass = storageClass;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { composition: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } }
      ];
    }
    const products = await Product.find(query).sort({ name: 1 });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({
      ...req.body,
      tenantId: req.user.tenantId
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'PRODUCT_CREATED',
      entity: 'Product',
      entityId: product._id,
      after: { name: product.name, sku: product.sku }
    });

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// Batches
const getBatches = async (req, res, next) => {
  try {
    const { productId, nearExpiryDays, search } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (productId) query.productId = productId;
    if (nearExpiryDays) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() + parseInt(nearExpiryDays, 10));
      query.expiryDate = { $lte: cutoff };
    }
    if (search) {
      query.batchNo = { $regex: search, $options: 'i' };
    }

    const batches = await Batch.find(query).populate('productId').sort({ expiryDate: 1 });
    res.json({ success: true, data: batches });
  } catch (err) {
    next(err);
  }
};

// Customers
const getCustomers = async (req, res, next) => {
  try {
    const { search, type, active } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (active !== undefined) query.active = active === 'true';
    if (type) query.type = type;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { drugLicenceNo: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    const customers = await Customer.find(query).sort({ name: 1 });
    res.json({ success: true, data: customers });
  } catch (err) {
    next(err);
  }
};

const createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create({
      ...req.body,
      tenantId: req.user.tenantId,
      branchId: req.user.branchId
    });

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'CUSTOMER_CREATED',
      entity: 'Customer',
      entityId: customer._id,
      after: { name: customer.name, drugLicenceNo: customer.drugLicenceNo }
    });

    res.status(201).json({ success: true, data: customer });
  } catch (err) {
    next(err);
  }
};

// Suppliers
const getSuppliers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { gstin: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }
    const suppliers = await Supplier.find(query).sort({ name: 1 });
    res.json({ success: true, data: suppliers });
  } catch (err) {
    next(err);
  }
};

const createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create({
      ...req.body,
      tenantId: req.user.tenantId
    });
    res.status(201).json({ success: true, data: supplier });
  } catch (err) {
    next(err);
  }
};

// Schemes
const getSchemes = async (req, res, next) => {
  try {
    const schemes = await Scheme.find({
      tenantId: req.user.tenantId,
      active: true,
      validTo: { $gte: new Date() }
    }).populate('productId');
    res.json({ success: true, data: schemes });
  } catch (err) {
    next(err);
  }
};

const createScheme = async (req, res, next) => {
  try {
    const scheme = await Scheme.create({
      ...req.body,
      tenantId: req.user.tenantId
    });
    res.status(201).json({ success: true, data: scheme });
  } catch (err) {
    next(err);
  }
};

// Warehouses
const getWarehouses = async (req, res, next) => {
  try {
    const warehouses = await Warehouse.find({ tenantId: req.user.tenantId });
    res.json({ success: true, data: warehouses });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getProducts,
  createProduct,
  getBatches,
  getCustomers,
  createCustomer,
  getSuppliers,
  createSupplier,
  getSchemes,
  createScheme,
  getWarehouses
};
