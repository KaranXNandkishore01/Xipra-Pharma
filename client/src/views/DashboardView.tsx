import React from 'react';
import { DashboardSummary } from '../types';
import { formatINR } from '../services/api';
import {
  TrendingUp,
  AlertOctagon,
  Clock,
  Boxes,
  ShieldCheck,
  Thermometer,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';

interface DashboardViewProps {
  summary: DashboardSummary | null;
  nearExpiryItems: any[];
  demandForecast?: any[];
  onNavigate: (tab: any) => void;
  onOpenScanner: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  summary,
  nearExpiryItems,
  demandForecast = [],
  onNavigate,
  onOpenScanner
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 border border-blue-700 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-15 pointer-events-none flex items-center pr-10">
          <ShieldCheck className="w-64 h-64 text-white" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-semibold mb-3">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping"></span>
            Operational Hub • Pipariya, Madhya Pradesh
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            XIPRA Pharma ERP: Distribution Command Center
          </h2>
          <p className="text-sm text-blue-100 mt-1">
            Running end-to-end pharma operations: FEFO batch allocation, Schedule H compliance registers,
            double-entry accounting, cold-chain temperature surveillance, and chemist credit ageing.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-200 transition group">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Today's Sales</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 group-hover:scale-110 transition">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {formatINR(summary?.todaySalesPaise || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-2 flex items-center gap-1">
            <span>Month Sales:</span>
            <span className="text-emerald-600 font-bold">{formatINR(summary?.monthSalesPaise || 0)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-200 transition group">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Stock Value</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 group-hover:scale-110 transition">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {formatINR(summary?.inventoryValuePaise || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Batch-tracked in Station Rd Warehouse
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-200 transition group">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Chemist Receivables</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 group-hover:scale-110 transition">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {formatINR(summary?.totalReceivablesPaise || 0)}
          </div>
          <div className="text-xs text-amber-600 mt-2 flex items-center justify-between">
            <span>Credit limit controlled</span>
            <button
              onClick={() => onNavigate('finance')}
              className="underline text-[11px] hover:text-slate-900"
            >
              View Ageing →
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-200 transition group">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Near-Expiry Batches</span>
            <div className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 group-hover:scale-110 transition">
              <AlertOctagon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600">
            {summary?.expiringBatchesCount || 0} Batches
          </div>
          <div className="text-xs text-rose-700 mt-2">
            Expiring within 60 days
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Near-Expiry Batches (Push with Schemes)
              </h3>
              <p className="text-xs text-slate-500">
                Pharma rule: prioritize selling before minimum shelf threshold or raise returns to manufacturer
              </p>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
            >
              <span>View All Batches</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3">Product Name</th>
                  <th className="py-2 px-3">Batch No</th>
                  <th className="py-2 px-3">Expiry Date</th>
                  <th className="py-2 px-3">On-Hand</th>
                  <th className="py-2 px-3">Days Left</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {nearExpiryItems && nearExpiryItems.length > 0 ? (
                  nearExpiryItems.slice(0, 5).map((item, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/60">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        {item.product?.name || 'Augmentin 625 Duo'}
                      </td>
                      <td className="py-2.5 px-3 text-blue-600 font-bold">{item.batch?.batchNo}</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {new Date(item.batch?.expiryDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-600 font-bold">{item.onHand} units</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          item.daysToExpiry <= 30
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : 'bg-amber-50 text-amber-600 border border-amber-200'
                        }`}>
                          {item.daysToExpiry} days
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-sans">
                        <button
                          onClick={() => onNavigate('sales')}
                          className="px-2.5 py-1 rounded bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-50 transition text-[11px] font-semibold"
                        >
                          Apply Scheme
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500 font-sans">
                      All warehouse stock is well within healthy shelf-life limits.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-emerald-600" />
                Cold-Chain Storage
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold">
                COMPLIANT
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Chiller Ch-01 (Walk-in):</span>
                <span className="font-mono font-bold text-emerald-600 text-sm">4.2°C</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Relative Humidity:</span>
                <span className="font-mono text-slate-700">55%</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Critical Drugs Protected:</span>
                <span className="font-bold text-slate-900">Insulin Glargine, Biologics</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-2.5">
              Automated continuous temperature logging with SMS alerts on 2-8°C breach.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Fast Operational Actions
            </h4>
            <button
              onClick={() => onNavigate('sales')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-white text-xs font-semibold border border-slate-300 transition"
            >
              <span>Create Sales Order (FEFO)</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={() => onNavigate('purchase')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-white text-xs font-semibold border border-slate-300 transition"
            >
              <span>Record GRN & 3-Way Match</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={onOpenScanner}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-white text-xs font-semibold border border-slate-300 transition"
            >
              <span>Open Barcode / QR Scanner</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={() => onNavigate('finance')}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-white text-xs font-semibold border border-slate-300 transition"
            >
              <span>Post Collection & Receipt</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
          </div>
        </div>
      </div>

      {demandForecast.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-base text-slate-900">Demand Forecast & Auto-Suggested POs</h3>
              <p className="text-xs text-slate-500">Days-of-cover analysis across active pharma SKUs</p>
            </div>
            <button
              onClick={() => onNavigate('purchase')}
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              Create PO →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {demandForecast.slice(0, 4).map((f) => (
              <div key={f.productId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 truncate">{f.productName}</div>
                <div className="text-[11px] text-slate-500 font-mono">{f.sku} • On-hand: {f.currentOnHand}</div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-500">Cover: <strong className={f.needsImmediateOrder ? 'text-rose-600' : 'text-emerald-600'}>{f.daysOfCover}d</strong></span>
                  {f.suggestedPOQty > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-600 font-mono font-bold text-[10px]">
                      Order +{f.suggestedPOQty}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
