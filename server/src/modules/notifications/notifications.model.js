const mongoose = require('mongoose');

const NotificationLogSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  channel: { type: String, enum: ['WHATSAPP', 'SMS', 'EMAIL'], required: true },
  recipient: { type: String, required: true },
  templateName: { type: String, required: true }, // 'INVOICE_GENERATED', 'PAYMENT_REMINDER', 'EXPIRY_ALERT'
  message: { type: String, required: true },
  status: { type: String, enum: ['DELIVERED', 'SENT', 'FAILED'], default: 'DELIVERED' },
  refDocNo: { type: String }
}, { timestamps: true });

const NotificationLog = mongoose.model('NotificationLog', NotificationLogSchema);

module.exports = {
  NotificationLog
};
