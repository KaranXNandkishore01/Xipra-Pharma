/**
 * Financial money utility storing amounts strictly in integer paise.
 * 1 Rupee = 100 paise.
 * Zero floating point errors.
 */

// Convert rupees (float or string) to integer paise
const rupeesToPaise = (rupees) => {
  if (rupees === null || rupees === undefined) return 0;
  return Math.round(Number(rupees) * 100);
};

// Convert paise to rupees (for display/export)
const paiseToRupees = (paise) => {
  if (!paise) return 0;
  return Number((paise / 100).toFixed(2));
};

// Format paise as Indian Rupee string (e.g. ₹ 1,45,230.50)
const formatINR = (paise) => {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(rupees);
};

// Convert number in paise to English words for Invoices
const paiseToWords = (paise) => {
  const rupees = Math.floor((paise || 0) / 100);
  const remainingPaise = (paise || 0) % 100;

  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const numToWords = (num) => {
    if ((num = num.toString()).length > 9) return 'overflow';
    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += (Number(n[1]) !== 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
    str += (Number(n[2]) !== 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
    str += (Number(n[3]) !== 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
    str += (Number(n[4]) !== 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
    str += (Number(n[5]) !== 0) ? ((str !== '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
    return str;
  };

  const rupeeWords = numToWords(rupees).trim();
  const paiseWords = remainingPaise > 0 ? ` and ${numToWords(remainingPaise).trim()} Paise` : '';
  return `Rupees ${rupeeWords || 'Zero'}${paiseWords} Only`;
};

module.exports = {
  rupeesToPaise,
  paiseToRupees,
  formatINR,
  paiseToWords
};
