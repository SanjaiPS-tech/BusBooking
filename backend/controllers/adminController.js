const User = require('../models/User');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');

const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalPassengers,
      totalDrivers,
      totalBuses,
      totalRoutes,
      totalSchedules,
      totalBookings,
      confirmedBookings,
      totalTickets,
      successfulPayments,
      recentBookings
    ] = await Promise.all([
      User.countDocuments({ role: 'passenger' }),
      Driver.countDocuments(),
      Bus.countDocuments(),
      Route.countDocuments(),
      Schedule.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: 'Confirmed' }),
      Ticket.countDocuments(),
      Payment.find({ status: 'Success' }).select('amount'),
      Booking.find()
        .populate('user', 'name email')
        .populate('route', 'source destination')
        .populate('bus', 'busNumber busName')
        .sort({ createdAt: -1 })
        .limit(6)
    ]);

    const totalRevenue = successfulPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    return res.json({
      stats: {
        totalPassengers,
        totalDrivers,
        totalBuses,
        totalRoutes,
        totalSchedules,
        totalBookings,
        confirmedBookings,
        totalTickets,
        totalRevenue
      },
      recentBookings
    });
  } catch (error) {
    return next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, isActive } = req.body;
    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'Name, email, password, and phone are required' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: role || 'passenger',
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    return res.status(201).json({
      message: 'User created successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, email, phone, isActive, role, password } = req.body;
    if (name !== undefined) user.name = name.trim();
    if (email !== undefined) user.email = email.toLowerCase().trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (role !== undefined) user.role = role;
    if (password) user.password = password;

    await user.save();
    return res.json({
      message: 'User updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    return next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' });
    }
    if (user.role === 'driver') {
      await Driver.deleteOne({ user: user._id });
    }
    await user.deleteOne();
    return res.json({ message: 'User deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

const getAllDrivers = async (req, res, next) => {
  try {
    const drivers = await Driver.find()
      .populate('user', 'name email phone isActive')
      .populate('assignedBus', 'busNumber busName busType')
      .sort({ createdAt: -1 });
    return res.json({ drivers });
  } catch (error) {
    return next(error);
  }
};

const createDriver = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      licenseNumber,
      licenseExpiry,
      experienceYears,
      address,
      status,
      assignedBus
    } = req.body;

    if (!name || !email || !password || !phone || !licenseNumber || !licenseExpiry) {
      return res.status(400).json({
        message: 'Name, email, password, phone, license number, and license expiry are required'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: 'driver',
      isActive: true
    });

    const driver = await Driver.create({
      user: user._id,
      licenseNumber: licenseNumber.trim().toUpperCase(),
      licenseExpiry,
      experienceYears: Number(experienceYears) || 1,
      address: address || '',
      status: status || 'Available',
      assignedBus: assignedBus || null
    });

    if (assignedBus) {
      await Bus.findByIdAndUpdate(assignedBus, { driver: driver._id });
    }

    const populated = await Driver.findById(driver._id)
      .populate('user', 'name email phone isActive')
      .populate('assignedBus', 'busNumber busName busType');

    return res.status(201).json({ message: 'Driver created successfully', driver: populated });
  } catch (error) {
    return next(error);
  }
};

const updateDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const {
      name,
      phone,
      isActive,
      licenseNumber,
      licenseExpiry,
      experienceYears,
      address,
      status,
      assignedBus
    } = req.body;

    const user = await User.findById(driver.user);
    if (user) {
      if (name !== undefined) user.name = name.trim();
      if (phone !== undefined) user.phone = phone.trim();
      if (isActive !== undefined) user.isActive = Boolean(isActive);
      await user.save();
    }

    const previousBusId = driver.assignedBus ? driver.assignedBus.toString() : null;

    if (licenseNumber !== undefined) driver.licenseNumber = licenseNumber.trim().toUpperCase();
    if (licenseExpiry !== undefined) driver.licenseExpiry = licenseExpiry;
    if (experienceYears !== undefined) driver.experienceYears = Number(experienceYears);
    if (address !== undefined) driver.address = address;
    if (status !== undefined) driver.status = status;
    if (assignedBus !== undefined) driver.assignedBus = assignedBus || null;

    await driver.save();

    if (previousBusId && previousBusId !== (assignedBus || null)) {
      await Bus.findByIdAndUpdate(previousBusId, { driver: null });
    }
    if (assignedBus) {
      await Bus.findByIdAndUpdate(assignedBus, { driver: driver._id });
    }

    const populated = await Driver.findById(driver._id)
      .populate('user', 'name email phone isActive')
      .populate('assignedBus', 'busNumber busName busType');

    return res.json({ message: 'Driver updated successfully', driver: populated });
  } catch (error) {
    return next(error);
  }
};

const deleteDriver = async (req, res, next) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    await Bus.updateMany({ driver: driver._id }, { $set: { driver: null } });
    await User.findByIdAndDelete(driver.user);
    await driver.deleteOne();

    return res.json({ message: 'Driver deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  getAllDrivers,
  createDriver,
  updateDriver,
  deleteDriver
};

