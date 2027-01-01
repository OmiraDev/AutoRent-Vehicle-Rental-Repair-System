const vehicleService = require("../services/vehicleService");

function handleError(res, err) {
  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid vehicle ID" });
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "Registration number already exists" });
  }
  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? "Internal server error" : err.message,
  });
}

async function create(req, res) {
  try {
    const vehicle = await vehicleService.createVehicle(req.body);
    return res.status(201).json({ success: true, data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function list(req, res) {
  try {
    const vehicles = await vehicleService.listVehicles(req.query);
    const items = Array.isArray(vehicles) ? vehicles : (vehicles && vehicles.data) || [];
    return res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
}

async function getById(req, res) {
  try {
    const vehicle = await vehicleService.getVehicleById(req.params.id);
    return res.status(200).json({ success: true, data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function update(req, res) {
  try {
    const vehicle = await vehicleService.updateVehicle(req.params.id, req.body);
    return res.status(200).json({ success: true, data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function remove(req, res) {
  try {
    await vehicleService.deleteVehicle(req.params.id);
    return res.status(200).json({ success: true, message: "Vehicle deleted successfully" });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { create, list, getById, update, remove };
