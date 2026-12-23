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
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'SALES_REP', 'WAREHOUSE_STAFF', 'ACCOUNTS_FINANCE', 'PURCHASE_MANAGER', 'HR_MANAGER']
    },
    {
      id: 'sales',
      label: 'Orders & Billing',
      icon: <ShoppingCart className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'SALES_REP', 'ACCOUNTS_FINANCE', 'CHEMIST_PORTAL']
    },
    {
      id: 'purchase',
      label: 'Purchase & GRN',
      icon: <PackagePlus className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'PURCHASE_MANAGER', 'WAREHOUSE_STAFF']
    },
    {
      id: 'inventory',
      label: 'Stock & Batches',
      icon: <Boxes className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'PURCHASE_MANAGER', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'finance',
      label: 'Accounts & GST',
      icon: <Receipt className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'returns',
      label: 'Expiry & Returns',
      icon: <RotateCcw className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'compliance',
      label: 'Licences & Sch H',
      icon: <FileCheck2 className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'ACCOUNTS_FINANCE', 'WAREHOUSE_STAFF']
    },
    {
      id: 'logistics',
      label: 'Dispatch & POD',
      icon: <Truck className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'WAREHOUSE_STAFF', 'SALES_REP']
    },
    {
      id: 'hr',
      label: 'Staff & Salary',
      icon: <Users className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'HR_MANAGER']
    },
    {
      id: 'master',
      label: 'Masters & Schemes',
      icon: <Database className="w-4 h-4" />,
      roles: ['OWNER_ADMIN', 'PURCHASE_MANAGER', 'SALES_REP', 'ACCOUNTS_FINANCE']
    },
    {
      id: 'chemist-portal',
      label: 'Medical Store Portal',
      icon: <Store className="w-4 h-4" />,
      roles: ['CHEMIST_PORTAL', 'OWNER_ADMIN', 'SALES_REP']
    }
  ];

  const visibleTabs = allTabs.filter(tab => tab.roles.includes(userRole));

  return (
    <aside className="w-60 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-61px)]">
      <nav className="p-3 space-y-1 flex-1">
        {visibleTabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-slate-400'}>{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
