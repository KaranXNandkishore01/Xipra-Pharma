import React, { useState, useEffect } from 'react';
import { Customer, Supplier, StockItem } from '../types';
import { formatINR, api } from '../services/api';
import { RotateCcw, Plus } from 'lucide-react';

interface ReturnsExpiryViewProps {
  customers: Customer[];
  suppliers: Supplier[];
  stockItems?: StockItem[];
}

export const ReturnsExpiryView: React.FC<ReturnsExpiryViewProps> = ({
  customers,
  stockItems = []
}) => {
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'sales-returns' | 'purchase-returns'>('sales-returns');
  const [showReturnModal, setShowReturnModal] = useState(false);

  const [customerId, setCustomerId] = useState(customers[0]?._id || '');
  const [reason, setReason] = useState<'EXPIRED' | 'NEAR_EXPIRY' | 'BREAKAGE' | 'WRONG_SUPPLY' | 'SLOW_MOVING'>('NEAR_EXPIRY');
  const [selectedBatchId, setSelectedBatchId] = useState(stockItems[0]?.batchId || '');
  const [qty, setQty] = useState(5);
  const [disposition, setDisposition] = useState<'RESTOCK' | 'SUPPLIER_RETURN' | 'DESTROY'>('SUPPLIER_RETURN');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadReturns();
  }, [activeTab]);

  const loadReturns = async () => {
    try {
      if (activeTab === 'sales-returns') {
        const res = await api.getSalesReturns();
        setSalesReturns(res);
      } else {
        const res = await api.getPurchaseReturns();
        setPurchaseReturns(res);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleCreateSalesReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const custId = customerId || customers[0]?._id;
    const item = stockItems.find(s => s.batchId === selectedBatchId) || stockItems[0];
    if (!custId || !item) return;

    setSubmitting(true);
    try {
      const taxable = qty * item.ptrPaise;
      const totalTax = Math.round((taxable * (item.gstRate || 12)) / 100);
      await api.createSalesReturn({
        customerId: custId,
        reason,
        notes,
        lines: [{
          productId: item.productId,
          productName: item.productName,
          batchId: item.batchId,
          batchNo: item.batchNo,
          expiryDate: item.expiryDate,
          qty,
          ratePaise: item.ptrPaise,
          taxableAmountPaise: taxable,
          gstRate: item.gstRate || 12,
          totalTaxPaise: totalTax,
          grandTotalPaise: taxable + totalTax,
          disposition
        }]
      });
      setShowReturnModal(false);
      setActiveTab('sales-returns');
      loadReturns();
    } catch (err: any) {
      alert(`Return error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveCreditNote = async (id: string) => {
    try {
      await api.approveSalesReturn(id);
      loadReturns();
    } catch (err: any) {
      alert(`Error issuing credit note: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-6 h-6 text-blue-600" />
            Pharma Returns, Quarantine & Claims
          </h2>
          <p className="text-xs text-slate-500">
            Chemist return authorizations, quarantine bin management, Credit Notes, and manufacturer claim debit notes
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs">
            <button
              onClick={() => setActiveTab('sales-returns')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'sales-returns' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Customer Sales Returns (Quarantine)
            </button>
            <button
              onClick={() => setActiveTab('purchase-returns')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'purchase-returns' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Supplier Purchase Returns (Debit Notes)
            </button>
          </div>
          <button
            onClick={() => {
              if (!customerId && customers[0]) setCustomerId(customers[0]._id);
              if (!selectedBatchId && stockItems[0]) setSelectedBatchId(stockItems[0].batchId);
              setShowReturnModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>Log Customer Return</span>
          </button>
        </div>
      </div>

      {activeTab === 'sales-returns' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-900">Chemist Returns in Quarantine Bin (QUARANTINE-Q1)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans font-semibold">
                  <th className="py-3 px-4">Return No</th>
                  <th className="py-3 px-4">Chemist Name</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Items / Batches</th>
                  <th className="py-3 px-4 text-right">Claim Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {salesReturns.length > 0 ? (
                  salesReturns.map((r) => (
                    <tr key={r._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{r.returnNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">{r.customerName}</td>
                      <td className="py-3 px-4 font-sans">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
                          {r.reason}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-700">
                        {r.lines?.map((l: any, i: number) => (
                          <div key={i}>{l.qty}x {l.productName} ({l.batchNo})</div>
                        ))}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        {formatINR(r.totalAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-sans">
                        {r.status === 'RECEIVED_QUARANTINE' && (
                          <button
                            onClick={() => handleApproveCreditNote(r._id)}
                            className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow transition"
                          >
                            Issue Credit Note
                          </button>
                        )}
                        {r.status === 'CREDIT_NOTE_ISSUED' && (
                          <span className="text-emerald-600 text-xs font-semibold">
                            CN Issued: {r.creditNoteNo}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 font-sans">
                      No pending sales returns in quarantine.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-900">Manufacturer Debit Notes & Credit Claims</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans font-semibold">
                  <th className="py-3 px-4">Debit Note No</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Debit Amount</th>
                  <th className="py-3 px-4 text-center">Claim Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {purchaseReturns.length > 0 ? (
                  purchaseReturns.map((pr) => (
                    <tr key={pr._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{pr.debitNoteNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">{pr.supplierName}</td>
                      <td className="py-3 px-4 text-slate-700">{new Date(pr.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatINR(pr.totalAmountPaise)}</td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
                          {pr.claimStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 font-sans">
                      No active purchase return debit notes.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showReturnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base text-slate-900">Receive Customer Return (Quarantine)</h3>
              <button onClick={() => setShowReturnModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleCreateSalesReturn} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-500 block mb-1">Chemist / Hospital</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                >
                  {customers.map(c => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-500 block mb-1">Return Reason</label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="NEAR_EXPIRY">Near Expiry</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="BREAKAGE">Breakage / Damaged</option>
                    <option value="WRONG_SUPPLY">Wrong Supply</option>
                    <option value="SLOW_MOVING">Slow Moving</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">Disposition</label>
                  <select
                    value={disposition}
                    onChange={(e) => setDisposition(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  >
                    <option value="SUPPLIER_RETURN">Supplier Claim</option>
                    <option value="RESTOCK">Restock to Salable</option>
                    <option value="DESTROY">Destroy / Dump</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-slate-500 block mb-1">Product & Batch</label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  >
                    {stockItems.map(s => (
                      <option key={s.batchId} value={s.batchId}>{s.productName} ({s.batchNo})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(parseInt(e.target.value, 10) || 1)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Inspection Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Received in sealed strips"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setShowReturnModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  {submitting ? 'Saving...' : 'Log Quarantine Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
