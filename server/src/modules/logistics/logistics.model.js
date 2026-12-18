const mongoose = require('mongoose');

// Delivery Route
const RouteSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  routeCode: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  deliveryDays: [{ type: String }], // 'Monday', 'Thursday' etc.
  distanceKm: { type: Number, default: 30 }
}, { timestamps: true });

// Logistics Fleet Vehicle
const VehicleSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya' },
  vehicleNo: { type: String, required: true },
  type: { type: String, enum: ['MINI_TRUCK', 'COLD_CHAIN_VAN', 'TWO_WHEELER'], default: 'MINI_TRUCK' },
  driverName: { type: String, required: true },
  driverPhone: { type: String, required: true },
  isColdChainEquipped: { type: Boolean, default: false },
  active: { type: Boolean, default: true }
}, { timestamps: true });

// Dispatch Shipment
const ShipmentSchema = new mongoose.Schema({
  tenantId: { type: String, required: true, default: 'tenant-xipra-pipariya', index: true },
  branchId: { type: String, required: true, default: 'branch-pipariya-main' },
  shipmentNo: { type: String, required: true },
  routeCode: { type: String, required: true },
  routeName: { type: String, required: true },
  vehicleNo: { type: String, required: true },
  driverName: { type: String, required: true },
  driverPhone: { type: String },
  dispatchDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['ASSIGNED', 'IN_TRANSIT', 'COMPLETED'], default: 'IN_TRANSIT' },
  stops: [{
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
    invoiceNo: { type: String, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    customerName: { type: String, required: true },
    address: { type: String },
    grandTotalPaise: { type: Number, required: true },
    status: { type: String, enum: ['PENDING', 'DELIVERED', 'UNDELIVERED'], default: 'PENDING' },
    deliveredAt: { type: Date },
    podSignature: { type: String },
    podReceiverName: { type: String },
    podNotes: { type: String }
  }]
}, { timestamps: true });

const Route = mongoose.model('Route', RouteSchema);
const Vehicle = mongoose.model('Vehicle', VehicleSchema);
const Shipment = mongoose.model('Shipment', ShipmentSchema);

module.exports = {
  Route,
  Vehicle,
  Shipment
};
