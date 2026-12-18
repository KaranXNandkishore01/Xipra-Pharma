import React, { useState, useEffect } from 'react';
import { Customer, Supplier } from '../types';
import { formatINR, api } from '../services/api';
import { RotateCcw } from 'lucide-react';

interface ReturnsExpiryViewProps {
  customers: Customer[];
  suppliers: Supplier[];
}

export const ReturnsExpiryView: React.FC<ReturnsExpiryViewProps> = () => {
  const [salesReturns, setSalesReturns] = useState<any[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'sales-returns' | 'purchase-returns'>('sales-returns');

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
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <RotateCcw className="w-6 h-6 text-sky-400" />
            Pharma Returns, Quarantine & Claims
          </h2>
          <p className="text-xs text-slate-400">
            Chemist return authorizations, quarantine bin management, Credit Notes, and manufacturer claim debit notes
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-1 flex text-xs">
          <button
            onClick={() => setActiveTab('sales-returns')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'sales-returns' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Customer Sales Returns (Quarantine)
          </button>
          <button
            onClick={() => setActiveTab('purchase-returns')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'purchase-returns' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Supplier Purchase Returns (Debit Notes)
          </button>
        </div>
      </div>

      {activeTab === 'sales-returns' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 bg-slate-950/60">
            <h3 className="font-bold text-sm text-white">Chemist Returns in Quarantine Bin (QUARANTINE-Q1)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-sans font-semibold">
                  <th className="py-3 px-4">Return No</th>
                  <th className="py-3 px-4">Chemist Name</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Items / Batches</th>
                  <th className="py-3 px-4 text-right">Claim Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {salesReturns.length > 0 ? (
                  salesReturns.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-sky-400 font-bold">{r.returnNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-white">{r.customerName}</td>
                      <td className="py-3 px-4 font-sans">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800">
                          {r.reason}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-300">
                        {r.lines?.map((l: any, i: number) => (
                          <div key={i}>{l.qty}x {l.productName} ({l.batchNo})</div>
                        ))}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-white">
                        {formatINR(r.totalAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-800">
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
                          <span className="text-emerald-400 text-xs font-semibold">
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
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 bg-slate-950/60">
            <h3 className="font-bold text-sm text-white">Manufacturer Debit Notes & Credit Claims</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-sans font-semibold">
                  <th className="py-3 px-4">Debit Note No</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Debit Amount</th>
                  <th className="py-3 px-4 text-center">Claim Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {purchaseReturns.length > 0 ? (
                  purchaseReturns.map((pr) => (
                    <tr key={pr._id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-sky-400 font-bold">{pr.debitNoteNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-white">{pr.supplierName}</td>
                      <td className="py-3 px-4 text-slate-300">{new Date(pr.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-bold text-white">{formatINR(pr.totalAmountPaise)}</td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800">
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
    </div>
  );
};
