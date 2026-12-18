const mongoose = require('mongoose');

const CounterSchema = new mongoose.Schema({
  tenantId: { type: String, required: true },
  branchId: { type: String, required: true },
  docType: { type: String, required: true }, // 'INV', 'SO', 'PO', 'GRN', 'REC', 'PAY', 'CN', 'DN', 'JV'
  financialYear: { type: String, required: true }, // e.g. '26-27'
  seq: { type: Number, default: 0 }
});

CounterSchema.index({ tenantId: 1, branchId: 1, docType: 1, financialYear: 1 }, { unique: true });

const Counter = mongoose.model('Counter', CounterSchema);

// Calculate Indian Financial Year (starts April 1)
const getFinancialYear = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1; // 1-12
  let startYear, endYear;
  if (month >= 4) {
    startYear = year;
    endYear = year + 1;
  } else {
    startYear = year - 1;
    endYear = year;
  }
  return `${startYear.toString().slice(-2)}-${endYear.toString().slice(-2)}`;
};

/**
 * Get next sequential document number atomically
 */
const getNextSequence = async ({
  tenantId = 'tenant-xipra-pipariya',
  branchId = 'branch-pipariya-main',
  docType,
  session = null
}) => {
  const fy = getFinancialYear();
  const options = { new: true, upsert: true, setDefaultsOnInsert: true };
  if (session) options.session = session;

  const counter = await Counter.findOneAndUpdate(
    { tenantId, branchId, docType, financialYear: fy },
    { $inc: { seq: 1 } },
    options
  );

  const paddedSeq = counter.seq.toString().padStart(5, '0');
  return `XIPRA/${fy}/${docType}-${paddedSeq}`;
};

module.exports = {
  Counter,
  getFinancialYear,
  getNextSequence
};
