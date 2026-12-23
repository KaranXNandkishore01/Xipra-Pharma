import React from 'react';
import { User, UserRole } from '../types';
import { ShieldCheck, Thermometer, UserCheck, RefreshCw, Barcode, LogOut } from 'lucide-react';

interface HeaderProps {
  currentUser: User | null;
  onRoleSwitch: (role: UserRole) => void;
  onOpenScanner: () => void;
  onLogout?: () => void;
  loading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onRoleSwitch,
  onOpenScanner,
  onLogout,
  loading
}) => {
  const roles: { role: UserRole; label: string }[] = [
    { role: 'OWNER_ADMIN', label: 'Owner / Admin' },
    { role: 'SALES_REP', label: 'Sales Rep (MR)' },
    { role: 'WAREHOUSE_STAFF', label: 'Warehouse Staff' },
    { role: 'ACCOUNTS_FINANCE', label: 'Accounts & GST' },
    { role: 'PURCHASE_MANAGER', label: 'Purchase Manager' },
    { role: 'HR_MANAGER', label: 'HR & Payroll' },
    { role: 'CHEMIST_PORTAL', label: 'Chemist Portal' }
  ];

  return (
    <header className="bg-white border-b border-slate-200 text-white px-6 py-3 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 shadow-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-400 flex items-center justify-center font-black text-xl shadow-md text-white tracking-wider">
          XP
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">XIPRA PHARMA</h1>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              Pipariya, MP
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Wholesale Drug Distributors • GSTIN: 23AABCX1234D1Z5 • DL: 20B/21B
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
          <Thermometer className="w-4 h-4 text-emerald-600 animate-pulse" />
          <span>Chiller Ch-01: <strong>4.2°C</strong> (2-8°C OK)</span>
        </div>

        <button
          onClick={onOpenScanner}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs transition"
          title="Open Barcode Scanner"
        >
          <Barcode className="w-4 h-4 text-blue-600" />
          <span>Scan Batch</span>
        </button>

        <div className="flex items-center gap-2 bg-slate-100 border border-slate-300 rounded-lg p-1 text-xs">
          <UserCheck className="w-4 h-4 text-blue-600 ml-1.5" />
          <span className="text-slate-500 font-medium">Role:</span>
          <select
            value={currentUser?.role || 'OWNER_ADMIN'}
            onChange={(e) => onRoleSwitch(e.target.value as UserRole)}
            disabled={loading}
            className="bg-white text-white font-medium px-2 py-1 rounded border border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {roles.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>
          {loading && <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin mr-1" />}
        </div>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-blue-500/50 flex items-center justify-center font-semibold text-xs text-blue-700">
            {currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'AD'}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-semibold text-slate-800 flex items-center gap-1">
              {currentUser?.name || 'Administrator'}
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
            </div>
            <div className="text-[10px] text-slate-500">{currentUser?.email}</div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="ml-1 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-white border border-slate-300 transition"
              title="Public Website / Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
