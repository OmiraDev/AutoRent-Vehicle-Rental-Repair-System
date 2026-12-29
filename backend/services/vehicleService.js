const Vehicle = require("../models/Vehicle");

const LIST_FIELDS = [
  "brand",
  "model",
  "year",
  "type",
  "transmission",
  "dailyRate",
  "mileage",
  "imageUrl",
  "status",
];

async function createVehicle(data) {
  const vehicle = new Vehicle({
    registrationNumber: String(data.registrationNumber || "").trim().toUpperCase(),
    brand: data.brand,
    model: data.model,
    year: data.year,
    type: data.type,
    transmission: data.transmission,
    dailyRate: data.dailyRate,
    mileage: data.mileage,
    imageUrl: data.imageUrl || "",
    status: data.status || "Available",
  });
  return vehicle.save();
}

async function listVehicles(query = {}) {
  const filter = {};
  if (query.registrationNumber) {
    filter.registrationNumber = String(query.registrationNumber).trim().toUpperCase();
  }
  if (query.brand) filter.brand = new RegExp(query.brand, "i");
  if (query.model) filter.model = new RegExp(query.model, "i");
  if (query.type) filter.type = query.type;
  if (query.transmission) filter.transmission = query.transmission;
  if (query.status) filter.status = query.status;
  if (query.minRate || query.maxRate) {
    filter.dailyRate = {};
    if (query.minRate && !Number.isNaN(Number(query.minRate))) filter.dailyRate.$gte = Number(query.minRate);
    if (query.maxRate && !Number.isNaN(Number(query.maxRate))) filter.dailyRate.$lte = Number(query.maxRate);
  }
  if (query.search) {
    const reg = new RegExp(query.search, "i");
    filter.$or = [
      { registrationNumber: reg },
      { brand: reg },
      { model: reg },
    ];
  }
  return Vehicle.find(filter).sort({ createdAt: -1 });
}

async function getVehicleById(id) {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) {
    const err = new Error("Vehicle not found");
    err.status = 404;
    throw err;
  }
  return vehicle;
}

async function updateVehicle(id, data) {
  const payload = {};
  for (const key of LIST_FIELDS) {
    if (data[key] !== undefined) payload[key] = data[key];
  }
  if (data.registrationNumber !== undefined) {
    payload.registrationNumber = String(data.registrationNumber).trim().toUpperCase();
  }
  const vehicle = await Vehicle.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
  if (!vehicle) {
    const err = new Error("Vehicle not found");
    err.status = 404;
    throw err;
  }
  return vehicle;
}

async function assertNoVehicleReferences(id, referenceChecks = []) {
  for (const check of referenceChecks) {
    if (typeof check !== "function") continue;
    const count = await check(id);
    if (count > 0) {
      const err = new Error("Cannot delete vehicle with linked records");
      err.status = 409;
      throw err;
    }
  }
}

async function deleteVehicle(id, options = {}) {
  await assertNoVehicleReferences(id, options.referenceChecks);
  const vehicle = await Vehicle.findByIdAndDelete(id);
  if (!vehicle) {
    const err = new Error("Vehicle not found");
    err.status = 404;
    throw err;
  }
  return vehicle;
}

module.exports = {
  createVehicle,
  listVehicles,
  getVehicleById,
  updateVehicle,
  deleteVehicle,
};
