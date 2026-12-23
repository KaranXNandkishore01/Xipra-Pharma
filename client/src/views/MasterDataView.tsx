import React, { useState } from 'react';
import { Product, Customer, Supplier } from '../types';
import { formatINR, api } from '../services/api';
import { Database, Plus, Building2, Pill, Users, Tag } from 'lucide-react';

interface MasterDataViewProps {
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  schemes: any[];
  onRefresh: () => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  products,
  customers,
  suppliers,
  schemes,
  onRefresh
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'customers' | 'suppliers' | 'schemes'>('products');
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);

  const [prodForm, setProdForm] = useState({
    sku: '',
    name: '',
    composition: '',
    manufacturer: '',
    hsn: '3004',
    gstRate: 12,
    schedule: 'SCHEDULE_H',
    packSize: '10x10 Tablets',
    storageClass: 'ROOM_TEMPERATURE',
    reorderLevel: 50
  });

  const [custForm, setCustForm] = useState({
    code: '',
    name: '',
    type: 'CHEMIST',
    gstin: '',
    drugLicenceNo: '',
    licenceExpiry: '2028-12-31',
    creditLimitRupees: 150000,
    creditDays: 21,
    phone: '',
    address: '',
    routeId: 'Route 1: Pipariya Town'
  });

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createProduct(prodForm);
      setShowProductModal(false);
      onRefresh();
    } catch (err: any) {
      alert(`Error creating product: ${err.message}`);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createCustomer({
        ...custForm,
        creditLimitPaise: Math.round(custForm.creditLimitRupees * 100)
      });
      setShowCustomerModal(false);
      onRefresh();
    } catch (err: any) {
      alert(`Error creating customer: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-600" />
            Master Data & Trade Schemes
          </h2>
          <p className="text-xs text-slate-500">
            Drug catalog with HSN/GST/Schedule, licensed Chemists & Hospitals, Pharma Manufacturers, and Trade Offers
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white border border-slate-200 rounded-xl p-1 flex text-xs">
            <button
              onClick={() => setActiveTab('products')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                activeTab === 'products' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              <span>Products ({products.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                activeTab === 'customers' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Customers ({customers.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('suppliers')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                activeTab === 'suppliers' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Suppliers ({suppliers.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('schemes')}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                activeTab === 'schemes' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Schemes ({schemes.length})</span>
            </button>
          </div>

          {activeTab === 'products' && (
            <button
              onClick={() => setShowProductModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Drug</span>
            </button>
          )}
          {activeTab === 'customers' && (
            <button
              onClick={() => setShowCustomerModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Chemist / Hospital</span>
            </button>
          )}
        </div>
      </div>

      {activeTab === 'products' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Drug Name & Composition</th>
                  <th className="py-3 px-4">Manufacturer</th>
                  <th className="py-3 px-4">Pack Size</th>
                  <th className="py-3 px-4">HSN / GST</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4 text-center">Reorder Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {products.map(p => (
                  <tr key={p._id} className="hover:bg-blue-50/60">
                    <td className="py-3 px-4 font-mono text-blue-600 font-bold">{p.sku}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.composition}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{p.manufacturer}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{p.packSize}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{p.hsn} • {p.gstRate}%</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">{p.schedule}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-amber-600">{p.reorderLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Chemist / Hospital</th>
                  <th className="py-3 px-4">Drug Licence & Expiry</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4 text-right">Credit Limit</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {customers.map(c => {
                  const expired = new Date(c.licenceExpiry) < new Date();
                  return (
                    <tr key={c._id} className="hover:bg-blue-50/60">
                      <td className="py-3 px-4 font-mono text-blue-600 font-bold">{c.code}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-500">{c.address} • {c.phone}</div>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <div className="text-slate-800">{c.drugLicenceNo}</div>
                        <div className={`text-[10px] font-bold ${expired ? 'text-rose-600' : 'text-emerald-600'}`}>
                          Exp: {new Date(c.licenceExpiry).toLocaleDateString('en-IN')} {expired ? '(EXPIRED)' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{c.routeId}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-900">{formatINR(c.creditLimitPaise)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-600">{formatINR(c.outstandingPaise)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {suppliers.map(s => (
            <div key={s._id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <span className="font-mono text-blue-600 font-bold">{s.code}</span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">{s.paymentTermsDays}d Terms</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">{s.name}</h4>
              <div className="font-mono text-slate-500">GSTIN: {s.gstin}</div>
              <div className="text-slate-500">{s.address}</div>
              <div className="text-slate-700 pt-2 border-t border-slate-200">Contact: {s.contactPerson} ({s.phone})</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'schemes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schemes.map(sc => (
            <div key={sc._id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 font-bold text-[10px]">
                ACTIVE TRADE SCHEME
              </span>
              <h4 className="font-bold text-slate-900 text-sm">{sc.name}</h4>
              <div className="text-slate-700">
                Product: <strong>{sc.productId?.name || 'Product'}</strong>
              </div>
              <div className="font-mono text-blue-600 font-bold">
                Buy {sc.buyQty} → Get {sc.freeQty} Free {sc.discountPercent > 0 ? `+ ${sc.discountPercent}% Discount` : ''}
              </div>
            </div>
          ))}
        </div>
      )}

      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base">Add New Drug to Master</h3>
              <button onClick={() => setShowProductModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="SKU (e.g. CIP-500)" value={prodForm.sku} onChange={e => setProdForm({ ...prodForm, sku: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono" />
                <input required placeholder="Drug Name" value={prodForm.name} onChange={e => setProdForm({ ...prodForm, name: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              </div>
              <input required placeholder="Composition (e.g. Ciprofloxacin 500mg)" value={prodForm.composition} onChange={e => setProdForm({ ...prodForm, composition: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Manufacturer" value={prodForm.manufacturer} onChange={e => setProdForm({ ...prodForm, manufacturer: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
                <input required placeholder="Pack Size" value={prodForm.packSize} onChange={e => setProdForm({ ...prodForm, packSize: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <select value={prodForm.schedule} onChange={e => setProdForm({ ...prodForm, schedule: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900">
                  <option value="NONE">OTC (None)</option>
                  <option value="SCHEDULE_H">Schedule H</option>
                  <option value="SCHEDULE_H1">Schedule H1</option>
                  <option value="NARCOTICS">Narcotics</option>
                </select>
                <input type="number" placeholder="GST %" value={prodForm.gstRate} onChange={e => setProdForm({ ...prodForm, gstRate: Number(e.target.value) })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
                <input type="number" placeholder="Reorder Lvl" value={prodForm.reorderLevel} onChange={e => setProdForm({ ...prodForm, reorderLevel: Number(e.target.value) })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">Save Drug</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 text-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base">Register Chemist / Hospital</h3>
              <button onClick={() => setShowCustomerModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleCreateCustomer} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Code (e.g. CUST-PIP-004)" value={custForm.code} onChange={e => setCustForm({ ...custForm, code: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono" />
                <input required placeholder="Chemist / Hospital Name" value={custForm.name} onChange={e => setCustForm({ ...custForm, name: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Drug Licence No (20B/21B)" value={custForm.drugLicenceNo} onChange={e => setCustForm({ ...custForm, drugLicenceNo: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono" />
                <input type="date" required value={custForm.licenceExpiry} onChange={e => setCustForm({ ...custForm, licenceExpiry: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Phone" value={custForm.phone} onChange={e => setCustForm({ ...custForm, phone: e.target.value })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
                <input type="number" placeholder="Credit Limit ₹" value={custForm.creditLimitRupees} onChange={e => setCustForm({ ...custForm, creditLimitRupees: Number(e.target.value) })} className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900 font-mono" />
              </div>
              <input required placeholder="Full Address" value={custForm.address} onChange={e => setCustForm({ ...custForm, address: e.target.value })} className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900" />
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setShowCustomerModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
