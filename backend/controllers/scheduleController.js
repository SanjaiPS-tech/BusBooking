const Schedule = require('../models/Schedule');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Driver = require('../models/Driver');
const Seat = require('../models/Seat');
const Booking = require('../models/Booking');
const { createSeatsForSchedule } = require('../utils/generators');

const searchSchedules = async (req, res, next) => {
  try {
    const { source, destination, date, busType, includeCancelled } = req.query;

    const query = {};
    if (date) {
      query.journeyDate = date;
    }
    if (!includeCancelled) {
      query.tripStatus = { $ne: 'Cancelled' };
    }

    if (source || destination) {
      const routeQuery = {};
      if (source) routeQuery.source = new RegExp(source.trim(), 'i');
      if (destination) routeQuery.destination = new RegExp(destination.trim(), 'i');
      const matchingRoutes = await Route.find(routeQuery).select('_id');
      query.route = { $in: matchingRoutes.map((r) => r._id) };
    }

    if (busType) {
      const matchingBuses = await Bus.find({ busType }).select('_id');
      query.bus = { $in: matchingBuses.map((b) => b._id) };
    }

    const schedules = await Schedule.find(query)
      .populate('bus')
      .populate('route')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' }
      })
      .sort({ journeyDate: 1, departureTime: 1 });

    return res.json({ schedules });
  } catch (error) {
    return next(error);
  }
};

const getScheduleById = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id)
      .populate('bus')
      .populate('route')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' }
      });

    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    return res.json({ schedule });
  } catch (error) {
    return next(error);
  }
};

const getScheduleSeats = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id).populate('bus').populate('route');
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    let seats = await Seat.find({ schedule: schedule._id }).sort({ row: 1, column: 1 });
    if (seats.length === 0 && schedule.bus) {
      await createSeatsForSchedule(schedule._id, schedule.bus);
      seats = await Seat.find({ schedule: schedule._id }).sort({ row: 1, column: 1 });
    }

    return res.json({ schedule, seats });
  } catch (error) {
    return next(error);
  }
};

const createSchedule = async (req, res, next) => {
  try {
    const { bus, route, driver, journeyDate, departureTime, arrivalTime, fare, tripStatus } = req.body;

    if (!bus || !route || !journeyDate || !departureTime || !arrivalTime) {
      return res.status(400).json({
        message: 'Bus, route, journey date, departure time, and arrival time are required'
      });
    }

    const busDoc = await Bus.findById(bus);
    if (!busDoc) {
      return res.status(404).json({ message: 'Selected bus not found' });
    }
    const routeDoc = await Route.findById(route);
    if (!routeDoc) {
      return res.status(404).json({ message: 'Selected route not found' });
    }

    const assignedDriverId = driver || busDoc.driver || null;
    const resolvedFare = fare ? Number(fare) : routeDoc.baseFare;

    const schedule = await Schedule.create({
      bus: busDoc._id,
      route: routeDoc._id,
      driver: assignedDriverId,
      journeyDate,
      departureTime: departureTime.trim(),
      arrivalTime: arrivalTime.trim(),
      fare: resolvedFare,
      tripStatus: tripStatus || 'Scheduled',
      totalSeats: busDoc.totalSeats,
      availableSeats: busDoc.totalSeats
    });

    await createSeatsForSchedule(schedule._id, busDoc);

    const populated = await Schedule.findById(schedule._id)
      .populate('bus')
      .populate('route')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' }
      });

    return res.status(201).json({ message: 'Schedule created and seats initialized', schedule: populated });
  } catch (error) {
    return next(error);
  }
};

const updateSchedule = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const { bus, route, driver, journeyDate, departureTime, arrivalTime, fare, tripStatus } = req.body;
    if (bus !== undefined) schedule.bus = bus;
    if (route !== undefined) schedule.route = route;
    if (driver !== undefined) schedule.driver = driver || null;
    if (journeyDate !== undefined) schedule.journeyDate = journeyDate;
    if (departureTime !== undefined) schedule.departureTime = departureTime.trim();
    if (arrivalTime !== undefined) schedule.arrivalTime = arrivalTime.trim();
    if (fare !== undefined) schedule.fare = Number(fare);
    if (tripStatus !== undefined) schedule.tripStatus = tripStatus;

    await schedule.save();

    const populated = await Schedule.findById(schedule._id)
      .populate('bus')
      .populate('route')
      .populate({
        path: 'driver',
        populate: { path: 'user', select: 'name phone' }
      });

    return res.json({ message: 'Schedule updated successfully', schedule: populated });
  } catch (error) {
    return next(error);
  }
};

const deleteSchedule = async (req, res, next) => {
  try {
    const schedule = await Schedule.findById(req.params.id);
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const activeBookings = await Booking.countDocuments({
      schedule: schedule._id,
      bookingStatus: 'Confirmed'
    });
    if (activeBookings > 0) {
      return res.status(400).json({
        message: 'Cannot delete a schedule with confirmed bookings. Cancel it instead.'
      });
    }

    await Seat.deleteMany({ schedule: schedule._id });
    await schedule.deleteOne();
    return res.json({ message: 'Schedule and its seats deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

const getDriverSchedules = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const assignedBuses = await Bus.find({ driver: driver._id }).select('_id');
    const busIds = assignedBuses.map((b) => b._id);
    if (driver.assignedBus) busIds.push(driver.assignedBus);

    const schedules = await Schedule.find({
      $or: [{ driver: driver._id }, { bus: { $in: busIds } }]
    })
      .populate('bus')
      .populate('route')
      .sort({ journeyDate: 1, departureTime: 1 });

    return res.json({ driver, schedules });
  } catch (error) {
    return next(error);
  }
};

const updateDriverTripStatus = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const schedule = await Schedule.findById(req.params.id).populate('bus');
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const isDriverAssigned =
      (schedule.driver && schedule.driver.toString() === driver._id.toString()) ||
      (schedule.bus && schedule.bus.driver && schedule.bus.driver.toString() === driver._id.toString());

    if (!isDriverAssigned) {
      return res.status(403).json({ message: 'You are not assigned to this schedule' });
    }

    const { tripStatus } = req.body;
    const validStatuses = ['Scheduled', 'Boarding', 'In Transit', 'Completed', 'Delayed', 'Cancelled'];
    if (!validStatuses.includes(tripStatus)) {
      return res.status(400).json({ message: 'Invalid trip status' });
    }

    schedule.tripStatus = tripStatus;
    await schedule.save();

    if (tripStatus === 'In Transit' || tripStatus === 'Boarding') {
      driver.status = 'On Trip';
      await driver.save();
    } else if (tripStatus === 'Completed' || tripStatus === 'Scheduled') {
      driver.status = 'Available';
      await driver.save();
    }

    return res.json({ message: 'Trip status updated successfully', schedule });
  } catch (error) {
    return next(error);
  }
};

const getSchedulePassengers = async (req, res, next) => {
  try {
    const driver = await Driver.findOne({ user: req.user._id });
    if (!driver && req.user.role !== 'admin') {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const schedule = await Schedule.findById(req.params.id).populate('bus').populate('route');
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    if (req.user.role === 'driver') {
      const isDriverAssigned =
        (schedule.driver && schedule.driver.toString() === driver._id.toString()) ||
        (schedule.bus && schedule.bus.driver && schedule.bus.driver.toString() === driver._id.toString());
      if (!isDriverAssigned) {
        return res.status(403).json({ message: 'Access denied for this schedule' });
      }
    }

    const bookings = await Booking.find({
      schedule: schedule._id,
      bookingStatus: { $ne: 'Cancelled' }
    })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    return res.json({ schedule, bookings });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  searchSchedules,
  getScheduleById,
  getScheduleSeats,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getDriverSchedules,
  updateDriverTripStatus,
  getSchedulePassengers
};

