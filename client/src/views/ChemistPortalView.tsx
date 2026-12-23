import React, { useState } from 'react';
import { Product, StockItem, Customer, Invoice } from '../types';
import { formatINR, api } from '../services/api';
import { FileText, CreditCard, QrCode } from 'lucide-react';

interface ChemistPortalViewProps {
  customer: Customer | null;
  products: Product[];
  stockItems: StockItem[];
  invoices: Invoice[];
  onOrderPlaced: () => void;
  onViewInvoice: (inv: Invoice) => void;
}

export const ChemistPortalView: React.FC<ChemistPortalViewProps> = ({
  customer,
  products,
  stockItems,
  invoices,
  onOrderPlaced,
  onViewInvoice
}) => {
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  const [placingOrder, setPlacingOrder] = useState(false);
  const [showUPISimulator, setShowUPISimulator] = useState(false);

  const chemistInvoices = invoices.filter(inv =>
    customer && (
      (typeof inv.customerId === 'object' && inv.customerId?._id === customer._id) ||
      inv.customerId === customer._id ||
      inv.customerName === customer.name
    )
  );

  const handleUpdateQty = (productId: string, qty: number) => {
    setCart({
      ...cart,
      [productId]: Math.max(0, qty)
    });
  };

  const cartItems = Object.entries(cart).filter(([_, qty]) => qty > 0);
  const cartTotalPaise = cartItems.reduce((sum, [pId, qty]) => {
    const stock = stockItems.find(s => s.productId === pId);
    const rate = stock?.ptrPaise || 10000;
    return sum + (rate * qty);
  }, 0);

  const handlePlaceOrder = async () => {
    if (!customer || cartItems.length === 0) return;

    setPlacingOrder(true);
    try {
      await api.createOrder({
        customerId: customer._id,
        items: cartItems.map(([productId, qty]) => ({
          productId,
          qty,
          discountPercent: 0
        })),
        notes: 'Placed via Chemist Online Self-Service Portal'
      });

      setCart({});
      onOrderPlaced();
      alert('Order placed successfully! FEFO batch reservation completed.');
    } catch (err: any) {
      alert(`Order error: ${err.message}`);
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 border border-blue-700 rounded-2xl p-6 shadow-xl flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white font-bold text-xs border border-white/25">
              Chemist Self-Service Portal
            </span>
            <span className="text-xs text-blue-100">Pipariya, Dist. Narmadapuram</span>
          </div>
          <h2 className="text-2xl font-black text-white">{customer?.name || 'Pipariya Medicos'}</h2>
          <div className="text-xs text-blue-100 mt-1 flex flex-wrap gap-4 font-mono">
            <span>D.L. No: <strong className="text-white">{customer?.drugLicenceNo || 'MP/HOS/20B/2019/1124'}</strong></span>
            <span>Credit Limit: <strong className="text-white">{formatINR(customer?.creditLimitPaise || 25000000)}</strong></span>
            <span>Current Outstanding: <strong className="text-amber-200">{formatINR(customer?.outstandingPaise || 0)}</strong></span>
          </div>
        </div>

        <button
          onClick={() => setShowUPISimulator(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition"
        >
          <CreditCard className="w-4 h-4" />
          <span>Pay Outstanding via UPI</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Order Medicines Online</h3>
                <p className="text-xs text-slate-500">Live warehouse available stock at wholesale Retailer Rate (PTR)</p>
              </div>
              <span className="text-xs text-slate-500">
                Cart Items: <strong className="text-slate-900">{cartItems.length}</strong>
              </span>
            </div>

            <div className="space-y-3">
              {products.map((p) => {
                const stock = stockItems.find(s => s.productId === p._id);
                const available = stock?.available || 0;
                const ptr = stock?.ptrPaise || 10000;
                const mrp = stock?.mrpPaise || 12000;
                const currentQty = cart[p._id] || 0;

                return (
                  <div key={p._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap justify-between items-center gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                        {p.schedule !== 'NONE' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {p.schedule}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{p.composition} ({p.packSize})</div>
                      <div className="text-[11px] font-mono mt-1 text-slate-700">
                        PTR: <strong className="text-slate-900">{formatINR(ptr)}</strong> • MRP: {formatINR(mrp)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className={`font-mono font-bold text-xs ${available > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {available > 0 ? `${available} In Stock` : 'Out of Stock'}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">FEFO Ready</span>
                      </div>

                      <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(p._id, currentQty - 5)}
                          disabled={currentQty <= 0}
                          className="w-6 h-6 rounded bg-slate-100 text-white font-bold text-xs disabled:opacity-30"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-mono font-bold text-slate-900 text-xs">
                          {currentQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(p._id, currentQty + 5)}
                          disabled={available <= currentQty}
                          className="w-6 h-6 rounded bg-slate-100 text-white font-bold text-xs disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {cartItems.length > 0 && (
              <div className="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-200 flex justify-between items-center">
                <div>
                  <span className="text-xs text-blue-700">Estimated Total (excl. GST):</span>
                  <div className="text-xl font-bold font-mono text-slate-900">{formatINR(cartTotalPaise)}</div>
                </div>
                <button
                  onClick={handlePlaceOrder}
                  disabled={placingOrder}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg transition"
                >
                  {placingOrder ? 'Submitting...' : 'Submit Wholesale Order'}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm h-fit space-y-4">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            Your Tax Invoices & Statements
          </h3>

          <div className="space-y-2.5 text-xs">
            {chemistInvoices.map((inv) => (
              <div key={inv._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold text-blue-600">{inv.invoiceNo}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                    {inv.status}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500 font-mono">
                  <span>Date: {new Date(inv.date).toLocaleDateString('en-IN')}</span>
                  <span className="font-bold text-slate-900">{formatINR(inv.grandTotalPaise)}</span>
                </div>
                <button
                  onClick={() => onViewInvoice(inv)}
                  className="w-full mt-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-blue-700 text-[11px] font-semibold transition"
                >
                  View / Download Tax Invoice
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showUPISimulator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center space-y-4">
            <h3 className="text-base font-bold text-slate-900">Scan & Pay via UPI</h3>
            <p className="text-xs text-slate-500">
              Pay to: <strong>xiprapharma@hdfcbank</strong>
            </p>

            <div className="w-48 h-48 mx-auto bg-slate-100 rounded-xl border border-slate-300 flex items-center justify-center shadow-inner">
              <QrCode className="w-36 h-36 text-slate-800" />
            </div>

            <p className="text-xs text-slate-600 font-mono">
              Outstanding Amount: <strong>{formatINR(customer?.outstandingPaise || 0)}</strong>
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setShowUPISimulator(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowUPISimulator(false);
                  alert('Simulated UPI confirmation received! Accounts will reconcile receipt.');
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow"
              >
                Simulate Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
