import React, { useState, useEffect } from 'react';
import {
  User,
  UserRole,
  Product,
  Customer,
  Supplier,
  StockItem,
  SalesOrder,
  Invoice,
  DashboardSummary,
  StockLedgerEntry,
  ColdChainLog
} from './types';
import { api, setAuthToken } from './services/api';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { InvoiceModal } from './components/InvoiceModal';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { AlertTriangle, RefreshCw } from 'lucide-react';

import { DashboardView } from './views/DashboardView';
import { SalesOrdersView } from './views/SalesOrdersView';
import { PurchaseGRNView } from './views/PurchaseGRNView';
import { InventoryStockView } from './views/InventoryStockView';
import { FinanceAccountsView } from './views/FinanceAccountsView';
import { ReturnsExpiryView } from './views/ReturnsExpiryView';
import { ComplianceLicencesView } from './views/ComplianceLicencesView';
import { LogisticsFleetView } from './views/LogisticsFleetView';
import { HRPayrollView } from './views/HRPayrollView';
import { MasterDataView } from './views/MasterDataView';
import { ChemistPortalView } from './views/ChemistPortalView';
import { PublicLandingView } from './views/PublicLandingView';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [loading, setLoading] = useState<boolean>(false);
  const [roleSwitching, setRoleSwitching] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [grns, setGrns] = useState<any[]>([]);
  const [stockLedger, setStockLedger] = useState<StockLedgerEntry[]>([]);
  const [coldChainLogs, setColdChainLogs] = useState<ColdChainLog[]>([]);
  const [nearExpiryList, setNearExpiryList] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [demandForecast, setDemandForecast] = useState<any[]>([]);

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState<boolean>(false);

  const ROLE_ACCOUNTS: Record<UserRole, string> = {
    OWNER_ADMIN: 'admin@xiprapharma.com',
    SALES_REP: 'sales@xiprapharma.com',
    WAREHOUSE_STAFF: 'warehouse@xiprapharma.com',
    ACCOUNTS_FINANCE: 'accounts@xiprapharma.com',
    PURCHASE_MANAGER: 'purchase@xiprapharma.com',
    HR_MANAGER: 'hr@xiprapharma.com',
    CHEMIST_PORTAL: 'chemist@pipariyamedicos.com'
  };

  useEffect(() => {
    const existingToken = localStorage.getItem('xipra_token');
    if (existingToken) {
      setLoading(true);
      api.getMe()
        .then(async (user) => {
          setCurrentUser({
            id: user._id || user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            permissions: user.permissions || [],
            branchId: user.branchIds?.[0] || 'branch-pipariya-main',
            customerId: user.customerId
          });
          await refreshAllData();
        })
        .catch(() => {
          setAuthToken(null);
        })
        .finally(() => setLoading(false));
    }
  }, []);

  const applyPostLogin = async (authRes: any) => {
    setAuthToken(authRes.accessToken);
    setCurrentUser(authRes.user);
    const role = authRes.user.role as UserRole;
    if (role === 'CHEMIST_PORTAL') {
      setCurrentTab('chemist-portal');
    } else if (role === 'WAREHOUSE_STAFF') {
      setCurrentTab('inventory');
    } else if (role === 'ACCOUNTS_FINANCE') {
      setCurrentTab('finance');
    } else if (role === 'PURCHASE_MANAGER') {
      setCurrentTab('purchase');
    } else if (role === 'HR_MANAGER') {
      setCurrentTab('hr');
    } else {
      setCurrentTab('dashboard');
    }
    await refreshAllData();
  };

  const loginWithCredentials = async (email: string, password: string) => {
    setRoleSwitching(true);
    setConnectionError(null);
    try {
      const authRes = await api.login({ email, password });
      await applyPostLogin(authRes);
    } catch (err: any) {
      setConnectionError(err.message || 'Unable to connect to XIPRA Pharma ERP API');
    } finally {
      setRoleSwitching(false);
    }
  };

  const loginAsRole = async (role: UserRole) => {
    const email = ROLE_ACCOUNTS[role] || 'admin@xiprapharma.com';
    await loginWithCredentials(email, 'Xipra@123');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setConnectionError(null);
  };

  const refreshAllData = async () => {
    try {
      const [
        dash,
        prods,
        custs,
        supps,
        stock,
        orders,
        invs,
        pos,
        grnList,
        ledger,
        tempLogs,
        nearExp,
        schemeList,
        forecastList
      ] = await Promise.all([
        api.getDashboard().catch(() => null),
        api.getProducts().catch(() => []),
        api.getCustomers().catch(() => []),
        api.getSuppliers().catch(() => []),
        api.getStock().catch(() => []),
        api.getOrders().catch(() => []),
        api.getInvoices().catch(() => []),
        api.getPurchaseOrders().catch(() => []),
        api.getGRNs().catch(() => []),
        api.getStockLedger().catch(() => []),
        api.getColdChainLogs().catch(() => []),
        api.getNearExpiry().catch(() => []),
        api.getSchemes().catch(() => []),
        api.getDemandForecast().catch(() => [])
      ]);

      setDashboardSummary(dash);
      setProducts(prods);
      setCustomers(custs);
      setSuppliers(supps);
      setStockItems(stock);
      setSalesOrders(orders);
      setInvoices(invs);
      setPurchaseOrders(pos);
      setGrns(grnList);
      setStockLedger(ledger);
      setColdChainLogs(tempLogs);
      setNearExpiryList(nearExp);
      setSchemes(schemeList);
      setDemandForecast(forecastList);
    } catch (err) {
      console.error('Refresh error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-900">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-400 flex items-center justify-center font-black text-2xl shadow-xl animate-bounce mb-4">
          XP
        </div>
        <h2 className="text-lg font-bold text-slate-800">XIPRA Pharma, Pipariya</h2>
        <p className="text-xs text-slate-500 mt-1">Connecting to Distribution ERP Core...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <PublicLandingView
        onLogin={loginWithCredentials}
        onDemoRoleLogin={loginAsRole}
        loading={roleSwitching}
        error={connectionError}
      />
    );
  }

  const currentChemist = customers.find(c => c.code === 'CUST-PIP-001') || customers[0] || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-500 selection:text-slate-900">
      <Header
        currentUser={currentUser}
        onRoleSwitch={loginAsRole}
        onOpenScanner={() => setShowBarcodeScanner(true)}
        onLogout={handleLogout}
        loading={roleSwitching}
      />

      {connectionError && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 flex items-center justify-between text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Connection Error:</strong> {connectionError}. Ensure MongoDB and the backend server are running.
            </span>
          </div>
          <button
            onClick={() => loginAsRole(currentUser?.role || 'OWNER_ADMIN')}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-800 hover:bg-rose-700 text-white font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          userRole={currentUser?.role}
        />

        <main className="flex-1 p-6 overflow-y-auto max-h-[calc(100vh-65px)]">
          {currentTab === 'dashboard' && (
            <DashboardView
              summary={dashboardSummary}
              nearExpiryItems={nearExpiryList}
              demandForecast={demandForecast}
              onNavigate={setCurrentTab}
              onOpenScanner={() => setShowBarcodeScanner(true)}
            />
          )}

          {currentTab === 'sales' && (
            <SalesOrdersView
              orders={salesOrders}
              invoices={invoices}
              customers={customers}
              products={products}
              onOrderCreated={refreshAllData}
              onViewInvoice={(inv) => setSelectedInvoice(inv)}
              userRole={currentUser?.role}
            />
          )}

          {currentTab === 'purchase' && (
            <PurchaseGRNView
              purchaseOrders={purchaseOrders}
              grns={grns}
              suppliers={suppliers}
              products={products}
              onRefresh={refreshAllData}
            />
          )}

          {currentTab === 'inventory' && (
            <InventoryStockView
              stockItems={stockItems}
              ledgerEntries={stockLedger}
              coldChainLogs={coldChainLogs}
              onRefresh={refreshAllData}
            />
          )}

          {currentTab === 'finance' && (
            <FinanceAccountsView
              customers={customers}
              onRefresh={refreshAllData}
            />
          )}

          {currentTab === 'returns' && (
            <ReturnsExpiryView
              customers={customers}
              suppliers={suppliers}
              stockItems={stockItems}
            />
          )}

          {currentTab === 'compliance' && (
            <ComplianceLicencesView />
          )}

          {currentTab === 'logistics' && (
            <LogisticsFleetView invoices={invoices} />
          )}

          {currentTab === 'hr' && (
            <HRPayrollView />
          )}

          {currentTab === 'master' && (
            <MasterDataView
              products={products}
              customers={customers}
              suppliers={suppliers}
              schemes={schemes}
              onRefresh={refreshAllData}
            />
          )}

          {currentTab === 'chemist-portal' && (
            <ChemistPortalView
              customer={currentChemist}
              products={products}
              stockItems={stockItems}
              invoices={invoices}
              onOrderPlaced={refreshAllData}
              onViewInvoice={(inv) => setSelectedInvoice(inv)}
            />
          )}
        </main>
      </div>

      <InvoiceModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />

      <BarcodeScannerModal
        stockItems={stockItems}
        isOpen={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
      />
    </div>
  );
};
