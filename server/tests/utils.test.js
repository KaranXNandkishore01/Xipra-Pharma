const test = require('node:test');
const assert = require('node:assert/strict');

const { rupeesToPaise, paiseToRupees, formatINR, paiseToWords } = require('../src/common/utils/money');
const { calculateGST, generateEInvoiceIRN, generateEWayBill } = require('../src/common/utils/gst');
const { exportVouchersToTallyXML } = require('../src/common/utils/tally');

test('money: rupeesToPaise and paiseToRupees avoid floating point drift', () => {
  assert.equal(rupeesToPaise(201.20), 20120);
  assert.equal(rupeesToPaise(143.71), 14371);
  assert.equal(paiseToRupees(20120), 201.2);
  assert.equal(rupeesToPaise(null), 0);
});

test('money: formatINR and paiseToWords format Indian currency', () => {
  assert.match(formatINR(125050), /1,250\.50/);
  assert.equal(paiseToWords(10000), 'Rupees One Hundred Only');
  assert.equal(paiseToWords(10550), 'Rupees One Hundred and Five and Fifty Paise Only');
});

test('gst: intra-state MP (23) splits tax equally into CGST and SGST', () => {
  const res = calculateGST({ taxableAmountPaise: 100000, gstRate: 12, buyerStateCode: '23' });
  assert.equal(res.isIntraState, true);
  assert.equal(res.cgstPaise, 6000);
  assert.equal(res.sgstPaise, 6000);
  assert.equal(res.igstPaise, 0);
  assert.equal(res.totalTaxPaise, 12000);
  assert.equal(res.grandTotalPaise, 112000);
});

test('gst: inter-state (07) applies full IGST', () => {
  const res = calculateGST({ taxableAmountPaise: 100000, gstRate: 12, buyerStateCode: '07' });
  assert.equal(res.isIntraState, false);
  assert.equal(res.cgstPaise, 0);
  assert.equal(res.sgstPaise, 0);
  assert.equal(res.igstPaise, 12000);
  assert.equal(res.grandTotalPaise, 112000);
});

test('gst: IRN is 64-char SHA256 hex and E-Way Bill has 12-digit number', () => {
  const irn = generateEInvoiceIRN('XIPRA/26-27/INV-00001', '23AABCX1234D1Z5', '2026-11-21');
  assert.equal(irn.length, 64);
  const ewb = generateEWayBill('XIPRA/26-27/INV-00001', 60);
  assert.match(ewb.ewayBillNo, /^\d{12}$/);
});

test('tally: exports valid Tally XML envelope for Sales vouchers', () => {
  const xml = exportVouchersToTallyXML([
    {
      invoiceNo: 'XIPRA/26-27/INV-00001',
      date: '2026-11-20T00:00:00.000Z',
      customerName: 'Pipariya Medicos',
      taxableAmountPaise: 100000,
      cgstPaise: 6000,
      sgstPaise: 6000,
      igstPaise: 0,
      totalTaxPaise: 12000,
      grandTotalPaise: 112000
    }
  ], 'Sales');
  assert.ok(xml.includes('<ENVELOPE>'));
  assert.ok(xml.includes('<VOUCHERNUMBER>XIPRA/26-27/INV-00001</VOUCHERNUMBER>'));
  assert.ok(xml.includes('<PARTYLEDGERNAME>Pipariya Medicos</PARTYLEDGERNAME>'));
});
