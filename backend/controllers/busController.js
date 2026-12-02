const Bus = require('../models/Bus');
const Driver = require('../models/Driver');

const getAllBuses = async (req, res, next) => {
  try {
    const buses = await Bus.find()
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name email phone' }
      })
      .sort({ createdAt: -1 });
    return res.json({ buses });
  } catch (error) {
    return next(error);
  }
};

const getBusById = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id).populate({
      path: 'driver',
      populate: { path: 'user', select: 'name email phone' }
    });
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }
    return res.json({ bus });
  } catch (error) {
    return next(error);
  }
};

const createBus = async (req, res, next) => {
  try {
    const { busNumber, busName, busType, totalSeats, amenities, driver, status, notes } = req.body;

    if (!busNumber || !busName || !totalSeats) {
      return res.status(400).json({ message: 'Bus number, bus name, and total seats are required' });
    }

    const parsedAmenities = Array.isArray(amenities)
      ? amenities
      : typeof amenities === 'string'
        ? amenities.split(',').map((item) => item.trim()).filter(Boolean)
        : ['WiFi', 'AC', 'Charging Port'];

    const bus = await Bus.create({
      busNumber: busNumber.trim().toUpperCase(),
      busName: busName.trim(),
      busType: busType || 'AC Seater',
      totalSeats: Number(totalSeats),
      amenities: parsedAmenities,
      driver: driver || null,
      status: status || 'Active',
      notes: notes || ''
    });

    if (driver) {
      await Driver.findByIdAndUpdate(driver, { assignedBus: bus._id });
    }

    const populatedBus = await Bus.findById(bus._id).populate({
      path: 'driver',
      populate: { path: 'user', select: 'name email phone' }
    });

    return res.status(201).json({ message: 'Bus created successfully', bus: populatedBus });
  } catch (error) {
    return next(error);
  }
};

const updateBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    const { busNumber, busName, busType, totalSeats, amenities, driver, status, notes } = req.body;
    const previousDriverId = bus.driver ? bus.driver.toString() : null;

    if (busNumber !== undefined) bus.busNumber = busNumber.trim().toUpperCase();
    if (busName !== undefined) bus.busName = busName.trim();
    if (busType !== undefined) bus.busType = busType;
    if (totalSeats !== undefined) bus.totalSeats = Number(totalSeats);
    if (amenities !== undefined) {
      bus.amenities = Array.isArray(amenities)
        ? amenities
        : amenities.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (driver !== undefined) bus.driver = driver || null;
    if (status !== undefined) bus.status = status;
    if (notes !== undefined) bus.notes = notes;

    await bus.save();

    if (previousDriverId && previousDriverId !== (driver || null)) {
      await Driver.findByIdAndUpdate(previousDriverId, { assignedBus: null });
    }
    if (driver) {
      await Driver.findByIdAndUpdate(driver, { assignedBus: bus._id });
    }

    const updatedBus = await Bus.findById(bus._id).populate({
      path: 'driver',
      populate: { path: 'user', select: 'name email phone' }
    });

    return res.json({ message: 'Bus updated successfully', bus: updatedBus });
  } catch (error) {
    return next(error);
  }
};

const deleteBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    if (bus.driver) {
      await Driver.findByIdAndUpdate(bus.driver, { assignedBus: null });
    }

    await bus.deleteOne();
    return res.json({ message: 'Bus deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

const getDriverBuses = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const buses = await Bus.find({
      $or: [{ driver: driver._id }, { _id: driver.assignedBus }]
    }).populate({
      path: 'driver',
      populate: { path: 'user', select: 'name email phone' }
    });

    return res.json({ driver, buses });
  } catch (error) {
    return next(error);
  }
};

const updateDriverBusDetails = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({ message: 'Bus not found' });
    }

    const isAssigned =
      (bus.driver && bus.driver.toString() === driver._id.toString()) ||
      (driver.assignedBus && driver.assignedBus.toString() === bus._id.toString());

    if (!isAssigned) {
      return res.status(403).json({ message: 'You can only update buses assigned to you' });
    }

    const { status, amenities, notes } = req.body;
    if (status !== undefined) bus.status = status;
    if (amenities !== undefined) {
      bus.amenities = Array.isArray(amenities)
        ? amenities
        : amenities.split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (notes !== undefined) bus.notes = notes;

    await bus.save();
    return res.json({ message: 'Bus details updated successfully', bus });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllBuses,
  getBusById,
  createBus,
  updateBus,
  deleteBus,
  getDriverBuses,
  updateDriverBusDetails
};

