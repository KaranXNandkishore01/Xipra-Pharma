const { AuditLog, Licence, ScheduleHRegister } = require('./compliance.model');
const complianceService = require('./compliance.service');

const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, entity, action } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (entity) query.entity = entity;
    if (action) query.action = action;

    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit, 10));

    const total = await AuditLog.countDocuments(query);
    res.json({ success: true, data: logs, total, page: Number(page) });
  } catch (err) {
    next(err);
  }
};

const getLicences = async (req, res, next) => {
  try {
    const licences = await Licence.find({ tenantId: req.user.tenantId }).sort({ validTo: 1 });
    res.json({ success: true, data: licences });
  } catch (err) {
    next(err);
  }
};

const getLicenceAlerts = async (req, res, next) => {
  try {
    const alerts = await complianceService.getLicenceExpiryAlerts(90);
    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
};

const createLicence = async (req, res, next) => {
  try {
    const licence = await Licence.create({
      ...req.body,
      tenantId: req.user.tenantId,
      branchId: req.user.branchId
    });
    res.status(201).json({ success: true, data: licence });
  } catch (err) {
    next(err);
  }
};

const getScheduleHRegister = async (req, res, next) => {
  try {
    const { startDate, endDate, schedule, search } = req.query;
    const query = { tenantId: req.user.tenantId };
    if (schedule) query.drugSchedule = schedule;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { productName: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { batchNo: { $regex: search, $options: 'i' } },
        { invoiceNo: { $regex: search, $options: 'i' } }
      ];
    }

    const records = await ScheduleHRegister.find(query).sort({ date: -1 }).limit(200);
    res.json({ success: true, data: records });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAuditLogs,
  getLicences,
  getLicenceAlerts,
  createLicence,
  getScheduleHRegister
};
