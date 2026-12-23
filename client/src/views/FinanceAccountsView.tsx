import React, { useState, useEffect } from 'react';
import { ReceivablesAgeingCustomer, JournalEntry, Customer } from '../types';
import { formatINR, api } from '../services/api';
import { downloadCSV } from '../utils/csv';
import {
  Receipt,
  Clock,
  BookOpen,
  Download,
  Plus,
  CreditCard
} from 'lucide-react';

interface FinanceAccountsViewProps {
  customers: Customer[];
  onRefresh: () => void;
}

export const FinanceAccountsView: React.FC<FinanceAccountsViewProps> = ({ customers, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'ageing' | 'journals' | 'pnl' | 'balance-sheet' | 'gstr1'>('ageing');
  const [ageingList, setAgeingList] = useState<ReceivablesAgeingCustomer[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [pnlData, setPnlData] = useState<any>(null);
  const [bsData, setBsData] = useState<any>(null);
  const [gstr1Data, setGstr1Data] = useState<any>(null);

  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [amountRupees, setAmountRupees] = useState<number>(10000);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'NEFT_RTGS' | 'CHEQUE'>('UPI');
  const [refDetails, setRefDetails] = useState('UPI/2026/8899124');
  const [collecting, setCollecting] = useState(false);

  useEffect(() => {
    loadFinanceData();
  }, [activeTab]);

  const loadFinanceData = async () => {
    try {
      if (activeTab === 'ageing') {
        const res = await api.getAgeing();
        setAgeingList(res);
      } else if (activeTab === 'journals') {
        const res = await api.getJournals();
        setJournals(res);
      } else if (activeTab === 'pnl') {
        const res = await api.getPnL();
        setPnlData(res);
      } else if (activeTab === 'balance-sheet') {
        const res = await api.getBalanceSheet();
        setBsData(res);
      } else if (activeTab === 'gstr1') {
        const res = await api.getGSTR1();
        setGstr1Data(res);
      }
    } catch (err: any) {
      console.error('Failed to load finance data:', err);
    }
  };

  const handleCreateReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    setCollecting(true);
    try {
      const amountPaise = Math.round(amountRupees * 100);
      await api.createReceipt({
        customerId: selectedCustomer._id,
        mode: paymentMode,
        amountPaise,
        upiRef: paymentMode === 'UPI' ? refDetails : undefined,
        chequeNo: paymentMode === 'CHEQUE' ? refDetails : undefined,
        notes: `Collection from ${selectedCustomer.name} via ${paymentMode}`
      });

      setShowReceiptModal(false);
      setSelectedCustomer(null);
      loadFinanceData();
      onRefresh();
    } catch (err: any) {
      alert(`Payment recording failed: ${err.message}`);
    } finally {
      setCollecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-blue-600" />
            Accounts, GST & Receivables Ageing
          </h2>
          <p className="text-xs text-slate-500">
            Double-entry journals from day one, credit-controlled ageing, P&L, Balance Sheet, and GSTR-1 export
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href={api.getTallyExportUrl()}
            download="XIPRA_Sales_Vouchers_Tally.xml"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-blue-700 border border-slate-300 text-xs font-semibold shadow transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Tally XML</span>
          </a>

          <button
            onClick={() => setShowReceiptModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Record Collection / Receipt</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs flex-wrap gap-1">
        <button
          onClick={() => setActiveTab('ageing')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
            activeTab === 'ageing' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Receivables Ageing (0-90+ Days)
        </button>
        <button
          onClick={() => setActiveTab('journals')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
            activeTab === 'journals' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Double-Entry Journals
        </button>
        <button
          onClick={() => setActiveTab('pnl')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
            activeTab === 'pnl' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Profit & Loss Statement
        </button>
        <button
          onClick={() => setActiveTab('balance-sheet')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
            activeTab === 'balance-sheet' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Balance Sheet
        </button>
        <button
          onClick={() => setActiveTab('gstr1')}
          className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
            activeTab === 'gstr1' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          GSTR-1 Tax Summary
        </button>
      </div>

      {activeTab === 'ageing' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Chemist Credit Ageing & Outstanding Control
              </h3>
              <p className="text-[11px] text-slate-500">
                Chemist overdue balances drive order escalation and dispatch blocks beyond 21/30 credit days
              </p>
            </div>
            {ageingList.length > 0 && (
              <button
                onClick={() =>
                  downloadCSV(
                    `xipra-receivables-ageing-${new Date().toISOString().slice(0, 10)}`,
                    ['Chemist', 'Drug Licence', 'Credit Limit (INR)', 'Total Outstanding (INR)', '0-30d', '31-60d', '61-90d', '90+d'],
                    ageingList.map((c) => [
                      c.customerName,
                      c.drugLicenceNo,
                      (c.creditLimitPaise / 100).toFixed(2),
                      (c.totalOutstandingPaise / 100).toFixed(2),
                      (c.bucket_0_30 / 100).toFixed(2),
                      (c.bucket_31_60 / 100).toFixed(2),
                      (c.bucket_61_90 / 100).toFixed(2),
                      (c.bucket_90_plus / 100).toFixed(2)
                    ])
                  )
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-blue-700 border border-slate-300 text-xs font-semibold transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Ageing CSV</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">Chemist / Hospital</th>
                  <th className="py-3 px-4">Credit Limit</th>
                  <th className="py-3 px-4 text-right">Total Outstanding</th>
                  <th className="py-3 px-4 text-right">0-30 Days</th>
                  <th className="py-3 px-4 text-right">31-60 Days</th>
                  <th className="py-3 px-4 text-right">61-90 Days</th>
                  <th className="py-3 px-4 text-right">90+ Days</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {ageingList.length > 0 ? (
                  ageingList.map((cust) => {
                    const isExceeded = cust.totalOutstandingPaise > cust.creditLimitPaise;
                    const hasSevereOverdue = cust.bucket_61_90 > 0 || cust.bucket_90_plus > 0;

                    return (
                      <tr key={cust.customerId} className="hover:bg-blue-50/60">
                        <td className="py-3 px-4 font-sans font-medium text-slate-900">
                          <div className="font-bold">{cust.customerName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">DL: {cust.drugLicenceNo}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {formatINR(cust.creditLimitPaise)} ({cust.creditDays}d)
                        </td>
                        <td className={`py-3 px-4 text-right font-bold text-sm ${
                          isExceeded ? 'text-rose-600' : 'text-slate-900'
                        }`}>
                          {formatINR(cust.totalOutstandingPaise)}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600">
                          {formatINR(cust.bucket_0_30)}
                        </td>
                        <td className="py-3 px-4 text-right text-amber-600">
                          {formatINR(cust.bucket_31_60)}
                        </td>
                        <td className="py-3 px-4 text-right text-orange-400">
                          {formatINR(cust.bucket_61_90)}
                        </td>
                        <td className="py-3 px-4 text-right text-rose-600 font-bold">
                          {formatINR(cust.bucket_90_plus)}
                        </td>
                        <td className="py-3 px-4 text-center font-sans">
                          {isExceeded || hasSevereOverdue ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                              Order Blocked
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                              Good Credit
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                      All chemists and hospitals have zero pending outstanding.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'journals' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              General Journal Entries (Debits Must Equal Credits)
            </h3>
          </div>

          <div className="divide-y divide-slate-200">
            {journals.map((j) => (
              <div key={j._id} className="p-4 hover:bg-blue-50/60 text-xs">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-blue-600 text-sm">{j.entryNo}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {j.refType}
                    </span>
                    <span className="text-slate-500">{new Date(j.date).toLocaleDateString('en-IN')}</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-600">
                    Balanced: {formatINR(j.totalDebitPaise)}
                  </div>
                </div>

                <p className="text-slate-700 mb-2 italic">"{j.narration}"</p>

                <div className="bg-slate-50 rounded-xl p-2.5 font-mono text-[11px] border border-slate-200">
                  <div className="grid grid-cols-12 text-slate-500 font-semibold pb-1 border-b border-slate-200">
                    <div className="col-span-8">Account Description</div>
                    <div className="col-span-2 text-right">Debit</div>
                    <div className="col-span-2 text-right">Credit</div>
                  </div>
                  {j.lines.map((l, idx) => (
                    <div key={idx} className="grid grid-cols-12 py-1 text-slate-800">
                      <div className="col-span-8">
                        {l.debitPaise > 0 ? (
                          <span>{l.accountCode} - {l.accountName}</span>
                        ) : (
                          <span className="pl-6 text-slate-500">To {l.accountCode} - {l.accountName}</span>
                        )}
                      </div>
                      <div className="col-span-2 text-right font-bold">
                        {l.debitPaise > 0 ? formatINR(l.debitPaise) : '-'}
                      </div>
                      <div className="col-span-2 text-right font-bold">
                        {l.creditPaise > 0 ? formatINR(l.creditPaise) : '-'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'pnl' && pnlData && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-3xl mx-auto">
          <div className="text-center pb-4 border-b border-slate-200 mb-6">
            <h3 className="text-lg font-bold text-slate-900">XIPRA PHARMA, PIPARIYA</h3>
            <p className="text-xs text-slate-500">Profit & Loss Statement (Year-to-Date)</p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs font-mono">
            <div>
              <div className="text-sm font-bold text-emerald-600 pb-2 border-b border-slate-200">
                Operating Income
              </div>
              <div className="py-2 space-y-2">
                {pnlData.incomeAccounts?.map((acc: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700 font-sans">{acc.name}</span>
                    <span className="font-bold text-slate-900">{formatINR(acc.netCreditPaise)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 font-bold text-emerald-600">
                <span>Total Income:</span>
                <span>{formatINR(pnlData.totalIncomePaise)}</span>
              </div>
            </div>

            <div>
              <div className="text-sm font-bold text-rose-600 pb-2 border-b border-slate-200">
                Operating Expenses
              </div>
              <div className="py-2 space-y-2">
                {pnlData.expenseAccounts?.map((acc: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700 font-sans">{acc.name}</span>
                    <span className="font-bold text-slate-900">{formatINR(acc.netDebitPaise)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 font-bold text-rose-600">
                <span>Total Expenses:</span>
                <span>{formatINR(pnlData.totalExpensePaise)}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-sm font-bold">
            <span className="text-slate-800">Net Profit / (Loss):</span>
            <span className="text-xl font-black text-emerald-600 font-mono">
              {formatINR(pnlData.netProfitPaise)}
            </span>
          </div>
        </div>
      )}

      {activeTab === 'balance-sheet' && bsData && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-4xl mx-auto">
          <div className="text-center pb-4 border-b border-slate-200 mb-6">
            <h3 className="text-lg font-bold text-slate-900">XIPRA PHARMA, PIPARIYA</h3>
            <p className="text-xs text-slate-500">Balance Sheet</p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs font-mono">
            <div>
              <div className="text-sm font-bold text-blue-600 pb-2 border-b border-slate-200">
                Assets (Properties & Receivables)
              </div>
              <div className="py-2 space-y-2">
                {bsData.assetAccounts?.map((acc: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700 font-sans">{acc.name}</span>
                    <span className="font-bold text-slate-900">{formatINR(acc.netDebitPaise)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-4 border-t-2 border-slate-200 text-sm font-black text-blue-600">
                <span>Total Assets:</span>
                <span>{formatINR(bsData.totalAssetsPaise)}</span>
              </div>
            </div>

            <div>
              <div className="text-sm font-bold text-indigo-600 pb-2 border-b border-slate-200">
                Liabilities & Equity Capital
              </div>
              <div className="py-2 space-y-2">
                {bsData.liabilityAccounts?.map((acc: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700 font-sans">{acc.name}</span>
                    <span className="font-bold text-slate-900">{formatINR(acc.netCreditPaise)}</span>
                  </div>
                ))}
                {bsData.equityAccounts?.map((acc: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-700 font-sans">{acc.name}</span>
                    <span className="font-bold text-slate-900">{formatINR(acc.netCreditPaise)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-emerald-600">
                  <span className="font-sans">Retained Net Profit:</span>
                  <span className="font-bold">{formatINR(bsData.netProfitAddedPaise)}</span>
                </div>
              </div>
              <div className="flex justify-between pt-4 border-t-2 border-slate-200 text-sm font-black text-indigo-600">
                <span>Total Liabilities & Equity:</span>
                <span>{formatINR(bsData.totalAssetsPaise)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'gstr1' && gstr1Data && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">GSTR-1 Outward Taxable Supplies (India GST)</h3>
              <p className="text-xs text-slate-500">Pipariya Agency • State Code: 23-Madhya Pradesh</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono mb-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[10px] uppercase font-sans">Total B2B Invoices</span>
              <span className="text-xl font-bold text-slate-900">{gstr1Data.totalB2BInvoices}</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[10px] uppercase font-sans">Total Taxable Value</span>
              <span className="text-xl font-bold text-slate-900">{formatINR(gstr1Data.totalTaxablePaise)}</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[10px] uppercase font-sans">CGST + SGST (Intra-state)</span>
              <span className="text-xl font-bold text-emerald-600">
                {formatINR(gstr1Data.totalCGSTPaise + gstr1Data.totalSGSTPaise)}
              </span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-slate-500 block text-[10px] uppercase font-sans">Grand Total Value</span>
              <span className="text-xl font-bold text-blue-600">{formatINR(gstr1Data.totalGrandPaise)}</span>
            </div>
          </div>
        </div>
      )}

      {showReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              Record Collection / Chemist Payment
            </h3>
            <p className="text-xs text-slate-700 mb-4">
              Matches payment against outstanding invoices and posts double-entry receipt voucher.
            </p>

            <form onSubmit={handleCreateReceipt} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-500 block mb-1">Select Chemist</label>
                <select
                  required
                  value={selectedCustomer?._id || ''}
                  onChange={(e) => {
                    const c = customers.find(cust => cust._id === e.target.value) || null;
                    setSelectedCustomer(c);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                >
                  <option value="">-- Choose Chemist --</option>
                  {customers.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name} (Outstanding: {formatINR(c.outstandingPaise)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-500 block mb-1">Collected Amount (INR ₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono font-bold text-base"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-500 block mb-1">Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-semibold"
                  >
                    <option value="UPI">UPI (GooglePay/PhonePe)</option>
                    <option value="NEFT_RTGS">Bank Transfer (NEFT/RTGS)</option>
                    <option value="CHEQUE">Bank Cheque</option>
                    <option value="CASH">Cash in Hand</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-500 block mb-1">Ref / Cheque No</label>
                  <input
                    type="text"
                    value={refDetails}
                    onChange={(e) => setRefDetails(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={collecting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow transition"
                >
                  {collecting ? 'Posting...' : 'Post Receipt Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
