const { paiseToRupees } = require('./money');

/**
 * Generate Tally XML format for sales and purchase vouchers
 */
const exportVouchersToTallyXML = (invoices, voucherType = 'Sales') => {
  let xml = `<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
`;

  invoices.forEach((inv) => {
    const dateFormatted = new Date(inv.date || inv.createdAt)
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, '');
    const amountRupees = paiseToRupees(inv.grandTotalPaise);
    const taxRupees = paiseToRupees(inv.totalTaxPaise);
    const taxableRupees = paiseToRupees(inv.taxableAmountPaise);

    xml += `        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="${voucherType}" ACTION="Create">
            <DATE>${dateFormatted}</DATE>
            <VOUCHERTYPENAME>${voucherType}</VOUCHERTYPENAME>
            <VOUCHERNUMBER>${inv.invoiceNo || inv.orderNo}</VOUCHERNUMBER>
            <REFERENCE>${inv.invoiceNo || ''}</REFERENCE>
            <PARTYLEDGERNAME>${inv.customerName || inv.supplierName}</PARTYLEDGERNAME>
            <BASICBUYERNAME>${inv.customerName || inv.supplierName}</BASICBUYERNAME>
            <PERSISTEDVIEW>Invoice View</PERSISTEDVIEW>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${inv.customerName || inv.supplierName}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>${voucherType === 'Sales' ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE>
              <AMOUNT>${voucherType === 'Sales' ? -amountRupees : amountRupees}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>${voucherType === 'Sales' ? 'Sales Account' : 'Purchase Account'}</LEDGERNAME>
              <ISDEEMEDPOSITIVE>${voucherType === 'Sales' ? 'No' : 'Yes'}</ISDEEMEDPOSITIVE>
              <AMOUNT>${voucherType === 'Sales' ? taxableRupees : -taxableRupees}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            ${inv.cgstPaise > 0 ? `
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output CGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${paiseToRupees(inv.cgstPaise)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output SGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${paiseToRupees(inv.sgstPaise)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>` : ''}
            ${inv.igstPaise > 0 ? `
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Output IGST</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>${paiseToRupees(inv.igstPaise)}</AMOUNT>
            </ALLLEDGERENTRIES.LIST>` : ''}
          </VOUCHER>
        </TALLYMESSAGE>
`;
  });

  xml += `      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

  return xml;
};

module.exports = {
  exportVouchersToTallyXML
};
