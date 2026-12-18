const { AuditLog, Licence, ScheduleHRegister } = require('./compliance.model');

const logAudit = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  actorId,
  actorName,
  action,
  entity,
  entityId,
  reason = '',
  before = null,
  after = null,
  ip = ''
}) => {
  try {
    await AuditLog.create({
      tenantId,
      branchId,
      actorId: actorId || 'system',
      actorName: actorName || 'System Process',
      action,
      entity,
      entityId: entityId.toString(),
      reason,
      before,
      after,
      ip
    });
  } catch (err) {
    console.error('[Audit Log Error]: Failed to write audit log:', err.message);
  }
};

const recordScheduleHTransaction = async (entries, session = null) => {
  const options = session ? { session } : {};
  return await ScheduleHRegister.insertMany(entries, options);
};

const getLicenceExpiryAlerts = async (days = 60) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() + days);

  return await Licence.find({
    validTo: { $lte: cutoffDate }
  }).sort({ validTo: 1 });
};

module.exports = {
  logAudit,
  recordScheduleHTransaction,
  getLicenceExpiryAlerts
};
