import React from 'react';
import { Invoice } from '../types';
import { formatINR } from '../services/api';
import { X, Printer, ShieldCheck } from 'lucide-react';

interface InvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ invoice, onClose }) => {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto border border-slate-200">
        <div className="no-print bg-white text-white px-6 py-3 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">Tax Invoice Preview</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-200">
              {invoice.invoiceNo}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Tax Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 overflow-y-auto font-sans text-xs bg-white text-slate-900">
          <div className="border-b-2 border-slate-900 pb-4 mb-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">XIPRA PHARMA, PIPARIYA</h1>
                <p className="text-slate-600 font-medium">Wholesale Drug & Surgical Distributors</p>
                <p className="text-slate-600">Station Road, Pipariya, Dist. Narmadapuram (Hoshangabad), MP - 461775</p>
                <p className="text-slate-600">Phone: +91 7576 222345 / 98260 12345 • Email: billing@xiprapharma.com</p>
              </div>
              <div className="text-right">
                <span className="inline-block px-3 py-1 text-xs font-black tracking-wider uppercase bg-white text-white rounded">
                  TAX INVOICE
                </span>
                <p className="font-mono font-bold text-sm mt-1 text-slate-900">{invoice.invoiceNo}</p>
                <p className="text-slate-600">Date: {new Date(invoice.date).toLocaleDateString('en-IN')}</p>
                <p className="text-slate-600">Due Date: {new Date(invoice.dueDate).toLocaleDateString('en-IN')}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 bg-slate-100 p-2 rounded text-[11px] font-medium border border-slate-200">
              <div><strong>GSTIN:</strong> 23AABCX1234D1Z5 (State: 23-MP)</div>
              <div><strong>D.L. 20B/21B:</strong> MP/HOS/20B/2021/0458, 0459</div>
              <div><strong>FSSAI:</strong> 11421850000123</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4 border border-slate-200 p-3 rounded-lg bg-slate-50/50">
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Billed To (Chemist/Hospital)</div>
              <div className="text-sm font-bold text-slate-900">{invoice.customerName}</div>
              <div className="text-slate-600 mt-0.5"><strong>Drug Licence:</strong> {invoice.customerLicenceNo}</div>
              <div className="text-slate-600"><strong>GSTIN:</strong> {invoice.customerGSTIN || 'Unregistered / Retail'}</div>
              <div className="text-slate-600"><strong>Place of Supply:</strong> {invoice.buyerStateCode}-Madhya Pradesh</div>
            </div>
            <div className="text-right flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">E-Invoice & Transport</div>
                {invoice.irn && (
                  <div className="text-[10px] text-slate-600 font-mono break-all">
                    <strong>IRN:</strong> {invoice.irn.slice(0, 36)}...
                  </div>
                )}
                {invoice.ewayBillNo ? (
                  <div className="text-[11px] font-semibold text-emerald-800 mt-1">
                    E-Way Bill: {invoice.ewayBillNo}
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-500 mt-1">E-Way Bill: Not required (&lt; ₹50,000)</div>
                )}
              </div>
              <div className="flex items-center justify-end gap-1.5 text-slate-500 text-[10px]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Drugs sold comply with Drugs & Cosmetics Act 1940</span>
              </div>
            </div>
          </div>

          <table className="w-full text-left border-collapse border border-slate-300 mb-4 text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
                <th className="p-1.5 border-r border-slate-300 w-8 text-center">#</th>
                <th className="p-1.5 border-r border-slate-300">Product Description</th>
                <th className="p-1.5 border-r border-slate-300 w-16 text-center">HSN</th>
                <th className="p-1.5 border-r border-slate-300 w-20 text-center">Batch No</th>
                <th className="p-1.5 border-r border-slate-300 w-16 text-center">Exp</th>
                <th className="p-1.5 border-r border-slate-300 w-12 text-center">Qty</th>
                <th className="p-1.5 border-r border-slate-300 w-12 text-center">Free</th>
                <th className="p-1.5 border-r border-slate-300 w-16 text-right">MRP</th>
                <th className="p-1.5 border-r border-slate-300 w-16 text-right">Rate</th>
                <th className="p-1.5 border-r border-slate-300 w-12 text-center">Disc%</th>
                <th className="p-1.5 border-r border-slate-300 w-12 text-center">GST%</th>
                <th className="p-1.5 text-right w-20">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line, idx) => (
                <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50/50">
                  <td className="p-1.5 border-r border-slate-200 text-center">{idx + 1}</td>
                  <td className="p-1.5 border-r border-slate-200 font-medium">
                    {line.productName}
                    {line.schedule && line.schedule !== 'NONE' && (
                      <span className="ml-1 text-[9px] font-bold px-1 rounded bg-rose-100 text-rose-800">
                        {line.schedule}
                      </span>
                    )}
                  </td>
                  <td className="p-1.5 border-r border-slate-200 text-center font-mono">{line.hsn || '3004'}</td>
                  <td className="p-1.5 border-r border-slate-200 text-center font-mono font-semibold">{line.batchNo}</td>
                  <td className="p-1.5 border-r border-slate-200 text-center font-mono">
                    {new Date(line.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })}
                  </td>
                  <td className="p-1.5 border-r border-slate-200 text-center font-bold">{line.qty}</td>
                  <td className="p-1.5 border-r border-slate-200 text-center text-emerald-700 font-semibold">{line.bonusQty || 0}</td>
                  <td className="p-1.5 border-r border-slate-200 text-right font-mono">{formatINR(line.mrpPaise)}</td>
                  <td className="p-1.5 border-r border-slate-200 text-right font-mono">{formatINR(line.ratePaise)}</td>
                  <td className="p-1.5 border-r border-slate-200 text-center">{line.discountPercent || 0}%</td>
                  <td className="p-1.5 border-r border-slate-200 text-center">{line.gstRate}%</td>
                  <td className="p-1.5 text-right font-mono font-bold">{formatINR(line.taxableAmountPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="border border-slate-200 p-2.5 rounded bg-slate-50 text-[10px]">
              <div className="font-bold mb-1 uppercase text-slate-700">GST Breakdown (HSN 3004)</div>
              <div className="grid grid-cols-4 gap-1 text-center font-mono border-t border-slate-300 pt-1">
                <div>Taxable: <strong>{formatINR(invoice.taxableAmountPaise)}</strong></div>
                <div>CGST: <strong>{formatINR(invoice.cgstPaise)}</strong></div>
                <div>SGST: <strong>{formatINR(invoice.sgstPaise)}</strong></div>
                <div>Total Tax: <strong>{formatINR(invoice.totalTaxPaise)}</strong></div>
              </div>
              <div className="mt-2 text-slate-500">
                Payment Terms: Due within credit period. Bank: HDFC Bank Pipariya, A/C: 502000889912, IFSC: HDFC0000458
              </div>
            </div>

            <div className="border border-slate-200 p-2.5 rounded text-right space-y-1 font-mono">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount:</span>
                <span>{formatINR(invoice.taxableAmountPaise)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Tax (CGST + SGST):</span>
                <span>{formatINR(invoice.totalTaxPaise)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 border-t-2 border-slate-900 pt-1">
                <span>Grand Total:</span>
                <span>{formatINR(invoice.grandTotalPaise)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-end text-[10px] text-slate-500">
            <div>
              <p>Certified that the drugs mentioned herein are sold under valid licences & cold-chain conditions.</p>
              <p>Subject to Pipariya / Narmadapuram Jurisdiction.</p>
            </div>
            <div className="text-center w-48">
              <div className="h-12 border-b border-slate-400 mb-1 flex items-end justify-center font-serif italic text-slate-700 text-xs">
                Karan Prajapati
              </div>
              <p className="font-bold text-slate-800">For XIPRA PHARMA, PIPARIYA</p>
              <p>Authorised Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
