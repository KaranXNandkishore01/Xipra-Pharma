import React from 'react';
import { UserRole } from '../types';
import {
  LayoutDashboard,
  ShoppingCart,
  PackagePlus,
  Boxes,
  Receipt,
  RotateCcw,
  FileCheck2,
  Truck,
  Users,
  Store,
  Database
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'sales'
  | 'purchase'
  | 'inventory'
  | 'finance'
  | 'returns'
  | 'compliance'
  | 'logistics'
  | 'hr'
  | 'master'
  | 'chemist-portal';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userRole?: UserRole;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, userRole = 'OWNER_ADMIN' }) => {
  const allTabs: { id: NavTab; label: string; icon: React.ReactNode; roles: UserRole[] }[] = [
    {
      id: 'dashboard',
      label: 'Executive Dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'SALES_REP', 'WAREHOUSE_STAFF', 'ACCOUNTS_FINANCE', 'PURCHASE_MANAGER', 'HR_MANAGER']
    },
    {
      id: 'sales',
      label: 'Sales & Orders (FEFO)',
      icon: <ShoppingCart className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'SALES_REP', 'ACCOUNTS_FINANCE', 'CHEMIST_PORTAL']
    },
    {
      id: 'purchase',
      label: 'Purchase & GRN (3-Way)',
      icon: <PackagePlus className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'PURCHASE_MANAGER', 'WAREHOUSE_STAFF']
    },
    {
      id: 'inventory',
      label: 'Batch Inventory & Ledger',
      icon: <Boxes className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'PURCHASE_MANAGER', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'finance',
      label: 'Accounts, GST & Ageing',
      icon: <Receipt className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'returns',
      label: 'Returns & Credit Notes',
      icon: <RotateCcw className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'compliance',
      label: 'Schedule H & Licences',
      icon: <FileCheck2 className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'ACCOUNTS_FINANCE', 'WAREHOUSE_STAFF']
    },
    {
      id: 'logistics',
      label: 'Logistics & Dispatch (POD)',
      icon: <Truck className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'SALES_REP']
    },
    {
      id: 'hr',
      label: 'HR, Field MR & Payroll',
      icon: <Users className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'HR_MANAGER']
    },
    {
      id: 'master',
      label: 'Master Data & Schemes',
      icon: <Database className="w-5 h-5" />,
      roles: ['OWNER_ADMIN', 'PURCHASE_MANAGER', 'SALES_REP', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'chemist-portal',
      label: 'Chemist Self-Service',
      icon: <Store className="w-5 h-5" />,
      roles: ['CHEMIST_PORTAL', 'OWNER_ADMIN', 'SALES_REP']
    }
  ];

  const visibleTabs = allTabs.filter(tab => tab.roles.includes(userRole));

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 min-h-[calc(100vh-65px)]">
      <div className="p-4 border-b border-slate-800/60">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Distribution Modules
        </div>
      </div>
      <nav className="p-3 space-y-1.5 flex-1">
        {visibleTabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-slate-400'}>{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 bg-slate-900/60 text-xs text-slate-400">
        <div className="flex items-center justify-between mb-1">
          <span className="font-semibold text-slate-300">FEFO Engine</span>
          <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 font-mono text-[10px]">
            ACTIVE
          </span>
        </div>
        <p className="text-[11px] text-slate-400">
          Auto batch reservation with min 60-day shelf threshold
        </p>
      </div>
    </aside>
  );
};
