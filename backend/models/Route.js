const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    routeName: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true
    },
    source: {
      type: String,
      required: [true, 'Source city is required'],
      trim: true
    },
    destination: {
      type: String,
      required: [true, 'Destination city is required'],
      trim: true
    },
    distanceKm: {
      type: Number,
      required: [true, 'Distance is required'],
      min: [1, 'Distance must be positive']
    },
    duration: {
      type: String,
      required: [true, 'Estimated duration is required'],
      trim: true
    },
    stops: {
      type: [String],
      default: []
    },
    baseFare: {
      type: Number,
      required: [true, 'Base fare is required'],
      min: [1, 'Base fare must be positive']
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Route', routeSchema, 'routes');

