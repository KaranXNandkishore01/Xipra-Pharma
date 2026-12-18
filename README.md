# XIPRA Pharma, Pipariya — Distribution ERP (MERN)

End-to-end pharmaceutical distribution ERP for **XIPRA Pharma, Pipariya (Madhya Pradesh)** built on **MongoDB, Express, React (TypeScript + Tailwind CSS), and Node.js**.

## Key Capabilities
- **FEFO Batch Allocation**: First-Expiry-First-Out stock reservation with configurable minimum shelf-life thresholds.
- **Drugs & Cosmetics Act Compliance**: Customer 20B/21B drug licence expiry blocking for Schedule H, H1, X, and Narcotics drugs, plus automated Schedule H/H1 registers.
- **Indian GST & E-Invoicing**: HSN-wise CGST/SGST/IGST calculation, simulated IRN & E-Way Bill generation, GSTR-1 summary, and Tally XML voucher export.
- **Append-Only Stock Ledger**: Immutable stock movement ledger (`StockLedger`) paired with materialized `StockBalance` (zero negative stock enforced).
- **Double-Entry Accounting**: Balanced journal entries (`debits === credits`) posted automatically on invoices, receipts, GRNs, returns, and payroll; live Trial Balance, P&L, Balance Sheet, and 0–90+ day receivables ageing.
- **Cold-Chain Surveillance**: 2–8°C chiller temperature logging and breach status tracking.
- **Procurement & 3-Way Match**: Purchase Orders, GRNs with batch/expiry capture, damaged stock quarantine, and PO–GRN–Invoice matching.
- **Logistics & HR**: Route/vehicle dispatch with digital Proof of Delivery (POD), field rep geo-attendance, sales targets, and monthly payroll with PF/ESI deductions.
- **Chemist Self-Service Portal**: Online wholesale ordering, invoice viewing, and UPI payment simulation.

## Local Setup

### 1. Start MongoDB
Ensure MongoDB is running on `127.0.0.1:27017`.

### 2. Backend (`server/`)
```bash
cd server
pnpm install
pnpm run seed   # Populates sample masters, batches, COA, and demo users
pnpm run dev    # Starts Express API on http://localhost:5100/api/v1
```

### 3. Frontend (`client/`)
```bash
cd client
pnpm install
pnpm run dev    # Starts Vite dev server (proxies /api -> http://127.0.0.1:5100)
```

### 4. Demo Accounts (Password: `Xipra@123`)
| Role | Email |
| --- | --- |
| Owner / Admin | `admin@xiprapharma.com` |
| Sales Rep (MR) | `sales@xiprapharma.com` |
| Warehouse Staff | `warehouse@xiprapharma.com` |
| Accounts & Finance | `accounts@xiprapharma.com` |
| Purchase Manager | `purchase@xiprapharma.com` |
| HR Manager | `hr@xiprapharma.com` |
| Chemist Portal | `chemist@pipariyamedicos.com` |
