import React, { useState } from 'react';
import { StockItem, StockLedgerEntry, ColdChainLog } from '../types';
import { formatINR, api } from '../services/api';
import {
  Boxes,
  History,
  Thermometer,
  ClipboardCheck,
  Search,
  Layers
} from 'lucide-react';

interface InventoryStockViewProps {
  stockItems: StockItem[];
  ledgerEntries: StockLedgerEntry[];
  coldChainLogs: ColdChainLog[];
  onRefresh: () => void;
}

export const InventoryStockView: React.FC<InventoryStockViewProps> = ({
  stockItems,
  ledgerEntries,
  coldChainLogs,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<'batches' | 'ledger' | 'cold-chain'>('batches');
  const [search, setSearch] = useState('');
  const [storageFilter, setStorageFilter] = useState('ALL');
  const [scheduleFilter, setScheduleFilter] = useState('ALL');

  const [newTemp, setNewTemp] = useState('4.5');
  const [tempNotes, setTempNotes] = useState('');
  const [submittingTemp, setSubmittingTemp] = useState(false);

  const [auditItem, setAuditItem] = useState<StockItem | null>(null);
  const [physicalCount, setPhysicalCount] = useState<number>(0);
  const [auditReason, setAuditReason] = useState('Routine monthly physical verification');

  const filteredStock = stockItems.filter(item => {
    if (storageFilter !== 'ALL' && item.storageClass !== storageFilter) return false;
    if (scheduleFilter !== 'ALL' && item.schedule !== scheduleFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        item.productName.toLowerCase().includes(s) ||
        item.batchNo.toLowerCase().includes(s) ||
        item.sku.toLowerCase().includes(s)
      );
    }
    return true;
  });

  const handleAddTempLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingTemp(true);
    try {
      await api.addColdChainLog({
        temperatureCelsius: parseFloat(newTemp),
        notes: tempNotes || 'Manual inspection log'
      });
      setTempNotes('');
      onRefresh();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSubmittingTemp(false);
    }
  };

  const handleApplyCycleCount = async () => {
    if (!auditItem) return;
    const variance = physicalCount - auditItem.onHand;
    try {
      const cc = await api.createCycleCount({
        lines: [{
          productId: auditItem.productId,
          productName: auditItem.productName,
          batchId: auditItem.batchId,
          batchNo: auditItem.batchNo,
          systemQty: auditItem.onHand,
          physicalQty: physicalCount,
          variance
        }]
      });
      await api.approveCycleCount(cc._id, auditReason);
      setAuditItem(null);
      onRefresh();
    } catch (err: any) {
      alert(`Cycle Count Error: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Boxes className="w-6 h-6 text-blue-600" />
            Batch Inventory & Stock Control
          </h2>
          <p className="text-xs text-slate-500">
            Append-only stock ledger, FEFO shelf surveillance, cold-chain temperature telemetry, and cycle audits
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs flex-wrap">
          <button
            onClick={() => setActiveTab('batches')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'batches' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Batch Stock ({stockItems.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'ledger' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Append-Only Ledger</span>
          </button>
          <button
            onClick={() => setActiveTab('cold-chain')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${
              activeTab === 'cold-chain' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Thermometer className="w-3.5 h-3.5 text-emerald-600" />
            <span>Cold-Chain (2-8°C)</span>
          </button>
        </div>
      </div>

      {activeTab === 'batches' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-500 ml-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Product Name, SKU, Batch No..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Storage:</span>
                <select
                  value={storageFilter}
                  onChange={(e) => setStorageFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Storage</option>
                  <option value="ROOM_TEMPERATURE">Room Temp (15-25°C)</option>
                  <option value="COLD_CHAIN">Cold Chain (2-8°C)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Schedule:</span>
                <select
                  value={scheduleFilter}
                  onChange={(e) => setScheduleFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="ALL">All Schedules</option>
                  <option value="SCHEDULE_H">Schedule H</option>
                  <option value="SCHEDULE_H1">Schedule H1</option>
                  <option value="NARCOTICS">Narcotics / Sched X</option>
                  <option value="NONE">OTC / General</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Product Details</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Storage Class</th>
                    <th className="py-3 px-4">Batch No</th>
                    <th className="py-3 px-4">Expiry Date</th>
                    <th className="py-3 px-4 text-center">Shelf Status</th>
                    <th className="py-3 px-4 text-center">On-Hand</th>
                    <th className="py-3 px-4 text-center">Reserved</th>
                    <th className="py-3 px-4 text-center">Available</th>
                    <th className="py-3 px-4 text-right">PTR (Cost)</th>
                    <th className="py-3 px-4 text-right">MRP</th>
                    <th className="py-3 px-4 text-right">Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono">
                  {filteredStock.map((item) => {
                    const isCold = item.storageClass === 'COLD_CHAIN';

                    return (
                      <tr key={item._id} className="hover:bg-blue-50/60">
                        <td className="py-3 px-4 font-sans font-medium text-slate-900">
                          <div className="font-bold">{item.productName}</div>
                          <div className="text-[10px] text-slate-500">{item.composition}</div>
                          <div className="text-[9px] text-slate-500 font-mono">{item.sku} • {item.manufacturer}</div>
                        </td>
                        <td className="py-3 px-4 font-sans">
                          {item.schedule && item.schedule !== 'NONE' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              {item.schedule}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">OTC</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-sans">
                          {isCold ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 w-max">
                              <Thermometer className="w-3 h-3 text-blue-600" />
                              <span>2-8°C Chiller</span>
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">Room Temp</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-bold text-blue-600">{item.batchNo}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {new Date(item.expiryDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3 px-4 text-center font-sans">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            item.daysToExpiry <= 30
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : item.daysToExpiry <= 60
                              ? 'bg-amber-50 text-amber-600 border-amber-200'
                              : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          }`}>
                            {item.daysToExpiry <= 0
                              ? 'EXPIRED'
                              : item.daysToExpiry <= 60
                              ? `${item.daysToExpiry}d (Push Scheme)`
                              : 'Healthy'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-900 text-sm">{item.onHand}</td>
                        <td className="py-3 px-4 text-center text-amber-600">{item.reserved}</td>
                        <td className="py-3 px-4 text-center font-bold text-emerald-600 text-sm">{item.available}</td>
                        <td className="py-3 px-4 text-right text-slate-700">{formatINR(item.ptrPaise)}</td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">{formatINR(item.mrpPaise)}</td>
                        <td className="py-3 px-4 text-right font-sans">
                          <button
                            onClick={() => {
                              setAuditItem(item);
                              setPhysicalCount(item.onHand);
                            }}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold border border-slate-300 transition"
                          >
                            Cycle Count
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600" />
                Immutable Stock Ledger (Single Source of Truth)
              </h3>
              <p className="text-[11px] text-slate-500">
                Stock is never edited in place. Every transaction appends a record with verified balance after.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600 font-mono text-[11px] border border-blue-200">
              {ledgerEntries.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Batch No</th>
                  <th className="py-3 px-4">Transaction Type</th>
                  <th className="py-3 px-4">Reference Doc</th>
                  <th className="py-3 px-4 text-center">Qty Change</th>
                  <th className="py-3 px-4 text-center">Balance After</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {ledgerEntries.map((e) => (
                  <tr key={e._id} className="hover:bg-blue-50/60">
                    <td className="py-2.5 px-4 text-slate-500 text-[11px]">
                      {new Date(e.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-900">{e.productId?.name || 'Pharma Product'}</td>
                    <td className="py-2.5 px-4 font-bold text-blue-600">{e.batchNo}</td>
                    <td className="py-2.5 px-4 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        e.qtyChange > 0
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          : 'bg-amber-50 text-amber-600 border border-amber-200'
                      }`}>
                        {e.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 font-mono">{e.refDocNo || e.refType}</td>
                    <td className={`py-2.5 px-4 text-center font-bold text-sm ${
                      e.qtyChange > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {e.qtyChange > 0 ? `+${e.qtyChange}` : e.qtyChange}
                    </td>
                    <td className="py-2.5 px-4 text-center font-bold text-slate-900 text-sm bg-slate-50">
                      {e.balanceAfter}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-500 text-[11px] truncate max-w-xs">{e.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'cold-chain' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                    <Thermometer className="w-5 h-5 text-emerald-600" />
                    Chiller Ch-01 Temperature Telemetry
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mandatory cold-chain surveillance for Lantus Insulin, Vaccines and Biologics (2-8°C)
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 font-mono font-black text-xl">
                  4.2°C
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <th className="p-2.5">Date / Time</th>
                      <th className="p-2.5">Equipment</th>
                      <th className="p-2.5 text-center">Temp (°C)</th>
                      <th className="p-2.5 text-center">Status</th>
                      <th className="p-2.5">Logged By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {coldChainLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-blue-50/60">
                        <td className="p-2.5 text-slate-700">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                        <td className="p-2.5 font-sans text-slate-900">{log.equipmentName}</td>
                        <td className="p-2.5 text-center font-bold text-emerald-600 text-sm">
                          {log.temperatureCelsius}°C
                        </td>
                        <td className="p-2.5 text-center font-sans">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                            {log.status}
                          </span>
                        </td>
                        <td className="p-2.5 font-sans text-slate-500">{log.loggedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit">
              <h4 className="font-bold text-sm text-slate-900 mb-1">Log Temperature Probe</h4>
              <p className="text-xs text-slate-500 mb-4">Manual shift check by warehouse staff</p>

              <form onSubmit={handleAddTempLog} className="space-y-3 text-xs">
                <div>
                  <label className="text-slate-500 block mb-1">Temperature (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newTemp}
                    onChange={(e) => setNewTemp(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block mb-1">Inspector Notes</label>
                  <input
                    type="text"
                    value={tempNotes}
                    onChange={(e) => setTempNotes(e.target.value)}
                    placeholder="e.g. Probe calibrated, power backup active"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingTemp}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow"
                >
                  {submittingTemp ? 'Logging...' : 'Save Temperature Record'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {auditItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-blue-600" />
              Cycle Count Stock Audit
            </h3>
            <p className="text-xs text-slate-700 mb-3">
              Physical count verification for <strong className="text-slate-900">{auditItem.productName}</strong> (Batch: {auditItem.batchNo})
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">System Stock:</span>
                <span className="text-slate-900 font-bold text-sm">{auditItem.onHand} units</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Variance:</span>
                <span className={`font-bold text-sm ${
                  physicalCount - auditItem.onHand === 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}>
                  {physicalCount - auditItem.onHand > 0 ? `+${physicalCount - auditItem.onHand}` : physicalCount - auditItem.onHand} units
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-4 text-xs">
              <div>
                <label className="text-slate-700 block mb-1 font-semibold">Physical Counted Quantity:</label>
                <input
                  type="number"
                  min="0"
                  value={physicalCount}
                  onChange={(e) => setPhysicalCount(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono font-bold text-sm"
                />
              </div>
              <div>
                <label className="text-slate-700 block mb-1 font-semibold">Audit Justification Reason:</label>
                <input
                  type="text"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setAuditItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyCycleCount}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow"
              >
                Post Adjustment & Reconcile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
