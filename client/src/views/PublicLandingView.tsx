import React, { useState } from 'react';
import { UserRole } from '../types';
import {
  ShieldCheck,
  Thermometer,
  Truck,
  Building2,
  Phone,
  MapPin,
  LogIn,
  ArrowRight,
  CheckCircle2,
  Lock
} from 'lucide-react';

interface PublicLandingViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onDemoRoleLogin: (role: UserRole) => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const PublicLandingView: React.FC<PublicLandingViewProps> = ({
  onLogin,
  onDemoRoleLogin,
  loading,
  error
}) => {
  const [email, setEmail] = useState('admin@xiprapharma.com');
  const [password, setPassword] = useState('Xipra@123');
  const [showLoginModal, setShowLoginModal] = useState(false);

  const demoRoles: { role: UserRole; label: string; desc: string }[] = [
    { role: 'OWNER_ADMIN', label: 'Owner / Admin', desc: 'Full ERP, approvals & financials' },
    { role: 'SALES_REP', label: 'Sales Rep (MR)', desc: 'FEFO order capture & visits' },
    { role: 'WAREHOUSE_STAFF', label: 'Warehouse Staff', desc: 'GRN, batches, cold-chain & POD' },
    { role: 'ACCOUNTS_FINANCE', label: 'Accounts & GST', desc: 'Journals, GSTR-1, Tally & ageing' },
    { role: 'PURCHASE_MANAGER', label: 'Purchase Manager', desc: 'Manufacturer POs & 3-way match' },
    { role: 'HR_MANAGER', label: 'HR & Payroll', desc: 'Attendance & monthly payroll' },
    { role: 'CHEMIST_PORTAL', label: 'Chemist Portal', desc: 'Self-service orders & invoices' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Public Navbar */}
      <header className="border-b border-slate-200 bg-white backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-400 flex items-center justify-center font-black text-xl text-white shadow-md">
              XP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-slate-900">XIPRA PHARMA</span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 text-blue-600 border border-blue-200">
                  PIPARIYA, MP
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Wholesale Drug & Surgical Distributors</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#coverage"
              className="hidden sm:inline-block text-xs font-semibold text-slate-700 hover:text-slate-900 transition"
            >
              Coverage & Cold-Chain
            </a>
            <a
              href="#compliance"
              className="hidden sm:inline-block text-xs font-semibold text-slate-700 hover:text-slate-900 transition"
            >
              Licences
            </a>
            <button
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition"
            >
              <LogIn className="w-4 h-4" />
              <span>ERP & Chemist Login</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Licensed Wholesale Pharma Agency • DL 20B & 21B</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Reliable Medicine Supply Across{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-blue-800">
                Pipariya & Narmadapuram
              </span>
            </h1>

            <p className="text-base text-slate-700 leading-relaxed max-w-xl">
              XIPRA Pharma supplies ethical pharmaceuticals, cold-chain insulins, surgicals, and hospital
              consumables to chemists, nursing homes, and hospitals with FEFO batch traceability and GST-compliant billing.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition"
              >
                <span>Open Distribution ERP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDemoRoleLogin('CHEMIST_PORTAL')}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-sm font-semibold transition"
              >
                <span>Chemist Self-Service Demo</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs">
              <div>
                <div className="text-2xl font-black text-slate-900">2–8°C</div>
                <div className="text-slate-500">Monitored Cold-Chain</div>
              </div>
              <div>
                <div className="text-2xl font-black text-blue-600">FEFO</div>
                <div className="text-slate-500">Batch-Tracked Stock</div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-600">100%</div>
                <div className="text-slate-500">GST & Schedule H Ready</div>
              </div>
            </div>
          </div>

          {/* Right Quick Portal Access Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-600" />
                  Quick Role Access (Live ERP)
                </h2>
                <p className="text-xs text-slate-500">Sign in instantly to any XIPRA Pharma workspace</p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoRoles.map((item) => (
                <button
                  key={item.role}
                  onClick={() => onDemoRoleLogin(item.role)}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-blue-200 transition group"
                >
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 flex items-center justify-between">
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities & Coverage */}
      <section id="coverage" className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <Thermometer className="w-6 h-6 text-emerald-600" />
          <h3 className="font-bold text-slate-900">Cold-Chain Integrity</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Walk-in Chiller Ch-01 maintained at 2–8°C for insulins, vaccines, and biologics with continuous sensor logs and refrigerated van dispatch.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <Truck className="w-6 h-6 text-blue-600" />
          <h3 className="font-bold text-slate-900">Daily Dispatch Routes</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Scheduled delivery fleet covering Pipariya Town, Sohagpur, Semri Harchand, Bankhedi, Salichauka, and Pachmarhi hospitals with digital POD.
          </p>
        </div>

        <div id="compliance" className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <Building2 className="w-6 h-6 text-indigo-600" />
          <h3 className="font-bold text-slate-900">Statutory Compliance</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            GSTIN: <span className="font-mono text-slate-800">23AABCX1234D1Z5</span> • DL 20B/21B:{' '}
            <span className="font-mono text-slate-800">MP/HOS/20B/2021/0458</span> • Automated Schedule H/H1 registers.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Station Road, Pipariya, Dist. Narmadapuram (Hoshangabad), MP - 461775</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>+91 7576 222345 / +91 98260 12345</span>
            </span>
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>XIPRA Pharma ERP</span>
            </span>
          </div>
        </div>
      </footer>

      {/* Sign In Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base text-slate-900">Sign In to XIPRA Pharma ERP</h3>
              <button onClick={() => setShowLoginModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="text-slate-500 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-500 block mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowLoginModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
