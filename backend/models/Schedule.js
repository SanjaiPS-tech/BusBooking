const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: [true, 'Bus is required']
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: [true, 'Route is required']
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Driver',
      default: null
    },
    journeyDate: {
      type: String,
      required: [true, 'Journey date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Journey date must be YYYY-MM-DD']
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required'],
      trim: true
    },
    arrivalTime: {
      type: String,
      required: [true, 'Arrival time is required'],
      trim: true
    },
    fare: {
      type: Number,
      required: [true, 'Fare is required'],
      min: [1, 'Fare must be at least 1']
    },
    tripStatus: {
      type: String,
      enum: ['Scheduled', 'Boarding', 'In Transit', 'Completed', 'Delayed', 'Cancelled'],
      default: 'Scheduled'
    },
    totalSeats: {
      type: Number,
      required: true,
      default: 32
    },
    availableSeats: {
      type: Number,
      required: true,
      default: 32
    }
  },
  {
    timestamps: true
  }
);

scheduleSchema.index({ journeyDate: 1, route: 1 });

module.exports = mongoose.model('Schedule', scheduleSchema, 'schedules');

