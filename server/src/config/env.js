const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5100,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/xipra_pharma',
  JWT_SECRET: process.env.JWT_SECRET || 'xipra_pharma_jwt_secret_super_secure_key_2026',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'xipra_pharma_refresh_secret_secure_2026',
  JWT_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
  DEFAULT_TENANT_ID: 'tenant-xipra-pipariya',
  DEFAULT_BRANCH_ID: 'branch-pipariya-main',
  AGENCY_INFO: {
    name: 'XIPRA Pharma, Pipariya',
    subtitle: 'Wholesale Drug & Surgical Distributors',
    address: 'Station Road, Pipariya, Dist. Narmadapuram (Hoshangabad), MP - 461775',
    state: 'Madhya Pradesh',
    stateCode: '23',
    gstin: '23AABCX1234D1Z5',
    dl20b: 'MP/HOS/20B/2021/0458',
    dl21b: 'MP/HOS/21B/2021/0459',
    fssai: '11421850000123',
    email: 'contact@xiprapharma.com',
    phone: '+91 7576 222345 / +91 98260 12345'
  }
};
