const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    licenseNumber: {
      type: String,
      required: [true, 'License number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    licenseExpiry: {
      type: String,
      required: [true, 'License expiry date is required']
    },
    experienceYears: {
      type: Number,
      default: 1,
      min: [0, 'Experience cannot be negative']
    },
    address: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['Available', 'On Trip', 'Off Duty'],
      default: 'Available'
    },
    assignedBus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Driver', driverSchema, 'drivers');

