const crypto = require('crypto');
const config = require('../../config/env');

/**
 * GST Calculation and Place-of-Supply Engine
 * Default Supplier State: 23 (Madhya Pradesh)
 */
const calculateGST = ({
  taxableAmountPaise,
  gstRate, // e.g. 12 (12%)
  buyerStateCode = '23'
}) => {
  const supplierStateCode = config.AGENCY_INFO.stateCode || '23';
  const isIntraState = buyerStateCode === supplierStateCode;

  // Total tax paise
  const totalTaxPaise = Math.round((taxableAmountPaise * gstRate) / 100);

  let cgstRate = 0;
  let sgstRate = 0;
  let igstRate = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (isIntraState) {
    cgstRate = gstRate / 2;
    sgstRate = gstRate / 2;
    cgstPaise = Math.round(totalTaxPaise / 2);
    sgstPaise = totalTaxPaise - cgstPaise; // balance rounding
  } else {
    igstRate = gstRate;
    igstPaise = totalTaxPaise;
  }

  return {
    isIntraState,
    taxableAmountPaise,
    gstRate,
    cgstRate,
    sgstRate,
    igstRate,
    cgstPaise,
    sgstPaise,
    igstPaise,
    totalTaxPaise,
    grandTotalPaise: taxableAmountPaise + totalTaxPaise
  };
};

/**
 * Generate simulated E-Invoice IRN (Invoice Reference Number)
 * In production this comes from NIC GSP portal API
 */
const generateEInvoiceIRN = (invoiceNo, gstin, dateStr) => {
  const data = `${gstin}|${invoiceNo}|${dateStr}|${Date.now()}`;
  return crypto.createHash('sha256').update(data).digest('hex');
};

/**
 * Generate simulated E-Way Bill Number for shipments over ₹50,000
 */
const generateEWayBill = (invoiceNo, distanceKm = 45) => {
  const randomPrefix = Math.floor(100000000000 + Math.random() * 900000000000);
  const validHours = Math.max(24, Math.ceil(distanceKm / 20) * 24);
  const validUntil = new Date(Date.now() + validHours * 3600 * 1000);
  return {
    ewayBillNo: randomPrefix.toString(),
    generatedAt: new Date(),
    validUntil,
    distanceKm
  };
};

module.exports = {
  calculateGST,
  generateEInvoiceIRN,
  generateEWayBill
};
