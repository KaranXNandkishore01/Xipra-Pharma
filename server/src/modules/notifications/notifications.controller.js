const { NotificationLog } = require('./notifications.model');

const getNotificationLogs = async (req, res, next) => {
  try {
    const logs = await NotificationLog.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
};

const sendManualNotification = async (req, res, next) => {
  try {
    const { channel, recipient, templateName, message, refDocNo } = req.body;
    const log = await NotificationLog.create({
      tenantId: req.user.tenantId,
      channel: channel || 'WHATSAPP',
      recipient,
      templateName: templateName || 'MANUAL_ALERT',
      message,
      refDocNo,
      status: 'DELIVERED'
    });
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotificationLogs,
  sendManualNotification
};
