import React, { useState } from 'react';
import { PurchaseOrder, GRN, Supplier, Product } from '../types';
import { formatINR, api } from '../services/api';
import { PackagePlus, Thermometer, Plus, Trash2 } from 'lucide-react';

interface PurchaseGRNViewProps {
  purchaseOrders: PurchaseOrder[];
  grns: GRN[];
  suppliers: Supplier[];
  products: Product[];
  onRefresh: () => void;
}

export const PurchaseGRNView: React.FC<PurchaseGRNViewProps> = ({
  purchaseOrders,
  grns,
  suppliers,
  products,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<'pos' | 'grns'>('grns');
  const [showGRNModal, setShowGRNModal] = useState(false);
  const [showPOModal, setShowPOModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState(suppliers[0]?._id || '');
  const [poLines, setPoLines] = useState<Array<{ productId: string; orderQty: number; rateRupees: number }>>([
    { productId: products[0]?._id || '', orderQty: 50, rateRupees: 120 }
  ]);
  const [poNotes, setPoNotes] = useState('');
  const [creatingPO, setCreatingPO] = useState(false);

  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [supplierInvNo, setSupplierInvNo] = useState('');
  const [coldChainVerified, setColdChainVerified] = useState(true);
  const [grnLines, setGrnLines] = useState<Array<{
    productId: string;
    productName: string;
    batchNo: string;
    mfgDate: string;
    expiryDate: string;
    orderedQty: number;
    receivedQty: number;
    damagedQty: number;
    acceptedQty: number;
    mrpPaise: number;
    ptrPaise: number;
    ptsPaise: number;
  }>>([]);
  const [loading, setLoading] = useState(false);

  const handleSelectPOForGRN = (po: PurchaseOrder) => {
    setSelectedPO(po);
    setSupplierInvNo(`INV-${Date.now().toString().slice(-5)}`);
    setGrnLines(po.lines.map(l => ({
      productId: l.productId,
      productName: l.productName,
      batchNo: `B-${Date.now().toString().slice(-4)}`,
      mfgDate: '2026-04-01',
      expiryDate: '2028-03-31',
      orderedQty: l.orderQty,
      receivedQty: l.orderQty,
      damagedQty: 0,
      acceptedQty: l.orderQty,
      mrpPaise: Math.round(l.ratePaise * 1.5),
      ptrPaise: Math.round(l.ratePaise * 1.15),
      ptsPaise: l.ratePaise
    })));
    setShowGRNModal(true);
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    const supplierId = poSupplierId || suppliers[0]?._id;
    if (!supplierId) return;
    setCreatingPO(true);
    try {
      const lines = poLines.map(l => {
        const prod = products.find(p => p._id === l.productId) || products[0];
        return {
          productId: prod._id,
          productName: prod.name,
          sku: prod.sku,
          packSize: prod.packSize,
          orderQty: Number(l.orderQty),
          ratePaise: Math.round(Number(l.rateRupees) * 100),
          gstRate: prod.gstRate
        };
      });
      await api.createPurchaseOrder({ supplierId, lines, notes: poNotes });
      setShowPOModal(false);
      setActiveTab('pos');
      onRefresh();
    } catch (err: any) {
      alert(`Create PO Error: ${err.message}`);
    } finally {
      setCreatingPO(false);
    }
  };

  const handlePostGRN = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO) return;

    setLoading(true);
    try {
      await api.createGRN({
        poId: selectedPO._id,
        supplierInvoiceNo: supplierInvNo,
        supplierInvoiceDate: new Date().toISOString(),
        coldChainVerified,
        lines: grnLines
      });
      setShowGRNModal(false);
      onRefresh();
    } catch (err: any) {
      alert(`GRN Post Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <PackagePlus className="w-6 h-6 text-blue-600" />
            Procurement, GRN & 3-Way Match
          </h2>
          <p className="text-xs text-slate-500">
            Goods Receipt Note with batch & expiry capture, damaged stock quarantine, and PO-GRN-Invoice matching
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs">
            <button
              onClick={() => setActiveTab('grns')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'grns' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Goods Receipt Notes (GRN)
            </button>
            <button
              onClick={() => setActiveTab('pos')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'pos' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Purchase Orders (PO)
            </button>
          </div>
          <button
            onClick={() => {
              if (!poSupplierId && suppliers[0]) setPoSupplierId(suppliers[0]._id);
              if (!poLines[0]?.productId && products[0]) {
                setPoLines([{ productId: products[0]._id, orderQty: 50, rateRupees: 120 }]);
              }
              setShowPOModal(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Purchase Order</span>
          </button>
        </div>
      </div>

      {activeTab === 'grns' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">GRN No</th>
                  <th className="py-3 px-4">PO Reference</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Supplier Invoice</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Batches Accepted</th>
                  <th className="py-3 px-4 text-center">3-Way Match</th>
                  <th className="py-3 px-4 text-center">Cold Chain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {grns.length > 0 ? (
                  grns.map((grn) => (
                    <tr key={grn._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{grn.grnNo}</td>
                      <td className="py-3 px-4 text-slate-700">{grn.poNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">{grn.supplierName}</td>
                      <td className="py-3 px-4 text-slate-700">{grn.supplierInvoiceNo}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {new Date(grn.receivedDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-sans">
                        <div className="space-y-1">
                          {grn.lines.map((l, i) => (
                            <div key={i} className="text-[11px] text-slate-700">
                              <span className="font-semibold text-slate-900">{l.acceptedQty}x</span> {l.productName}
                              <span className="ml-1 text-[10px] text-blue-600 font-mono">[{l.batchNo} Exp: {new Date(l.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })}]</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                          grn.threeWayMatchStatus === 'MATCHED'
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}>
                          {grn.threeWayMatchStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        {grn.coldChainVerified ? (
                          <span className="text-emerald-600 flex items-center justify-center gap-1 text-[11px]">
                            <Thermometer className="w-3.5 h-3.5" />
                            <span>2-8°C OK</span>
                          </span>
                        ) : (
                          <span className="text-slate-500">N/A</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                      No Goods Receipt Notes posted yet. Click on Purchase Orders tab to receive goods against approved POs.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">PO Number</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Order Date</th>
                  <th className="py-3 px-4">Lines & Items</th>
                  <th className="py-3 px-4 text-right">Taxable</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {purchaseOrders.length > 0 ? (
                  purchaseOrders.map((po) => (
                    <tr key={po._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{po.poNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">{po.supplierName}</td>
                      <td className="py-3 px-4 text-slate-700">
                        {new Date(po.orderDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-700">
                        {po.lines.map((l, i) => (
                          <div key={i}>{l.orderQty}x {l.productName}</div>
                        ))}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {formatINR(po.taxableAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        {formatINR(po.grandTotalPaise)}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 text-blue-600 border border-blue-200">
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-sans">
                        <button
                          onClick={() => handleSelectPOForGRN(po)}
                          className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow transition"
                        >
                          Receive GRN
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                      No Purchase Orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showPOModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base text-slate-900">Create Manufacturer Purchase Order (PO)</h3>
              <button onClick={() => setShowPOModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleCreatePO} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-500 block mb-1">Supplier / Manufacturer</label>
                <select
                  value={poSupplierId}
                  onChange={(e) => setPoSupplierId(e.target.value)}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                >
                  {suppliers.map(s => (
                    <option key={s._id} value={s._id}>{s.name} ({s.gstin})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-slate-700 font-semibold">Order Items</label>
                  <button
                    type="button"
                    onClick={() => setPoLines([...poLines, { productId: products[0]?._id || '', orderQty: 50, rateRupees: 100 }])}
                    className="text-blue-600 hover:text-blue-700 font-semibold"
                  >
                    + Add Line
                  </button>
                </div>
                {poLines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const next = [...poLines];
                        next[idx].productId = e.target.value;
                        setPoLines(next);
                      }}
                      className="flex-1 bg-white border border-slate-300 rounded-lg p-2 text-white"
                    >
                      {products.map(p => (
                        <option key={p._id} value={p._id}>{p.name} ({p.packSize})</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={line.orderQty}
                      onChange={(e) => {
                        const next = [...poLines];
                        next[idx].orderQty = parseInt(e.target.value, 10) || 1;
                        setPoLines(next);
                      }}
                      className="w-20 bg-white border border-slate-300 rounded-lg p-2 text-center text-white font-mono"
                      placeholder="Qty"
                    />
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={line.rateRupees}
                      onChange={(e) => {
                        const next = [...poLines];
                        next[idx].rateRupees = parseFloat(e.target.value) || 0;
                        setPoLines(next);
                      }}
                      className="w-24 bg-white border border-slate-300 rounded-lg p-2 text-right text-white font-mono"
                      placeholder="PTS ₹"
                    />
                    {poLines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPoLines(poLines.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-500 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div>
                <label className="text-slate-500 block mb-1">PO Notes</label>
                <input
                  type="text"
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  placeholder="e.g. Monthly replenishment stock"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setShowPOModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700">Cancel</button>
                <button type="submit" disabled={creatingPO} className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  {creatingPO ? 'Creating...' : 'Approve & Issue PO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGRNModal && selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl max-h-[92vh] flex flex-col my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <PackagePlus className="w-5 h-5 text-emerald-600" />
                  Goods Receipt Note (GRN) & 3-Way Match
                </h3>
                <p className="text-xs text-slate-500">
                  Receiving against PO: <strong className="text-blue-600 font-mono">{selectedPO.poNo}</strong> ({selectedPO.supplierName})
                </p>
              </div>
              <button
                onClick={() => setShowGRNModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePostGRN} className="space-y-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">Supplier Invoice / Challan No</label>
                  <input
                    type="text"
                    required
                    value={supplierInvNo}
                    onChange={(e) => setSupplierInvNo(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">Warehouse Storage Location</label>
                  <input
                    type="text"
                    disabled
                    value="XIPRA Depot - Station Road (Bin-A1 / Chiller)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-500"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={coldChainVerified}
                      onChange={(e) => setColdChainVerified(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-0 bg-slate-50 border-slate-300"
                    />
                    <span>Cold-Chain Transit Verified (2-8°C logger intact)</span>
                  </label>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <th className="p-2.5">Product</th>
                      <th className="p-2.5 w-28">Batch No</th>
                      <th className="p-2.5 w-28">Exp Date</th>
                      <th className="p-2.5 w-20 text-center">Ordered</th>
                      <th className="p-2.5 w-20 text-center">Accepted</th>
                      <th className="p-2.5 w-20 text-center">Damaged</th>
                      <th className="p-2.5 w-24 text-right">PTS (Cost)</th>
                      <th className="p-2.5 w-24 text-right">MRP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {grnLines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/60">
                        <td className="p-2.5 font-sans font-medium text-slate-900">{line.productName}</td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            required
                            value={line.batchNo}
                            onChange={(e) => {
                              const updated = [...grnLines];
                              updated[idx].batchNo = e.target.value;
                              setGrnLines(updated);
                            }}
                            className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-900 font-mono uppercase"
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="date"
                            required
                            value={line.expiryDate}
                            onChange={(e) => {
                              const updated = [...grnLines];
                              updated[idx].expiryDate = e.target.value;
                              setGrnLines(updated);
                            }}
                            className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-900 font-mono"
                          />
                        </td>
                        <td className="p-2.5 text-center text-slate-500">{line.orderedQty}</td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            value={line.acceptedQty}
                            onChange={(e) => {
                              const updated = [...grnLines];
                              updated[idx].acceptedQty = parseInt(e.target.value, 10) || 0;
                              setGrnLines(updated);
                            }}
                            className="w-16 bg-slate-50 border border-slate-300 rounded p-1 text-emerald-600 font-bold text-center"
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            value={line.damagedQty}
                            onChange={(e) => {
                              const updated = [...grnLines];
                              updated[idx].damagedQty = parseInt(e.target.value, 10) || 0;
                              setGrnLines(updated);
                            }}
                            className="w-16 bg-slate-50 border border-slate-300 rounded p-1 text-rose-600 font-bold text-center"
                          />
                        </td>
                        <td className="p-2.5 text-right font-bold text-slate-900">
                          {formatINR(line.ptsPaise)}
                        </td>
                        <td className="p-2.5 text-right font-bold text-slate-700">
                          {formatINR(line.mrpPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
                <span className="text-slate-500">
                  Posting GRN will write to <strong>Append-Only Stock Ledger</strong> and book double-entry purchase journal.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGRNModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow"
                  >
                    {loading ? 'Posting...' : 'Post GRN & Update Inventory'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
