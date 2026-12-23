import React from 'react';
import { DashboardSummary } from '../types';
import { formatINR } from '../services/api';
import {
  TrendingUp,
  AlertOctagon,
  Clock,
  Boxes,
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
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white shadow-sm">
        <h2 className="text-xl font-bold tracking-tight">
          XIPRA Pharma, Pipariya — Daily Business Summary
        </h2>
        <p className="text-sm text-blue-100 mt-1">
          Check today's billing, closing stock, party udhar (receivables), and near-expiry medicines.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Today's Billing</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatINR(summary?.todaySalesPaise || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            This Month: <span className="text-emerald-600 font-semibold">{formatINR(summary?.monthSalesPaise || 0)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Closing Stock Value</span>
            <Boxes className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatINR(summary?.inventoryValuePaise || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            Station Road Godown
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Market Udhar (Due)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatINR(summary?.totalReceivablesPaise || 0)}
          </div>
          <button
            onClick={() => onNavigate('finance')}
            className="text-xs text-blue-600 hover:underline mt-1.5 font-medium"
          >
            Check Party Ageing →
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Near-Expiry Stock</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600">
            {summary?.expiringBatchesCount || 0} Batches
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            Expiring in next 60 days
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Near-Expiry Medicines (Clear Early)
              </h3>
              <p className="text-xs text-slate-500">
                Sell on priority with scheme or return to company before expiry
              </p>
            </div>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-xs text-blue-600 hover:underline font-semibold flex items-center gap-1"
            >
              <span>View Stock</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2 px-3">Medicine</th>
                  <th className="py-2 px-3">Batch</th>
                  <th className="py-2 px-3">Expiry</th>
                  <th className="py-2 px-3">Qty Left</th>
                  <th className="py-2 px-3">Days Left</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {nearExpiryItems && nearExpiryItems.length > 0 ? (
                  nearExpiryItems.slice(0, 5).map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        {item.product?.name || 'Medicine'}
                      </td>
                      <td className="py-2.5 px-3 text-blue-600 font-bold">{item.batch?.batchNo}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {new Date(item.batch?.expiryDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 font-bold">{item.onHand}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          item.daysToExpiry <= 30
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {item.daysToExpiry}d
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-sans">
                        <button
                          onClick={() => onNavigate('sales')}
                          className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition text-[11px] font-semibold"
                        >
                          Make Bill
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500 font-sans">
                      No near-expiry batches right now.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-emerald-600" />
                Cold-Chain Fridge
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                OK
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Chiller Ch-01:</span>
                <span className="font-mono font-bold text-emerald-600">4.2°C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Safe Range:</span>
                <span className="font-mono text-slate-700">2°C – 8°C</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
            <h4 className="text-xs font-bold text-slate-700 mb-2">Quick Actions</h4>
            <button
              onClick={() => onNavigate('sales')}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-semibold border border-slate-200 transition"
            >
              <span>New Party Bill / Order</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={() => onNavigate('purchase')}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-semibold border border-slate-200 transition"
            >
              <span>Enter Purchase / GRN</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={onOpenScanner}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-semibold border border-slate-200 transition"
            >
              <span>Scan Batch Barcode</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
            <button
              onClick={() => onNavigate('finance')}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-semibold border border-slate-200 transition"
            >
              <span>Enter Payment Received</span>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>
          </div>
        </div>
      </div>

      {demandForecast.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Reorder Suggestions</h3>
              <p className="text-xs text-slate-500">Items running low based on stock cover</p>
            </div>
            <button
              onClick={() => onNavigate('purchase')}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              Raise PO →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {demandForecast.slice(0, 4).map((f) => (
              <div key={f.productId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 truncate">{f.productName}</div>
                <div className="text-[11px] text-slate-500 font-mono">Stock: {f.currentOnHand}</div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-600">Cover: <strong className={f.needsImmediateOrder ? 'text-rose-600' : 'text-emerald-600'}>{f.daysOfCover}d</strong></span>
                  {f.suggestedPOQty > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-mono font-bold text-[10px]">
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
