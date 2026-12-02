const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busNumber: {
      type: String,
      required: [true, 'Bus number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    busName: {
      type: String,
      required: [true, 'Bus name is required'],
      trim: true
    },
    busType: {
      type: String,
      enum: ['AC Sleeper', 'AC Seater', 'Non-AC Seater', 'Luxury Volvo', 'Mini Bus'],
      default: 'AC Seater'
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [8, 'Bus must have at least 8 seats'],
      max: [60, 'Bus cannot exceed 60 seats'],
      default: 32
    },
    amenities: {
      type: [String],
      default: ['WiFi', 'AC', 'Charging Port']
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null
    },
    status: {
      type: String,
      enum: ['Active', 'Maintenance', 'Inactive'],
      default: 'Active'
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Bus', busSchema, 'buses');

