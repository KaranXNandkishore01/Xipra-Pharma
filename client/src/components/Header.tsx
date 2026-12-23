import React from 'react';
import { User, UserRole } from '../types';
import { Thermometer, UserCheck, RefreshCw, Barcode, LogOut } from 'lucide-react';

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
    { role: 'SALES_REP', label: 'Field MR / Sales' },
    { role: 'WAREHOUSE_STAFF', label: 'Godown Staff' },
    { role: 'ACCOUNTS_FINANCE', label: 'Accounts & GST' },
    { role: 'PURCHASE_MANAGER', label: 'Purchase' },
    { role: 'HR_MANAGER', label: 'Staff & Salary' },
    { role: 'CHEMIST_PORTAL', label: 'Medical Store' }
  ];

  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 px-6 py-3 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-base text-white">
          XP
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-900">XIPRA PHARMA</h1>
            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Pipariya, MP
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            GSTIN: 23AABCX1234D1Z5 • DL: 20B/21B
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
          <Thermometer className="w-4 h-4 text-emerald-600" />
          <span>Fridge: <strong>4.2°C</strong></span>
        </div>

        <button
          onClick={onOpenScanner}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-medium transition"
          title="Scan Batch Barcode"
        >
          <Barcode className="w-4 h-4 text-blue-600" />
          <span>Scan Batch</span>
        </button>

        <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-300 rounded-lg p-1 text-xs">
          <UserCheck className="w-4 h-4 text-blue-600 ml-1" />
          <select
            value={currentUser?.role || 'OWNER_ADMIN'}
            onChange={(e) => onRoleSwitch(e.target.value as UserRole)}
            disabled={loading}
            className="bg-white text-slate-900 font-medium px-2 py-1 rounded border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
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
          <div className="hidden sm:block text-right">
            <div className="text-xs font-semibold text-slate-800">
              {currentUser?.name || 'Admin'}
            </div>
            <div className="text-[10px] text-slate-500">{currentUser?.email}</div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
