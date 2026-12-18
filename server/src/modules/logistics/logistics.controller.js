const { Route, Vehicle, Shipment } = require('./logistics.model');
const { getNextSequence } = require('../../common/utils/counter');
const { logAudit } = require('../compliance/compliance.service');

// Routes
const getRoutes = async (req, res, next) => {
  try {
    const routes = await Route.find({ tenantId: req.user.tenantId });
    res.json({ success: true, data: routes });
  } catch (err) {
    next(err);
  }
};

const createRoute = async (req, res, next) => {
  try {
    const route = await Route.create({ ...req.body, tenantId: req.user.tenantId });
    res.status(201).json({ success: true, data: route });
  } catch (err) {
    next(err);
  }
};

// Vehicles
const getVehicles = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ tenantId: req.user.tenantId });
    res.json({ success: true, data: vehicles });
  } catch (err) {
    next(err);
  }
};

const createVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.create({ ...req.body, tenantId: req.user.tenantId });
    res.status(201).json({ success: true, data: vehicle });
  } catch (err) {
    next(err);
  }
};

// Shipments
const getShipments = async (req, res, next) => {
  try {
    const shipments = await Shipment.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });
    res.json({ success: true, data: shipments });
  } catch (err) {
    next(err);
  }
};

const createShipment = async (req, res, next) => {
  try {
    const { routeCode, routeName, vehicleNo, driverName, driverPhone, stops } = req.body;
    const shipmentNo = await getNextSequence({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      docType: 'SHP'
    });

    const shipment = await Shipment.create({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      shipmentNo,
      routeCode,
      routeName,
      vehicleNo,
      driverName,
      driverPhone,
      stops: stops.map(s => ({ ...s, status: 'PENDING' })),
      status: 'IN_TRANSIT'
    });

    res.status(201).json({ success: true, data: shipment });
  } catch (err) {
    next(err);
  }
};

// Record Proof of Delivery (POD)
const recordPOD = async (req, res, next) => {
  try {
    const { id, stopIndex } = req.params;
    const { podSignature, podReceiverName, podNotes } = req.body;

    const shipment = await Shipment.findById(id);
    if (!shipment) return res.status(404).json({ success: false, error: 'Shipment not found' });

    const idx = parseInt(stopIndex, 10);
    if (!shipment.stops[idx]) {
      return res.status(404).json({ success: false, error: 'Stop not found in shipment' });
    }

    shipment.stops[idx].status = 'DELIVERED';
    shipment.stops[idx].deliveredAt = new Date();
    shipment.stops[idx].podSignature = podSignature || 'Digital Ack';
    shipment.stops[idx].podReceiverName = podReceiverName || 'Chemist In-Charge';
    shipment.stops[idx].podNotes = podNotes;

    // Check if all stops delivered
    const allDelivered = shipment.stops.every(s => s.status === 'DELIVERED');
    if (allDelivered) {
      shipment.status = 'COMPLETED';
    }

    await shipment.save();

    await logAudit({
      tenantId: req.user.tenantId,
      branchId: req.user.branchId,
      actorId: req.user.userId,
      actorName: req.user.name,
      action: 'POD_RECORDED',
      entity: 'Shipment',
      entityId: shipment._id,
      after: { shipmentNo: shipment.shipmentNo, invoiceNo: shipment.stops[idx].invoiceNo, receiver: podReceiverName }
    });

    res.json({ success: true, data: shipment });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRoutes,
  createRoute,
  getVehicles,
  createVehicle,
  getShipments,
  createShipment,
  recordPOD
};
