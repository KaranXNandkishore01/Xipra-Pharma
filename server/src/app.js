const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const errorHandler = require('./common/middleware/error.middleware');

// Route modules
const authRoutes = require('./modules/auth/auth.routes');
const masterRoutes = require('./modules/master/master.routes');
const salesRoutes = require('./modules/sales/sales.routes');
const purchaseRoutes = require('./modules/purchase/purchase.routes');
const inventoryRoutes = require('./modules/inventory/inventory.routes');
const returnsRoutes = require('./modules/returns/returns.routes');
const financeRoutes = require('./modules/finance/finance.routes');
const logisticsRoutes = require('./modules/logistics/logistics.routes');
const hrRoutes = require('./modules/hr/hr.routes');
const complianceRoutes = require('./modules/compliance/compliance.routes');
const reportsRoutes = require('./modules/reports/reports.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');

const app = express();

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: false // Allow inline scripts for development and preview
}));

app.use(cors({
  origin: true,
  credentials: true
}));

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (config.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' }
});
app.use('/api/', apiLimiter);

// Health Check
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'XIPRA Pharma, Pipariya ERP API',
    tenant: config.DEFAULT_TENANT_ID,
    timestamp: new Date().toISOString(),
    agency: config.AGENCY_INFO
  });
});

// Mount Module Routes under /api/v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/master', masterRoutes);
app.use('/api/v1/sales', salesRoutes);
app.use('/api/v1/purchase', purchaseRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/returns', returnsRoutes);
app.use('/api/v1/finance', financeRoutes);
app.use('/api/v1/logistics', logisticsRoutes);
app.use('/api/v1/hr', hrRoutes);
app.use('/api/v1/compliance', complianceRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1', notificationsRoutes);

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
