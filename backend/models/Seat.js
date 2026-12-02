const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: true
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: true
    },
    seatNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    row: {
      type: Number,
      required: true
    },
    column: {
      type: Number,
      required: true
    },
    seatType: {
      type: String,
      enum: ['Window', 'Aisle', 'Sleeper'],
      default: 'Window'
    },
    deck: {
      type: String,
      enum: ['Lower', 'Upper'],
      default: 'Lower'
    },
    status: {
      type: String,
      enum: ['Available', 'Booked', 'Blocked'],
      default: 'Available'
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    }
  },
  {
    timestamps: true
  }
);

seatSchema.index({ schedule: 1, seatNumber: 1 }, { unique: true });

module.exports = mongoose.model('Seat', seatSchema, 'seats');

