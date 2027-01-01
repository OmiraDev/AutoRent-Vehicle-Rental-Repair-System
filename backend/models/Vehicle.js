const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    registrationNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1990, max: 2030 },
    type: { type: String, required: true, enum: ['Sedan', 'SUV', 'Hatchback', 'Van', 'Truck'] },
    transmission: { type: String, required: true, enum: ['Automatic', 'Manual'] },
    dailyRate: { type: Number, required: true, min: 1 },
    mileage: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Available', 'Rented', 'Maintenance'], default: 'Available' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
