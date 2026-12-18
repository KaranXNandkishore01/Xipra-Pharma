module.exports = {
  ROLES: {
    OWNER_ADMIN: 'OWNER_ADMIN',
    SALES_REP: 'SALES_REP',
    WAREHOUSE_STAFF: 'WAREHOUSE_STAFF',
    ACCOUNTS_FINANCE: 'ACCOUNTS_FINANCE',
    PURCHASE_MANAGER: 'PURCHASE_MANAGER',
    HR_MANAGER: 'HR_MANAGER',
    CHEMIST_PORTAL: 'CHEMIST_PORTAL'
  },

  PERMISSIONS: {
    // Auth & Users
    AUTH_MANAGE: 'auth:manage',
    // Master
    MASTER_READ: 'master:read',
    MASTER_WRITE: 'master:write',
    // Sales
    SALES_READ: 'sales:read',
    SALES_CREATE: 'sales:create',
    SALES_APPROVE: 'sales:approve',
    SALES_INVOICE: 'sales:invoice',
    SALES_DISPATCH: 'sales:dispatch',
    // Purchase
    PURCHASE_READ: 'purchase:read',
    PURCHASE_CREATE: 'purchase:create',
    PURCHASE_APPROVE: 'purchase:approve',
    PURCHASE_GRN: 'purchase:grn',
    // Inventory
    INVENTORY_READ: 'inventory:read',
    INVENTORY_ADJUST: 'inventory:adjust',
    INVENTORY_TRANSFER: 'inventory:transfer',
    // Returns
    RETURNS_READ: 'returns:read',
    RETURNS_CREATE: 'returns:create',
    RETURNS_APPROVE: 'returns:approve',
    // Finance
    FINANCE_READ: 'finance:read',
    FINANCE_POST: 'finance:post',
    FINANCE_REPORTS: 'finance:reports',
    // Logistics
    LOGISTICS_READ: 'logistics:read',
    LOGISTICS_DISPATCH: 'logistics:dispatch',
    LOGISTICS_POD: 'logistics:pod',
    // HR
    HR_READ: 'hr:read',
    HR_ATTENDANCE: 'hr:attendance',
    HR_PAYROLL: 'hr:payroll',
    // Compliance
    COMPLIANCE_READ: 'compliance:read',
    COMPLIANCE_MANAGE: 'compliance:manage',
    // Reports
    REPORTS_READ: 'reports:read'
  },

  DRUG_SCHEDULES: {
    NONE: 'NONE',
    SCHEDULE_H: 'SCHEDULE_H',
    SCHEDULE_H1: 'SCHEDULE_H1',
    SCHEDULE_X: 'SCHEDULE_X',
    NARCOTICS: 'NARCOTICS'
  },

  STORAGE_CLASSES: {
    ROOM_TEMPERATURE: 'ROOM_TEMPERATURE', // 15-25°C
    COLD_CHAIN: 'COLD_CHAIN',             // 2-8°C (Insulin, Vaccines, Biologics)
    DEEP_FREEZE: 'DEEP_FREEZE'            // -20°C
  },

  ORDER_STATUSES: {
    DRAFT: 'DRAFT',
    PENDING_APPROVAL: 'PENDING_APPROVAL',
    CONFIRMED: 'CONFIRMED',
    PICKED: 'PICKED',
    INVOICED: 'INVOICED',
    DISPATCHED: 'DISPATCHED',
    DELIVERED: 'DELIVERED',
    CANCELLED: 'CANCELLED'
  },

  STOCK_LEDGER_TYPES: {
    GRN_RECEIPT: 'GRN_RECEIPT',
    SALES_ISSUE: 'SALES_ISSUE',
    SALES_RETURN_RESTOCK: 'SALES_RETURN_RESTOCK',
    SALES_RETURN_QUARANTINE: 'SALES_RETURN_QUARANTINE',
    PURCHASE_RETURN: 'PURCHASE_RETURN',
    TRANSFER_IN: 'TRANSFER_IN',
    TRANSFER_OUT: 'TRANSFER_OUT',
    CYCLE_COUNT_ADJUSTMENT: 'CYCLE_COUNT_ADJUSTMENT',
    BREAKAGE_DUMP: 'BREAKAGE_DUMP',
    EXPIRY_DUMP: 'EXPIRY_DUMP'
  },

  ACCOUNT_TYPES: {
    ASSET: 'ASSET',
    LIABILITY: 'LIABILITY',
    EQUITY: 'EQUITY',
    INCOME: 'INCOME',
    EXPENSE: 'EXPENSE'
  },

  ACCOUNT_CODES: {
    CASH: '1001',
    BANK_HDFC: '1002',
    ACCOUNTS_RECEIVABLE: '1100',
    INVENTORY_CONTROL: '1200',
    INPUT_CGST: '1301',
    INPUT_SGST: '1302',
    INPUT_IGST: '1303',
    ACCOUNTS_PAYABLE: '2100',
    OUTPUT_CGST: '2201',
    OUTPUT_SGST: '2202',
    OUTPUT_IGST: '2203',
    SALES_REVENUE: '4001',
    SALES_DISCOUNT_EXPENSE: '4002',
    COST_OF_GOODS_SOLD: '5001',
    PURCHASE_ACCOUNT: '5002',
    SALARY_EXPENSE: '5101',
    LOGISTICS_EXPENSE: '5102',
    EXPIRY_BREAKAGE_LOSS: '5103'
  }
};
