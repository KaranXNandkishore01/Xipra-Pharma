const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../config/env');
const { connectDB } = require('../config/db');

// Models
const { User, Role } = require('../modules/auth/auth.model');
const { Product, Batch, Customer, Supplier, Scheme, Warehouse } = require('../modules/master/master.model');
const { StockLedger, StockBalance, ColdChainLog } = require('../modules/inventory/inventory.model');
const { Account, JournalEntry, Receipt, Payment } = require('../modules/finance/finance.model');
const { SalesOrder, Invoice, DeliveryChallan } = require('../modules/sales/sales.model');
const { PurchaseOrder, GRN, PurchaseInvoice } = require('../modules/purchase/purchase.model');
const { SalesReturn, CreditNote, PurchaseReturn } = require('../modules/returns/returns.model');
const { Route, Vehicle, Shipment } = require('../modules/logistics/logistics.model');
const { Employee, Attendance, Payroll, SalesTarget } = require('../modules/hr/hr.model');
const { Licence, ScheduleHRegister, AuditLog } = require('../modules/compliance/compliance.model');
const { NotificationLog } = require('../modules/notifications/notifications.model');
const { Counter } = require('../common/utils/counter');
const { ROLES, ACCOUNT_CODES, DRUG_SCHEDULES, STORAGE_CLASSES } = require('../common/constants');
const { calculateGST, generateEInvoiceIRN } = require('../common/utils/gst');

const seedData = async () => {
  await connectDB();
  console.log('[Seed] Connected to MongoDB. Starting database wipe & seed...');

  // Clear collections
  await Promise.all([
    User.deleteMany({}),
    Role.deleteMany({}),
    Product.deleteMany({}),
    Batch.deleteMany({}),
    Customer.deleteMany({}),
    Supplier.deleteMany({}),
    Scheme.deleteMany({}),
    Warehouse.deleteMany({}),
    StockLedger.deleteMany({}),
    StockBalance.deleteMany({}),
    ColdChainLog.deleteMany({}),
    Account.deleteMany({}),
    JournalEntry.deleteMany({}),
    Receipt.deleteMany({}),
    Payment.deleteMany({}),
    SalesOrder.deleteMany({}),
    Invoice.deleteMany({}),
    DeliveryChallan.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    GRN.deleteMany({}),
    PurchaseInvoice.deleteMany({}),
    SalesReturn.deleteMany({}),
    CreditNote.deleteMany({}),
    PurchaseReturn.deleteMany({}),
    Route.deleteMany({}),
    Vehicle.deleteMany({}),
    Shipment.deleteMany({}),
    Employee.deleteMany({}),
    Attendance.deleteMany({}),
    Payroll.deleteMany({}),
    SalesTarget.deleteMany({}),
    Licence.deleteMany({}),
    ScheduleHRegister.deleteMany({}),
    AuditLog.deleteMany({}),
    NotificationLog.deleteMany({}),
    Counter.deleteMany({})
  ]);

  console.log('[Seed] Database wiped clean.');

  const tenantId = config.DEFAULT_TENANT_ID;
  const branchId = config.DEFAULT_BRANCH_ID;

  // 1. Chart of Accounts
  console.log('[Seed] Creating Chart of Accounts...');
  const accountsData = [
    { code: ACCOUNT_CODES.CASH, name: 'Cash on Hand (Pipariya Vault)', type: 'ASSET' },
    { code: ACCOUNT_CODES.BANK_HDFC, name: 'HDFC Bank Current A/c - Pipariya', type: 'ASSET' },
    { code: ACCOUNT_CODES.ACCOUNTS_RECEIVABLE, name: 'Accounts Receivable (Debtors)', type: 'ASSET' },
    { code: ACCOUNT_CODES.INVENTORY_CONTROL, name: 'Inventory Asset Account', type: 'ASSET' },
    { code: ACCOUNT_CODES.INPUT_CGST, name: 'Input CGST (Input Tax Credit)', type: 'ASSET' },
    { code: ACCOUNT_CODES.INPUT_SGST, name: 'Input SGST (Input Tax Credit)', type: 'ASSET' },
    { code: ACCOUNT_CODES.INPUT_IGST, name: 'Input IGST (Input Tax Credit)', type: 'ASSET' },
    { code: ACCOUNT_CODES.ACCOUNTS_PAYABLE, name: 'Accounts Payable (Creditors)', type: 'LIABILITY' },
    { code: ACCOUNT_CODES.OUTPUT_CGST, name: 'Output CGST Payable', type: 'LIABILITY' },
    { code: ACCOUNT_CODES.OUTPUT_SGST, name: 'Output SGST Payable', type: 'LIABILITY' },
    { code: ACCOUNT_CODES.OUTPUT_IGST, name: 'Output IGST Payable', type: 'LIABILITY' },
    { code: '3001', name: 'Owner Capital - Karan Prajapati', type: 'EQUITY' },
    { code: ACCOUNT_CODES.SALES_REVENUE, name: 'Wholesale Medicine Sales', type: 'INCOME' },
    { code: ACCOUNT_CODES.SALES_DISCOUNT_EXPENSE, name: 'Trade Discounts & Schemes', type: 'EXPENSE' },
    { code: ACCOUNT_CODES.COST_OF_GOODS_SOLD, name: 'Cost of Goods Sold (COGS)', type: 'EXPENSE' },
    { code: ACCOUNT_CODES.PURCHASE_ACCOUNT, name: 'Pharma Purchases Account', type: 'EXPENSE' },
    { code: ACCOUNT_CODES.SALARY_EXPENSE, name: 'Staff Salaries & Incentives', type: 'EXPENSE' },
    { code: ACCOUNT_CODES.LOGISTICS_EXPENSE, name: 'Vehicle & Transport Fuel Expense', type: 'EXPENSE' },
    { code: ACCOUNT_CODES.EXPIRY_BREAKAGE_LOSS, name: 'Expired & Damaged Drugs Loss', type: 'EXPENSE' }
  ];

  const accounts = await Account.insertMany(accountsData.map(a => ({ ...a, tenantId, isSystem: true })));
  const accountMap = {};
  accounts.forEach(a => { accountMap[a.code] = a; });

  // 2. Warehouses
  console.log('[Seed] Creating Warehouses & Bins...');
  const warehouse = await Warehouse.create({
    tenantId,
    branchId,
    code: 'WH-MAIN',
    name: 'XIPRA Main Depot - Pipariya',
    location: 'Station Road, Pipariya, Dist. Narmadapuram, MP',
    bins: [
      { code: 'Bin-A1', type: 'REGULAR', temperatureClass: 'ROOM_TEMPERATURE' },
      { code: 'Bin-A2', type: 'REGULAR', temperatureClass: 'ROOM_TEMPERATURE' },
      { code: 'CHILLER-CH-01', type: 'COLD_STORAGE', temperatureClass: 'COLD_CHAIN' },
      { code: 'QUARANTINE-Q1', type: 'QUARANTINE', temperatureClass: 'ROOM_TEMPERATURE' },
      { code: 'EXPIRED-D1', type: 'EXPIRED_DUMP', temperatureClass: 'ROOM_TEMPERATURE' }
    ]
  });

  // 3. Suppliers (Pharma Manufacturers)
  console.log('[Seed] Creating Manufacturers / Suppliers...');
  const suppliersData = [
    {
      code: 'SUP-SUN',
      name: 'Sun Pharmaceutical Industries Ltd',
      gstin: '23AAACS1234D1Z8',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/IND/20B/1998/104',
      paymentTermsDays: 30,
      bankDetails: { bankName: 'SBI Bhopal', accountNo: '30012398471', ifsc: 'SBIN0001234' },
      contactPerson: 'Rajeev Malhotra',
      phone: '+91 98261 44556',
      email: 'orders.mp@sunpharma.com',
      address: 'Industrial Area, Mandideep, Bhopal, MP'
    },
    {
      code: 'SUP-CIPLA',
      name: 'Cipla Limited (Depot Indore)',
      gstin: '23AAACC1234M1Z2',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/IND/20B/2004/891',
      paymentTermsDays: 30,
      bankDetails: { bankName: 'HDFC Indore', accountNo: '50200012345678', ifsc: 'HDFC0000123' },
      contactPerson: 'Alok Saxena',
      phone: '+91 94250 88991',
      email: 'indore.depot@cipla.com',
      address: 'Sector 3, Pithampur Industrial Estate, Dhar/Indore, MP'
    },
    {
      code: 'SUP-MANKIND',
      name: 'Mankind Pharma Ltd',
      gstin: '07AAACM1234P1Z4',
      state: 'Delhi',
      stateCode: '07',
      drugLicenceNo: 'DL/ND/20B/2010/556',
      paymentTermsDays: 45,
      bankDetails: { bankName: 'ICICI Connaught Place', accountNo: '000105012345', ifsc: 'ICIC0000001' },
      contactPerson: 'Sunil Bhatia',
      phone: '+91 98110 33221',
      email: 'supply@mankindpharma.com',
      address: 'Okhla Phase III, New Delhi'
    }
  ];

  const suppliers = await Supplier.insertMany(suppliersData.map(s => ({ ...s, tenantId })));

  // 4. Products (Pharmaceuticals across schedules and cold-chain)
  console.log('[Seed] Creating Products Master...');
  const productsData = [
    {
      sku: 'AUG-625',
      name: 'Augmentin 625 Duo Tablet',
      composition: 'Amoxicillin 500mg + Potassium Clavulanate 125mg',
      manufacturer: 'GlaxoSmithKline Pharmaceuticals (GSK)',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.SCHEDULE_H1,
      packSize: '10x10 Strips',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 90,
      reorderLevel: 60
    },
    {
      sku: 'PAR-650',
      name: 'Dolo 650 Tablet',
      composition: 'Paracetamol IP 650mg',
      manufacturer: 'Micro Labs Limited',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.SCHEDULE_H,
      packSize: '15x20 Tablets',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 60,
      reorderLevel: 100
    },
    {
      sku: 'AZI-500',
      name: 'Azee 500 Tablet',
      composition: 'Azithromycin IP 500mg',
      manufacturer: 'Cipla Limited',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.SCHEDULE_H,
      packSize: '10x3 Tablets',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 90,
      reorderLevel: 50
    },
    {
      sku: 'LAN-100',
      name: 'Lantus SoloStar 100IU/ml Insulin Pen',
      composition: 'Insulin Glargine 100 IU/ml (Cold-Chain)',
      manufacturer: 'Sanofi Healthcare India',
      hsn: '3004',
      gstRate: 5,
      schedule: DRUG_SCHEDULES.SCHEDULE_H,
      packSize: '1x3ml Prefilled Pen',
      storageClass: STORAGE_CLASSES.COLD_CHAIN,
      temperatureRange: '2-8°C (DO NOT FREEZE)',
      minShelfLifeDays: 90,
      reorderLevel: 25
    },
    {
      sku: 'PAN-40',
      name: 'Pantocid 40 Tablet',
      composition: 'Pantoprazole Sodium IP 40mg',
      manufacturer: 'Sun Pharmaceutical Industries Ltd',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.SCHEDULE_H,
      packSize: '10x15 Tablets',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 60,
      reorderLevel: 80
    },
    {
      sku: 'ASC-D',
      name: 'Ascoril D Plus Cough Syrup',
      composition: 'Dextromethorphan HBr 10mg + Chlorpheniramine Maleate 2mg + Phenylephrine 5mg',
      manufacturer: 'Glenmark Pharmaceuticals Ltd',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.SCHEDULE_H,
      packSize: '100ml Bottle',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 60,
      reorderLevel: 40
    },
    {
      sku: 'COR-DX',
      name: 'Corex-T Cough Syrup (Narcotics Monitored)',
      composition: 'Codeine Phosphate 10mg + Triprolidine HCl 1.25mg',
      manufacturer: 'Pfizer Products India Pvt Ltd',
      hsn: '3004',
      gstRate: 12,
      schedule: DRUG_SCHEDULES.NARCOTICS,
      packSize: '100ml Bottle',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 120,
      reorderLevel: 20
    },
    {
      sku: 'POL-TOT',
      name: 'Polybion Total Energy Syrup',
      composition: 'Cyanocobalamin + Nicotinamide + D-Panthenol + Lysine',
      manufacturer: 'Procter & Gamble Health Ltd',
      hsn: '3004',
      gstRate: 18,
      schedule: DRUG_SCHEDULES.NONE,
      packSize: '200ml Bottle',
      storageClass: STORAGE_CLASSES.ROOM_TEMPERATURE,
      temperatureRange: '15-25°C',
      minShelfLifeDays: 60,
      reorderLevel: 30
    }
  ];

  const products = await Product.insertMany(productsData.map(p => ({ ...p, tenantId })));
  const productMap = {};
  products.forEach(p => { productMap[p.sku] = p; });

  // 5. Customers (Chemists & Hospitals in Pipariya, Sohagpur, Bankhedi)
  console.log('[Seed] Creating Customers...');
  const customersData = [
    {
      code: 'CUST-PIP-001',
      name: 'Pipariya Medicos',
      type: 'CHEMIST',
      gstin: '23ABCPP4567A1Z3',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2019/1124, MP/HOS/21B/2019/1125',
      licenceExpiry: new Date('2028-12-31'),
      creditLimitPaise: 25000000, // ₹2,50,000
      creditDays: 21,
      outstandingPaise: 3850000, // ₹38,500
      routeId: 'Route 1: Pipariya Town',
      phone: '+91 98260 55112',
      email: 'pipariyamedicos@gmail.com',
      address: 'Main Market, Station Road, Pipariya - 461775',
      pincode: '461775'
    },
    {
      code: 'CUST-PIP-002',
      name: 'Shanti Medical Stores',
      type: 'CHEMIST',
      gstin: '23AABCS8891M1Z1',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2020/2241, MP/HOS/21B/2020/2242',
      licenceExpiry: new Date('2027-09-30'),
      creditLimitPaise: 15000000, // ₹1,50,000
      creditDays: 21,
      outstandingPaise: 4200000, // ₹42,000
      routeId: 'Route 1: Pipariya Town',
      phone: '+91 75762 22091',
      email: 'shantimedical.pipariya@gmail.com',
      address: 'Mangalwara Bazar, Near Gandhi Chowk, Pipariya - 461775',
      pincode: '461775'
    },
    {
      code: 'CUST-PIP-003',
      name: 'Sanjeevani Hospital & Critical Care Pharmacy',
      type: 'HOSPITAL',
      gstin: '23AAGCS9902L1ZQ',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2021/3390, MP/HOS/21B/2021/3391',
      licenceExpiry: new Date('2029-03-31'),
      creditLimitPaise: 50000000, // ₹5,00,000
      creditDays: 30,
      outstandingPaise: 11500000, // ₹1,15,000
      routeId: 'Route 4: Pachmarhi Road & Hospitals',
      phone: '+91 75762 24500',
      email: 'pharmacy@sanjeevani-pipariya.org',
      address: 'Pachmarhi Highway Road, Pipariya - 461775',
      pincode: '461775'
    },
    {
      code: 'CUST-SOH-001',
      name: 'Maa Sharda Chemist',
      type: 'CHEMIST',
      gstin: '23AABCM3312B1Z6',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2022/4481, MP/HOS/21B/2022/4482',
      licenceExpiry: new Date('2027-05-15'),
      creditLimitPaise: 12000000, // ₹1,20,000
      creditDays: 21,
      outstandingPaise: 1800000,
      routeId: 'Route 2: Sohagpur & Semri Harchand',
      phone: '+91 94244 11223',
      email: 'maasharda.sohagpur@gmail.com',
      address: 'Subhash Ward, Main Road, Sohagpur - 461771',
      pincode: '461771'
    },
    {
      code: 'CUST-BAN-001',
      name: 'Gupta Medical Hall',
      type: 'CHEMIST',
      gstin: '23ABBPG8821C1Z4',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2020/5512, MP/HOS/21B/2020/5513',
      licenceExpiry: new Date('2028-06-30'),
      creditLimitPaise: 15000000,
      creditDays: 21,
      outstandingPaise: 2900000,
      routeId: 'Route 3: Bankhedi & Salichauka',
      phone: '+91 98270 99881',
      email: 'guptamedical.bankhedi@gmail.com',
      address: 'Near Railway Crossing, Bankhedi - 461990',
      pincode: '461990'
    },
    {
      // DEMO CUSTOMER: Expired Licence to test Drug Compliance lock
      code: 'CUST-EXP-001',
      name: 'Old Care Medical Store (Demo Expired Licence)',
      type: 'CHEMIST',
      gstin: '23AABCO9911X1Z2',
      state: 'Madhya Pradesh',
      stateCode: '23',
      drugLicenceNo: 'MP/HOS/20B/2018/0091 (EXPIRED)',
      licenceExpiry: new Date('2023-12-31'), // EXPIRED!
      creditLimitPaise: 5000000,
      creditDays: 15,
      outstandingPaise: 0,
      routeId: 'Route 1: Pipariya Town',
      phone: '+91 75762 21100',
      email: 'oldcare.demo@gmail.com',
      address: 'Purani Galla Mandi, Pipariya - 461775',
      pincode: '461775'
    }
  ];

  const customers = await Customer.insertMany(customersData.map(c => ({ ...c, tenantId, branchId })));
  const customerMap = {};
  customers.forEach(c => { customerMap[c.code] = c; });

  // 6. Batches and Stock Balances
  console.log('[Seed] Creating Batches & Initial Append-only Stock Ledger...');
  const batchesData = [
    // Augmentin 625 Duo
    {
      productId: productMap['AUG-625']._id,
      batchNo: 'AUG26A01',
      mfgDate: new Date('2026-02-15'),
      expiryDate: new Date('2028-01-31'),
      mrpPaise: 20120, // ₹201.20
      ptrPaise: 14371, // ₹143.71
      ptsPaise: 12934, // ₹129.34
      storageLocation: 'Bin-A1',
      onHand: 180,
      reserved: 20
    },
    // Paracetamol 650
    {
      productId: productMap['PAR-650']._id,
      batchNo: 'DOL26C14',
      mfgDate: new Date('2026-03-01'),
      expiryDate: new Date('2028-08-31'),
      mrpPaise: 3410, // ₹34.10
      ptrPaise: 2435, // ₹24.35
      ptsPaise: 2190, // ₹21.90
      storageLocation: 'Bin-A1',
      onHand: 350,
      reserved: 0
    },
    // Azithromycin 500
    {
      productId: productMap['AZI-500']._id,
      batchNo: 'AZE25K09',
      mfgDate: new Date('2025-11-10'),
      expiryDate: new Date('2027-10-31'),
      mrpPaise: 11950, // ₹119.50
      ptrPaise: 8535,  // ₹85.35
      ptsPaise: 7680,  // ₹76.80
      storageLocation: 'Bin-A1',
      onHand: 120,
      reserved: 10
    },
    // Lantus Insulin Cold-Chain (2-8°C)
    {
      productId: productMap['LAN-100']._id,
      batchNo: 'LAN26F02',
      mfgDate: new Date('2026-04-10'),
      expiryDate: new Date('2027-09-30'),
      mrpPaise: 82500, // ₹825.00
      ptrPaise: 66000, // ₹660.00
      ptsPaise: 59400, // ₹594.00
      storageLocation: 'CHILLER-CH-01',
      onHand: 45,
      reserved: 5
    },
    // Pantocid 40
    {
      productId: productMap['PAN-40']._id,
      batchNo: 'PAN26B22',
      mfgDate: new Date('2026-01-20'),
      expiryDate: new Date('2028-06-30'),
      mrpPaise: 15500, // ₹155.00
      ptrPaise: 11071, // ₹110.71
      ptsPaise: 9964,  // ₹99.64
      storageLocation: 'Bin-A2',
      onHand: 240,
      reserved: 0
    },
    // Ascoril D Syrup
    {
      productId: productMap['ASC-D']._id,
      batchNo: 'ASC26E05',
      mfgDate: new Date('2026-05-01'),
      expiryDate: new Date('2028-04-30'),
      mrpPaise: 12800, // ₹128.00
      ptrPaise: 9142,  // ₹91.42
      ptsPaise: 8228,  // ₹82.28
      storageLocation: 'Bin-A2',
      onHand: 95,
      reserved: 0
    },
    // Corex-T Narcotics Schedule
    {
      productId: productMap['COR-DX']._id,
      batchNo: 'COR26D19',
      mfgDate: new Date('2026-04-01'),
      expiryDate: new Date('2027-12-31'),
      mrpPaise: 17500, // ₹175.00
      ptrPaise: 12500, // ₹125.00
      ptsPaise: 11250, // ₹112.50
      storageLocation: 'Bin-A1',
      onHand: 60,
      reserved: 0
    },
    // Polybion Total
    {
      productId: productMap['POL-TOT']._id,
      batchNo: 'POL26A18',
      mfgDate: new Date('2026-01-10'),
      expiryDate: new Date('2027-12-31'),
      mrpPaise: 14500, // ₹145.00
      ptrPaise: 10357, // ₹103.57
      ptsPaise: 9321,  // ₹93.21
      storageLocation: 'Bin-A2',
      onHand: 80,
      reserved: 0
    },
    // DEMO NEAR-EXPIRY BATCH: Expiring in 45 days (Push via Trade Scheme!)
    {
      productId: productMap['AUG-625']._id,
      batchNo: 'AUG25Z99',
      mfgDate: new Date('2024-12-01'),
      expiryDate: new Date(Date.now() + 45 * 24 * 3600 * 1000), // 45 days remaining!
      mrpPaise: 19500,
      ptrPaise: 13928,
      ptsPaise: 12535,
      storageLocation: 'Bin-A1',
      onHand: 25,
      reserved: 0
    }
  ];

  const batchMap = {};

  for (const bData of batchesData) {
    const { onHand, reserved, ...batchFields } = bData;
    const batch = await Batch.create({
      ...batchFields,
      tenantId,
      branchId,
      supplierId: suppliers[0]._id
    });
    batchMap[batch.batchNo] = batch;

    // Create stock balance
    await StockBalance.create({
      tenantId,
      branchId,
      productId: batch.productId,
      batchId: batch._id,
      warehouseId: 'WH-MAIN',
      onHand,
      reserved
    });

    // Write initial append-only ledger entry
    await StockLedger.create({
      tenantId,
      branchId,
      productId: batch.productId,
      batchId: batch._id,
      batchNo: batch.batchNo,
      warehouseId: 'WH-MAIN',
      binId: batch.storageLocation,
      qtyChange: onHand,
      type: 'GRN_RECEIPT',
      refType: 'OpeningBalance',
      refId: 'OB-2026',
      refDocNo: 'OB-2026',
      unitCostPaise: batch.ptsPaise,
      balanceAfter: onHand,
      notes: 'Opening batch-tracked stock balance'
    });
  }

  // 7. Trade Schemes
  console.log('[Seed] Creating Trade Schemes...');
  await Scheme.create([
    {
      tenantId,
      name: 'Augmentin 625 Duo Monsoons Offer: Buy 10 Get 1 Free',
      productId: productMap['AUG-625']._id,
      buyQty: 10,
      freeQty: 1,
      discountPercent: 0,
      validFrom: new Date('2026-06-01'),
      validTo: new Date('2027-06-30'),
      active: true
    },
    {
      tenantId,
      name: 'Pantocid 40 High Volume Slab: 5% Cash Discount on 20+ Strips',
      productId: productMap['PAN-40']._id,
      buyQty: 20,
      freeQty: 1,
      discountPercent: 5,
      validFrom: new Date('2026-06-01'),
      validTo: new Date('2027-06-30'),
      active: true
    }
  ]);

  // 8. Logistics Routes & Vehicles
  console.log('[Seed] Creating Logistics Routes & Fleet...');
  const routesData = [
    { routeCode: 'R-PIP-01', name: 'Route 1: Pipariya Town & Mandi', description: 'Station Road, Mangalwara, Silari, Station Area', distanceKm: 15 },
    { routeCode: 'R-SOH-02', name: 'Route 2: Sohagpur & Semri Harchand', description: 'Pipariya to Sohagpur via NH-45, Semri Harchand', distanceKm: 45 },
    { routeCode: 'R-BAN-03', name: 'Route 3: Bankhedi & Salichauka', description: 'Pipariya to Bankhedi, Omar, Salichauka', distanceKm: 55 },
    { routeCode: 'R-PAC-04', name: 'Route 4: Pachmarhi Hills & Hospitals', description: 'Pipariya, Matkuli, Pachmarhi Cantt & Hospital', distanceKm: 65 }
  ];
  await Route.insertMany(routesData.map(r => ({ ...r, tenantId })));

  const vehiclesData = [
    { vehicleNo: 'MP-05-GA-4890', type: 'MINI_TRUCK', driverName: 'Suresh Kumar', driverPhone: '+91 94250 11990', isColdChainEquipped: false },
    { vehicleNo: 'MP-05-L-2311', type: 'COLD_CHAIN_VAN', driverName: 'Dinesh Yadav', driverPhone: '+91 98262 77112', isColdChainEquipped: true }
  ];
  await Vehicle.insertMany(vehiclesData.map(v => ({ ...v, tenantId })));

  // 9. Employees & HR
  console.log('[Seed] Creating Employees & Payroll Structures...');
  const employeesData = [
    {
      code: 'EMP-001',
      name: 'Ramesh Sharma',
      designation: 'Senior Medical Representative (MR)',
      department: 'SALES',
      phone: '+91 98261 22334',
      email: 'ramesh.mr@xiprapharma.com',
      salaryStructure: { basicPaise: 2500000, hraPaise: 1000000, allowancesPaise: 500000, pfPercent: 12, esiPercent: 0.75 }
    },
    {
      code: 'EMP-002',
      name: 'Mohan Verma',
      designation: 'Warehouse In-Charge & Auditor',
      department: 'WAREHOUSE',
      phone: '+91 94256 77889',
      email: 'mohan.wh@xiprapharma.com',
      salaryStructure: { basicPaise: 2000000, hraPaise: 800000, allowancesPaise: 400000, pfPercent: 12, esiPercent: 0.75 }
    },
    {
      code: 'EMP-003',
      name: 'Priya Jain',
      designation: 'Chief Accountant & GST Officer',
      department: 'ACCOUNTS',
      phone: '+91 75762 23344',
      email: 'priya.accounts@xiprapharma.com',
      salaryStructure: { basicPaise: 3000000, hraPaise: 1200000, allowancesPaise: 600000, pfPercent: 12, esiPercent: 0.75 }
    },
    {
      code: 'EMP-004',
      name: 'Suresh Kumar',
      designation: 'Lead Logistics Driver & Delivery Executive',
      department: 'LOGISTICS',
      phone: '+91 94250 11990',
      email: 'suresh.fleet@xiprapharma.com',
      salaryStructure: { basicPaise: 1500000, hraPaise: 500000, allowancesPaise: 400000, pfPercent: 12, esiPercent: 0.75 }
    }
  ];

  const employees = await Employee.insertMany(employeesData.map(e => ({ ...e, tenantId, branchId })));

  // Sales targets for Ramesh Sharma
  await SalesTarget.create({
    tenantId,
    employeeId: employees[0]._id,
    employeeName: employees[0].name,
    month: '2026-11',
    targetPaise: 100000000, // ₹10 Lakhs
    achievedPaise: 112000000, // ₹11.2 Lakhs (Target Exceeded!)
    incentivePercent: 2
  });

  // Today's attendance for field rep
  await Attendance.create({
    tenantId,
    branchId,
    employeeId: employees[0]._id,
    employeeName: employees[0].name,
    status: 'ON_DUTY_FIELD',
    checkInTime: '09:30 AM',
    fieldLocation: { latitude: 22.7562, longitude: 78.3541, address: 'Mangalwara Chowk, Pipariya' },
    chemistVisited: 'Pipariya Medicos & Shanti Medical'
  });

  // 10. Cold Chain Temperature Sensor Readings
  console.log('[Seed] Creating Cold-chain Temperature Logs...');
  await ColdChainLog.create([
    {
      tenantId,
      equipmentCode: 'CHILLER-CH-01',
      equipmentName: 'Walk-in Chiller Ch-01 (2-8°C)',
      temperatureCelsius: 4.2,
      humidityPercent: 55,
      status: 'NORMAL',
      loggedBy: 'IoT Temp Sensor Ch-01',
      notes: 'Insulin Glargine Lantus stored safely within 2-8°C'
    },
    {
      tenantId,
      equipmentCode: 'CHILLER-CH-01',
      equipmentName: 'Walk-in Chiller Ch-01 (2-8°C)',
      temperatureCelsius: 4.8,
      humidityPercent: 58,
      status: 'NORMAL',
      loggedBy: 'Manual Digital Probe - Mohan Verma',
      notes: 'Shift check verified'
    }
  ]);

  // 11. Agency Licences
  console.log('[Seed] Creating Compliance Licences...');
  await Licence.create([
    {
      tenantId,
      branchId,
      ownerType: 'AGENCY',
      ownerId: 'XIPRA-PIPARIYA',
      ownerName: 'XIPRA Pharma, Pipariya',
      licenceType: '20B',
      licenceNo: 'MP/HOS/20B/2021/0458',
      validFrom: new Date('2021-04-01'),
      validTo: new Date('2029-03-31'),
      status: 'ACTIVE'
    },
    {
      tenantId,
      branchId,
      ownerType: 'AGENCY',
      ownerId: 'XIPRA-PIPARIYA',
      ownerName: 'XIPRA Pharma, Pipariya',
      licenceType: '21B',
      licenceNo: 'MP/HOS/21B/2021/0459',
      validFrom: new Date('2021-04-01'),
      validTo: new Date('2029-03-31'),
      status: 'ACTIVE'
    },
    {
      tenantId,
      branchId,
      ownerType: 'AGENCY',
      ownerId: 'XIPRA-PIPARIYA',
      ownerName: 'XIPRA Pharma, Pipariya',
      licenceType: 'FSSAI',
      licenceNo: '11421850000123',
      validFrom: new Date('2021-04-01'),
      validTo: new Date('2028-03-31'),
      status: 'ACTIVE'
    }
  ]);

  // 12. Users for all Roles
  console.log('[Seed] Creating Users for all ERP Roles...');
  const defaultPasswordHash = await bcrypt.hash('Xipra@123', 10);

  const usersData = [
    {
      name: 'Karan Prajapati (Owner & Director)',
      email: 'admin@xiprapharma.com',
      role: ROLES.OWNER_ADMIN,
      phone: '+91 98260 12345',
      twoFactorEnabled: true
    },
    {
      name: 'Ramesh Sharma (Field Sales MR)',
      email: 'sales@xiprapharma.com',
      role: ROLES.SALES_REP,
      phone: '+91 98261 22334'
    },
    {
      name: 'Mohan Verma (Warehouse Staff)',
      email: 'warehouse@xiprapharma.com',
      role: ROLES.WAREHOUSE_STAFF,
      phone: '+91 94256 77889'
    },
    {
      name: 'Priya Jain (Accounts & Finance Head)',
      email: 'accounts@xiprapharma.com',
      role: ROLES.ACCOUNTS_FINANCE,
      phone: '+91 75762 23344',
      twoFactorEnabled: true
    },
    {
      name: 'Anand Mishra (Purchase Officer)',
      email: 'purchase@xiprapharma.com',
      role: ROLES.PURCHASE_MANAGER,
      phone: '+91 98263 44112'
    },
    {
      name: 'Meena Rathore (HR Officer)',
      email: 'hr@xiprapharma.com',
      role: ROLES.HR_MANAGER,
      phone: '+91 94251 55667'
    },
    {
      name: 'Dr. Vivek Soni (Pipariya Medicos Portal)',
      email: 'chemist@pipariyamedicos.com',
      role: ROLES.CHEMIST_PORTAL,
      phone: '+91 98260 55112',
      customerId: customerMap['CUST-PIP-001']._id
    }
  ];

  await User.insertMany(usersData.map(u => ({
    ...u,
    tenantId,
    branchIds: [branchId],
    passwordHash: defaultPasswordHash,
    status: 'ACTIVE'
  })));

  // 13. Pre-create realistic completed Sales Order & GST Tax Invoice with Schedule H Register Entry
  console.log('[Seed] Creating Completed Invoice & Schedule H Register Sample...');
  const sampleCustomer = customerMap['CUST-PIP-001'];
  const sampleBatchAug = batchMap['AUG26A01'];
  const sampleBatchDolo = batchMap['DOL26C14'];

  const line1Taxable = 20 * sampleBatchAug.ptrPaise; // 20 * 14371 = 287420 paise
  const line1Gst = calculateGST({ taxableAmountPaise: line1Taxable, gstRate: 12, buyerStateCode: '23' });

  const line2Taxable = 30 * sampleBatchDolo.ptrPaise; // 30 * 2435 = 73050 paise
  const line2Gst = calculateGST({ taxableAmountPaise: line2Taxable, gstRate: 12, buyerStateCode: '23' });

  const grandTaxable = line1Taxable + line2Taxable;
  const grandCgst = line1Gst.cgstPaise + line2Gst.cgstPaise;
  const grandSgst = line1Gst.sgstPaise + line2Gst.sgstPaise;
  const grandTotalTax = grandCgst + grandSgst;
  const invoiceGrandTotal = grandTaxable + grandTotalTax;

  const sampleInvoiceNo = 'XIPRA/26-27/INV-00001';
  const sampleIRN = generateEInvoiceIRN(sampleInvoiceNo, sampleCustomer.gstin, new Date().toISOString());

  const sampleInvoice = await Invoice.create({
    tenantId,
    branchId,
    invoiceNo: sampleInvoiceNo,
    orderNo: 'XIPRA/26-27/SO-00001',
    date: new Date('2026-11-20'),
    dueDate: new Date('2026-12-11'),
    customerId: sampleCustomer._id,
    customerName: sampleCustomer.name,
    customerGSTIN: sampleCustomer.gstin,
    customerLicenceNo: sampleCustomer.drugLicenceNo,
    buyerStateCode: '23',
    lines: [
      {
        productId: productMap['AUG-625']._id,
        productName: 'Augmentin 625 Duo Tablet',
        hsn: '3004',
        schedule: DRUG_SCHEDULES.SCHEDULE_H1,
        batchId: sampleBatchAug._id,
        batchNo: sampleBatchAug.batchNo,
        expiryDate: sampleBatchAug.expiryDate,
        qty: 20,
        bonusQty: 2, // 10+1 scheme gave 2 free
        mrpPaise: sampleBatchAug.mrpPaise,
        ratePaise: sampleBatchAug.ptrPaise,
        taxableAmountPaise: line1Taxable,
        gstRate: 12,
        cgstPaise: line1Gst.cgstPaise,
        sgstPaise: line1Gst.sgstPaise,
        totalTaxPaise: line1Gst.totalTaxPaise,
        grandTotalPaise: line1Gst.grandTotalPaise
      },
      {
        productId: productMap['PAR-650']._id,
        productName: 'Dolo 650 Tablet',
        hsn: '3004',
        schedule: DRUG_SCHEDULES.SCHEDULE_H,
        batchId: sampleBatchDolo._id,
        batchNo: sampleBatchDolo.batchNo,
        expiryDate: sampleBatchDolo.expiryDate,
        qty: 30,
        bonusQty: 0,
        mrpPaise: sampleBatchDolo.mrpPaise,
        ratePaise: sampleBatchDolo.ptrPaise,
        taxableAmountPaise: line2Taxable,
        gstRate: 12,
        cgstPaise: line2Gst.cgstPaise,
        sgstPaise: line2Gst.sgstPaise,
        totalTaxPaise: line2Gst.totalTaxPaise,
        grandTotalPaise: line2Gst.grandTotalPaise
      }
    ],
    taxableAmountPaise: grandTaxable,
    cgstPaise: grandCgst,
    sgstPaise: grandSgst,
    igstPaise: 0,
    totalTaxPaise: grandTotalTax,
    grandTotalPaise: invoiceGrandTotal,
    paidAmountPaise: 0,
    status: 'ISSUED',
    irn: sampleIRN
  });

  // Schedule H Register Entry
  await ScheduleHRegister.create({
    tenantId,
    branchId,
    date: new Date('2026-11-20'),
    invoiceId: sampleInvoice._id,
    invoiceNo: sampleInvoice.invoiceNo,
    customerId: sampleCustomer._id,
    customerName: sampleCustomer.name,
    customerLicenceNo: sampleCustomer.drugLicenceNo,
    doctorName: 'Dr. S. K. Gupta, MBBS (Reg. 4412/MP)',
    patientName: 'Prescription Batch Dispense',
    productId: productMap['AUG-625']._id,
    productName: 'Augmentin 625 Duo Tablet',
    composition: productMap['AUG-625'].composition,
    drugSchedule: DRUG_SCHEDULES.SCHEDULE_H1,
    batchNo: sampleBatchAug.batchNo,
    expiryDate: sampleBatchAug.expiryDate,
    qty: 22
  });

  // Post Balanced Double-Entry Journal for Sample Invoice:
  // Debit: Accounts Receivable (Pipariya Medicos) = invoiceGrandTotal
  // Credit: Sales Revenue = grandTaxable
  // Credit: Output CGST = grandCgst
  // Credit: Output SGST = grandSgst
  const arAcc = accountMap[ACCOUNT_CODES.ACCOUNTS_RECEIVABLE];
  const salesAcc = accountMap[ACCOUNT_CODES.SALES_REVENUE];
  const cgstAcc = accountMap[ACCOUNT_CODES.OUTPUT_CGST];
  const sgstAcc = accountMap[ACCOUNT_CODES.OUTPUT_SGST];

  await JournalEntry.create({
    tenantId,
    branchId,
    entryNo: 'XIPRA/26-27/JV-00001',
    date: new Date('2026-11-20'),
    refType: 'INVOICE',
    refId: sampleInvoice._id.toString(),
    refDocNo: sampleInvoice.invoiceNo,
    narration: `Tax Invoice ${sampleInvoice.invoiceNo} issued to Pipariya Medicos`,
    lines: [
      {
        accountId: arAcc._id,
        accountCode: arAcc.code,
        accountName: `${arAcc.name} - Pipariya Medicos`,
        debitPaise: invoiceGrandTotal,
        creditPaise: 0,
        partyId: sampleCustomer._id.toString(),
        partyType: 'CUSTOMER'
      },
      {
        accountId: salesAcc._id,
        accountCode: salesAcc.code,
        accountName: salesAcc.name,
        debitPaise: 0,
        creditPaise: grandTaxable
      },
      {
        accountId: cgstAcc._id,
        accountCode: cgstAcc.code,
        accountName: cgstAcc.name,
        debitPaise: 0,
        creditPaise: grandCgst
      },
      {
        accountId: sgstAcc._id,
        accountCode: sgstAcc.code,
        accountName: sgstAcc.name,
        debitPaise: 0,
        creditPaise: grandSgst
      }
    ],
    totalDebitPaise: invoiceGrandTotal,
    totalCreditPaise: invoiceGrandTotal
  });

  // Sample Dispatch & Proof of Delivery
  await DeliveryChallan.create({
    tenantId,
    challanNo: 'XIPRA/26-27/DC-00001',
    invoiceId: sampleInvoice._id,
    invoiceNo: sampleInvoice.invoiceNo,
    customerId: sampleCustomer._id,
    customerName: sampleCustomer.name,
    vehicleNo: 'MP-05-GA-4890',
    dispatchedAt: new Date('2026-11-20T10:00:00Z'),
    deliveredAt: new Date('2026-11-20T11:45:00Z'),
    podSignature: 'Dr. Vivek Soni (Stamp & Sign)',
    podReceiverName: 'Dr. Vivek Soni, Chemist Owner'
  });

  // Notification Log
  await NotificationLog.create({
    tenantId,
    channel: 'WHATSAPP',
    recipient: '+91 98260 55112',
    templateName: 'INVOICE_GENERATED',
    message: `Dear Pipariya Medicos, your Tax Invoice ${sampleInvoiceNo} for Rs. ${(invoiceGrandTotal / 100).toFixed(2)} has been issued by XIPRA Pharma, Pipariya. Goods dispatched via MP-05-GA-4890. View details: https://erp.xiprapharma.com/inv/${sampleInvoiceNo}`,
    refDocNo: sampleInvoiceNo,
    status: 'DELIVERED'
  });

  console.log('------------------------------------------------------------');
  console.log('✅ XIPRA Pharma, Pipariya: ERP Seed Database Successfully Populated!');
  console.log('------------------------------------------------------------');
  console.log('Primary Users created (Password: Xipra@123):');
  console.log('• Owner/Admin:         admin@xiprapharma.com');
  console.log('• Sales Rep / Field:   sales@xiprapharma.com');
  console.log('• Warehouse Staff:     warehouse@xiprapharma.com');
  console.log('• Accounts & Finance:  accounts@xiprapharma.com');
  console.log('• Purchase Manager:    purchase@xiprapharma.com');
  console.log('• HR Manager:          hr@xiprapharma.com');
  console.log('• Chemist Portal:      chemist@pipariyamedicos.com');
  console.log('------------------------------------------------------------');

  process.exit(0);
};

seedData().catch((err) => {
  console.error('[Seed Error]:', err);
  process.exit(1);
});
