const vehicleService = require('../services/vehicleService');

function handleError(res, err) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid vehicle ID' });
  if (err.code === 11000) return res.status(409).json({ message: 'Registration number already exists' });
  const status = err.status || 500;
  return res.status(status).json({ message: status === 500 ? 'Internal server error' : err.message });
}

async function create(req, res) {
  try {
    const vehicle = await vehicleService.createVehicle(req.body);
    return res.status(201).json({ data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function list(req, res)  {
  try {
    const vehicles = await vehicleService.listVehicles(req.query);
    return res.status(200).json({ data: vehicles });
  } catch (err) {
    return handleError(res, err);
  }
}

async function getById(req, res)  {
  try {
    const vehicle = await vehicleService.getVihicleById(req.params.id);
    return res.status(200).json({ data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function update(req, res) {
  try {
    const vehicle = await vehicleService.updateVehicle(req.params.id, req.body);
    return res.status(200).json({ data: vehicle });
  } catch (err) {
    return handleError(res, err);
  }
}

async function remove(req, res) {
  try {
    await vehicleService.deleteVehicle(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { create, list, getById, update, remove };
