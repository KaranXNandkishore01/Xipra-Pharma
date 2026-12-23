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
    { role: 'OWNER_ADMIN', label: 'Owner / Admin', desc: 'Full business overview & approvals' },
    { role: 'SALES_REP', label: 'Field MR / Sales', desc: 'Party orders & market visits' },
    { role: 'WAREHOUSE_STAFF', label: 'Godown Staff', desc: 'Stock inward, batches & dispatch' },
    { role: 'ACCOUNTS_FINANCE', label: 'Accounts & GST', desc: 'Party khata, GSTR-1 & Tally' },
    { role: 'PURCHASE_MANAGER', label: 'Purchase', desc: 'Company orders & bill checking' },
    { role: 'HR_MANAGER', label: 'Staff & Salary', desc: 'Attendance & monthly salary' },
    { role: 'CHEMIST_PORTAL', label: 'Medical Store', desc: 'Place wholesale orders & view bills' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-lg text-white">
              XP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">XIPRA PHARMA</span>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Pipariya, MP
                </span>
              </div>
              <p className="text-xs text-slate-500">Wholesale Medicine & Surgical Distributors</p>
            </div>
          </div>

          <button
            onClick={() => setShowLoginModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
          >
            <LogIn className="w-4 h-4" />
            <span>Staff & Chemist Login</span>
          </button>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Wholesale Drug Licence 20B & 21B</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Trusted Medicine Distribution for{' '}
              <span className="text-blue-600">Pipariya & Narmadapuram</span>
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
              Supplying genuine medicines, cold-chain insulins, and surgical items to medical stores and hospitals
              with proper batch tracking, nearest-expiry billing, and GST invoices.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
              >
                <span>Open ERP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDemoRoleLogin('CHEMIST_PORTAL')}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-sm font-semibold transition"
              >
                Medical Store Demo
              </button>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="border-b border-slate-200 pb-2.5">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600" />
                Quick Login (Demo Roles)
              </h2>
              <p className="text-xs text-slate-500">Pick any role below to check the ERP</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demoRoles.map((item) => (
                <button
                  key={item.role}
                  onClick={() => onDemoRoleLogin(item.role)}
                  disabled={loading}
                  className="text-left p-3 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition group"
                >
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 flex items-center justify-between">
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <Thermometer className="w-5 h-5 text-emerald-600" />
          <h3 className="font-bold text-sm text-slate-900">Cold-Chain (2–8°C)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Walk-in chiller and ice-pack vans for insulins, vaccines, and injections.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <Truck className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-sm text-slate-900">Daily Delivery Routes</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Covering Pipariya, Sohagpur, Semri Harchand, Bankhedi, Salichauka, and Pachmarhi.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5">
          <Building2 className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-sm text-slate-900">GST & Drug Licences</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            GSTIN: <span className="font-mono">23AABCX1234D1Z5</span> • DL: <span className="font-mono">MP/HOS/20B/2021/0458</span>
          </p>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 bg-white py-5 px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Station Road, Pipariya, Dist. Narmadapuram, MP - 461775</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-600" />
            <span>+91 7576 222345 / +91 98260 12345</span>
          </div>
        </div>
      </footer>

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 mb-4">
              <h3 className="font-bold text-base text-slate-900">Login to XIPRA Pharma</h3>
              <button onClick={() => setShowLoginModal(false)} className="text-slate-500 hover:text-slate-900">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className="text-slate-600 block mb-1 font-medium">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 block mb-1 font-medium">Password</label>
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
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
