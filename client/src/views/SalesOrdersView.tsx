import React, { useState, useEffect } from 'react';
import { SalesOrder, Customer, Product, Invoice } from '../types';
import { formatINR, api } from '../services/api';
import { downloadCSV } from '../utils/csv';
import {
  ShoppingCart,
  Plus,
  CheckCircle,
  FileText,
  AlertCircle,
  ShieldAlert,
  Search,
  Filter,
  Trash2,
  Download
} from 'lucide-react';

interface SalesOrdersViewProps {
  orders: SalesOrder[];
  invoices?: Invoice[];
  customers: Customer[];
  products: Product[];
  onOrderCreated: () => void;
  onViewInvoice: (invoice: Invoice) => void;
  userRole?: string;
}

export const SalesOrdersView: React.FC<SalesOrdersViewProps> = ({
  orders,
  invoices = [],
  customers,
  products,
  onOrderCreated,
  onViewInvoice
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'invoices'>('orders');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [orderLines, setOrderLines] = useState<Array<{ productId: string; qty: number; discountPercent: number }>>([
    { productId: products[0]?._id || '', qty: 10, discountPercent: 0 }
  ]);
  const [orderNotes, setOrderNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);
  const [approvalReason, setApprovalReason] = useState('Approved by Director on business relationship override');

  useEffect(() => {
    if (products.length > 0 && orderLines.length === 1 && !orderLines[0].productId) {
      setOrderLines([{ productId: products[0]._id, qty: 10, discountPercent: 0 }]);
    }
  }, [products]);

  const addLine = () => {
    setOrderLines([...orderLines, { productId: products[0]?._id || '', qty: 10, discountPercent: 0 }]);
  };

  const removeLine = (idx: number) => {
    if (orderLines.length > 1) {
      setOrderLines(orderLines.filter((_, i) => i !== idx));
    }
  };

  const updateLine = (idx: number, field: string, val: any) => {
    const updated = [...orderLines];
    (updated[idx] as any)[field] = val;
    setOrderLines(updated);
  };

  const containsScheduledDrugs = orderLines.some(line => {
    const p = products.find(prod => prod._id === line.productId);
    return p && p.schedule && p.schedule !== 'NONE';
  });

  const isLicenceExpired = selectedCustomer
    ? new Date(selectedCustomer.licenceExpiry) < new Date()
    : false;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) {
      setErrorMsg('Please select a customer (chemist or hospital).');
      return;
    }

    if (containsScheduledDrugs && isLicenceExpired) {
      setErrorMsg(`Compliance Block: Customer drug licence [${selectedCustomer.drugLicenceNo}] is EXPIRED! Cannot sell Schedule H/H1 drugs.`);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      await api.createOrder({
        customerId: selectedCustomer._id,
        items: orderLines.map(l => ({
          productId: l.productId,
          qty: Number(l.qty),
          discountPercent: Number(l.discountPercent)
        })),
        notes: orderNotes
      });
      setShowCreateModal(false);
      setSelectedCustomer(null);
      setOrderLines([{ productId: products[0]?._id || '', qty: 10, discountPercent: 0 }]);
      onOrderCreated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveOrder = async (orderId: string) => {
    try {
      await api.approveOrder(orderId, approvalReason);
      setApprovingOrderId(null);
      onOrderCreated();
    } catch (err: any) {
      alert(`Approval error: ${err.message}`);
    }
  };

  const handleGenerateInvoice = async (orderId: string) => {
    try {
      const invoice = await api.generateInvoice(orderId);
      onOrderCreated();
      onViewInvoice(invoice);
    } catch (err: any) {
      alert(`Invoice generation error: ${err.message}`);
    }
  };

  const filteredOrders = orders.filter(o => {
    if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return o.orderNo.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-600" />
            Sales Orders & FEFO Allocation
          </h2>
          <p className="text-xs text-slate-500">
            Automated First-Expiry-First-Out batch reservation, drug licence compliance & credit control
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs">
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'orders' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sales Orders ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                activeTab === 'invoices' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              GST Invoices ({invoices.length})
            </button>
          </div>

          {activeTab === 'invoices' && invoices.length > 0 && (
            <button
              onClick={() =>
                downloadCSV(
                  `xipra-gst-invoices-${new Date().toISOString().slice(0, 10)}`,
                  ['Invoice No', 'Date', 'Customer', 'GSTIN', 'Taxable (INR)', 'Tax (INR)', 'Grand Total (INR)', 'Status'],
                  invoices.map((inv) => [
                    inv.invoiceNo,
                    new Date(inv.date).toLocaleDateString('en-IN'),
                    inv.customerName,
                    inv.customerGSTIN || 'URP',
                    (inv.taxableAmountPaise / 100).toFixed(2),
                    (inv.totalTaxPaise / 100).toFixed(2),
                    (inv.grandTotalPaise / 100).toFixed(2),
                    inv.status
                  ])
                )
              }
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-blue-700 border border-slate-300 text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Sales Order (FEFO)</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 ml-2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order No or Chemist Name..."
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <span className="text-slate-500 font-medium">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Orders</option>
            <option value="PENDING_APPROVAL">Pending Approval (Credit Held)</option>
            <option value="CONFIRMED">Confirmed (Reserved)</option>
            <option value="INVOICED">Invoiced (Tax Inv)</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="DELIVERED">Delivered</option>
          </select>
        </div>
      </div>

      {activeTab === 'invoices' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Chemist / Hospital</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Taxable</th>
                  <th className="py-3 px-4 text-right">GST</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                {invoices.length > 0 ? (
                  invoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{inv.invoiceNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">
                        {inv.customerName}
                        <div className="text-[10px] text-slate-500 font-mono">DL: {inv.customerLicenceNo}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{new Date(inv.date).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-slate-700">{new Date(inv.dueDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-right text-slate-700">{formatINR(inv.taxableAmountPaise)}</td>
                      <td className="py-3 px-4 text-right text-slate-700">{formatINR(inv.totalTaxPaise)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatINR(inv.grandTotalPaise)}</td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-sans">
                        <button
                          onClick={() => onViewInvoice(inv)}
                          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3" />
                          <span>View / Print</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500 font-sans">
                      No GST invoices generated yet.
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
                <th className="py-3 px-4">Order No</th>
                <th className="py-3 px-4">Chemist / Hospital</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Items / Allocations</th>
                <th className="py-3 px-4 text-right">Taxable</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => {
                  const isPending = order.status === 'PENDING_APPROVAL';
                  const isConfirmed = order.status === 'CONFIRMED' || order.status === 'PICKED';
                  const isInvoiced = order.status === 'INVOICED' || order.status === 'DISPATCHED' || order.status === 'DELIVERED';

                  return (
                    <tr key={order._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 text-blue-600 font-bold">{order.orderNo}</td>
                      <td className="py-3 px-4 font-sans font-medium text-slate-900">
                        {order.customerName}
                        <div className="text-[10px] text-slate-500 font-mono">Route: {order.deliveryRoute || 'Pipariya Town'}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {new Date(order.orderDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-sans">
                        <div className="space-y-1">
                          {order.lines.map((l, idx) => (
                            <div key={idx} className="text-[11px] text-slate-700">
                              <span className="font-semibold text-slate-900">{l.qty}x</span> {l.productName}
                              {l.bonusQty > 0 && (
                                <span className="ml-1 text-[10px] text-emerald-600 font-bold">
                                  (+{l.bonusQty} Free)
                                </span>
                              )}
                              <div className="text-[10px] text-slate-500 font-mono">
                                FEFO Batches: {l.allocations?.map(a => `${a.batchNo} (${a.qty})`).join(', ') || 'Auto'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700">
                        {formatINR(order.taxableAmountPaise)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 text-sm">
                        {formatINR(order.grandTotalPaise)}
                      </td>
                      <td className="py-3 px-4 text-center font-sans">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${
                          isPending
                            ? 'bg-amber-50 text-amber-600 border-amber-200'
                            : isConfirmed
                            ? 'bg-blue-50 text-blue-600 border-blue-200'
                            : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        }`}>
                          {order.status.replace('_', ' ')}
                        </span>
                        {order.approvalReason && (
                          <div className="text-[9px] text-amber-600 mt-1 max-w-[140px] truncate mx-auto" title={order.approvalReason}>
                            {order.approvalReason}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-sans space-x-1.5">
                        {isPending && (
                          <button
                            onClick={() => setApprovingOrderId(order._id)}
                            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold shadow transition"
                          >
                            Approve Override
                          </button>
                        )}
                        {isConfirmed && (
                          <button
                            onClick={() => handleGenerateInvoice(order._id)}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow transition inline-flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Issue GST Invoice</span>
                          </button>
                        )}
                        {isInvoiced && (
                          <span className="text-[11px] text-emerald-600 font-semibold inline-flex items-center gap-1 justify-end">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Invoiced</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 font-sans">
                    No sales orders found matching criteria. Click "New Sales Order (FEFO)" to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {approvingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              Manager Credit Override Approval
            </h3>
            <p className="text-xs text-slate-700 mb-4">
              This order was placed on hold because the chemist's projected outstanding exceeds their approved credit limit or ageing policy.
            </p>
            <div className="mb-4">
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Approval Justification / Reason:</label>
              <textarea
                value={approvalReason}
                onChange={(e) => setApprovalReason(e.target.value)}
                rows={3}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setApprovingOrderId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApproveOrder(approvingOrderId)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold transition shadow"
              >
                Confirm Override & Release Order
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[92vh] flex flex-col my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-600">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Create Sales Order (FEFO Engine)</h3>
                  <p className="text-xs text-slate-500">Automatic earliest-expiry reservation & Indian GST calculation</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateOrder} className="space-y-4 overflow-y-auto pr-1">
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 block">
                  Select Customer (Chemist / Hospital in MP)
                </label>
                <select
                  value={selectedCustomer?._id || ''}
                  onChange={(e) => {
                    const c = customers.find(cust => cust._id === e.target.value) || null;
                    setSelectedCustomer(c);
                  }}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Choose Chemist / Hospital --</option>
                  {customers.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.type}) • DL: {c.drugLicenceNo}
                    </option>
                  ))}
                </select>
              </div>

              {selectedCustomer && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Drug Licence</span>
                    <span className="font-mono text-slate-800 font-semibold">{selectedCustomer.drugLicenceNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Licence Expiry</span>
                    <span className={`font-mono font-bold ${
                      isLicenceExpired ? 'text-rose-600' : 'text-emerald-600'
                    }`}>
                      {new Date(selectedCustomer.licenceExpiry).toLocaleDateString('en-IN')}
                      {isLicenceExpired && ' (EXPIRED!)'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Credit Limit</span>
                    <span className="font-mono font-bold text-slate-900">{formatINR(selectedCustomer.creditLimitPaise)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Current Outstanding</span>
                    <span className="font-mono font-bold text-amber-600">{formatINR(selectedCustomer.outstandingPaise)}</span>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Order Line Items & Trade Schemes
                  </label>
                  <button
                    type="button"
                    onClick={addLine}
                    className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {orderLines.map((line, idx) => {
                    const prod = products.find(p => p._id === line.productId);
                    return (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-3 text-xs">
                        <div className="flex-1 min-w-[200px]">
                          <select
                            value={line.productId}
                            onChange={(e) => updateLine(idx, 'productId', e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-blue-500"
                          >
                            {products.map(p => (
                              <option key={p._id} value={p._id}>
                                {p.name} ({p.packSize}) • {p.schedule !== 'NONE' ? `[${p.schedule}]` : 'OTC'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-24">
                          <label className="text-[10px] text-slate-500 block">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            value={line.qty}
                            onChange={(e) => updateLine(idx, 'qty', parseInt(e.target.value, 10) || 1)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-white text-xs text-center font-bold"
                          />
                        </div>

                        <div className="w-24">
                          <label className="text-[10px] text-slate-500 block">Disc %</label>
                          <input
                            type="number"
                            min="0"
                            max="50"
                            value={line.discountPercent}
                            onChange={(e) => updateLine(idx, 'discountPercent', parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border border-slate-300 rounded-lg p-1.5 text-white text-xs text-center"
                          />
                        </div>

                        {prod && (
                          <div className="text-[11px] text-slate-500 min-w-[120px]">
                            <div>GST: <strong>{prod.gstRate}%</strong></div>
                            <div>Storage: <strong>{prod.storageClass}</strong></div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 transition"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 mb-1 block">Order Notes / Delivery Instructions</label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="e.g. Deliver before 2 PM, ensure cold-chain ice packs for insulin"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
                <span className="text-slate-500">
                  Batches will be allocated automatically via <strong>FEFO</strong> (Earliest Expiry).
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg transition disabled:opacity-50"
                  >
                    {loading ? 'Processing FEFO...' : 'Confirm & Reserve Stock'}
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
