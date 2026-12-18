const BASE_URL = '/api/v1';

let authToken: string | null = localStorage.getItem('xipra_token');

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem('xipra_token', token);
  } else {
    localStorage.removeItem('xipra_token');
  }
};

export const getAuthToken = () => authToken;

const request = async <T = any>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response (${res.status})`);
  }

  if (!res.ok) {
    throw new Error(json.error || `Request failed with status ${res.status}`);
  }

  return json.data !== undefined ? json.data : json;
};

export const formatINR = (paise: number = 0): string => {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(rupees);
};

export const api = {
  // Auth
  login: (credentials: { email: string; password: string }) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request('/auth/me'),
  getUsers: () => request('/auth/users'),

  // Master
  getProducts: (query?: string) => request(`/master/products${query ? `?${query}` : ''}`),
  createProduct: (data: any) => request('/master/products', { method: 'POST', body: JSON.stringify(data) }),
  getBatches: (query?: string) => request(`/master/batches${query ? `?${query}` : ''}`),
  getCustomers: (query?: string) => request(`/master/customers${query ? `?${query}` : ''}`),
  createCustomer: (data: any) => request('/master/customers', { method: 'POST', body: JSON.stringify(data) }),
  getSuppliers: () => request('/master/suppliers'),
  getSchemes: () => request('/master/schemes'),
  getWarehouses: () => request('/master/warehouses'),

  // Sales
  getOrders: (query?: string) => request(`/sales/orders${query ? `?${query}` : ''}`),
  createOrder: (data: any) => request('/sales/orders', { method: 'POST', body: JSON.stringify(data) }),
  approveOrder: (id: string, reason: string) =>
    request(`/sales/orders/${id}/approve`, { method: 'POST', body: JSON.stringify({ reason }) }),
  generateInvoice: (orderId: string) =>
    request(`/sales/orders/${orderId}/invoice`, { method: 'POST' }),
  getInvoices: (query?: string) => request(`/sales/invoices${query ? `?${query}` : ''}`),
  getInvoiceById: (id: string) => request(`/sales/invoices/${id}`),

  // Purchase
  getPurchaseOrders: () => request('/purchase/purchase-orders'),
  createPurchaseOrder: (data: any) => request('/purchase/purchase-orders', { method: 'POST', body: JSON.stringify(data) }),
  getGRNs: () => request('/purchase/grns'),
  createGRN: (data: any) => request('/purchase/grns', { method: 'POST', body: JSON.stringify(data) }),
  getPurchaseInvoices: () => request('/purchase/purchase-invoices'),

  // Inventory
  getStock: (query?: string) => request(`/inventory/stock${query ? `?${query}` : ''}`),
  getStockLedger: (query?: string) => request(`/inventory/stock/ledger${query ? `?${query}` : ''}`),
  getNearExpiry: () => request('/inventory/stock/near-expiry'),
  getReorderAlerts: () => request('/inventory/stock/reorder-alerts'),
  createTransfer: (data: any) => request('/inventory/transfers', { method: 'POST', body: JSON.stringify(data) }),
  createCycleCount: (data: any) => request('/inventory/cycle-counts', { method: 'POST', body: JSON.stringify(data) }),
  approveCycleCount: (id: string, reason: string) =>
    request(`/inventory/cycle-counts/${id}/approve`, { method: 'POST', body: JSON.stringify({ reason }) }),
  getColdChainLogs: () => request('/inventory/cold-chain'),
  addColdChainLog: (data: any) => request('/inventory/cold-chain', { method: 'POST', body: JSON.stringify(data) }),

  // Returns
  getSalesReturns: () => request('/returns/sales-returns'),
  createSalesReturn: (data: any) => request('/returns/sales-returns', { method: 'POST', body: JSON.stringify(data) }),
  approveSalesReturn: (id: string) => request(`/returns/sales-returns/${id}/credit-note`, { method: 'POST' }),
  getPurchaseReturns: () => request('/returns/purchase-returns'),
  createPurchaseReturn: (data: any) => request('/returns/purchase-returns', { method: 'POST', body: JSON.stringify(data) }),

  // Finance
  getAccounts: () => request('/finance/accounts'),
  getJournals: () => request('/finance/journals'),
  createManualJournal: (data: any) => request('/finance/journals', { method: 'POST', body: JSON.stringify(data) }),
  getReceipts: () => request('/finance/receipts'),
  createReceipt: (data: any) => request('/finance/receipts', { method: 'POST', body: JSON.stringify(data) }),
  getPayments: () => request('/finance/payments'),
  createPayment: (data: any) => request('/finance/payments', { method: 'POST', body: JSON.stringify(data) }),
  getAgeing: () => request('/finance/reports/ageing'),
  getTrialBalance: () => request('/finance/reports/trial-balance'),
  getPnL: () => request('/finance/reports/pnl'),
  getBalanceSheet: () => request('/finance/reports/balance-sheet'),
  getGSTR1: () => request('/finance/reports/gstr1'),
  getTallyExportUrl: () => `${BASE_URL}/finance/tally-export`,

  // Logistics
  getRoutes: () => request('/logistics/routes'),
  getVehicles: () => request('/logistics/vehicles'),
  getShipments: () => request('/logistics/shipments'),
  createShipment: (data: any) => request('/logistics/shipments', { method: 'POST', body: JSON.stringify(data) }),
  recordPOD: (shipmentId: string, stopIndex: number, data: any) =>
    request(`/logistics/shipments/${shipmentId}/pod/${stopIndex}`, { method: 'POST', body: JSON.stringify(data) }),

  // HR
  getEmployees: () => request('/hr/employees'),
  getAttendance: () => request('/hr/attendance'),
  markAttendance: (data: any) => request('/hr/attendance', { method: 'POST', body: JSON.stringify(data) }),
  runPayroll: (month: string) => request('/hr/payroll/run', { method: 'POST', body: JSON.stringify({ month }) }),
  getPayrolls: (month?: string) => request(`/hr/payroll${month ? `?month=${month}` : ''}`),
  getTargets: () => request('/hr/targets'),

  // Compliance
  getLicences: () => request('/compliance/licences'),
  getLicenceAlerts: () => request('/compliance/licences/alerts'),
  getScheduleHRegister: (query?: string) => request(`/compliance/registers/schedule-h${query ? `?${query}` : ''}`),
  getAuditLogs: () => request('/compliance/audit-logs'),

  // Reports
  getDashboard: () => request('/reports/dashboard'),
  getProductAnalytics: () => request('/reports/analytics/products'),
  getDemandForecast: () => request('/reports/analytics/demand-forecast'),

  // Notifications
  getNotifications: () => request('/notifications')
};
