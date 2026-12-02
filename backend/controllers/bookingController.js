const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Schedule = require('../models/Schedule');
const Seat = require('../models/Seat');
const Ticket = require('../models/Ticket');
const Payment = require('../models/Payment');
const {
  generateUniqueCode,
  syncScheduleAvailableSeats
} = require('../utils/generators');

const createBooking = async (req, res, next) => {
  const bookingObjectId = new mongoose.Types.ObjectId();

  try {
    const {
      scheduleId,
      seatNumbers,
      passengers,
      contactName,
      contactEmail,
      contactPhone
    } = req.body;

    if (!scheduleId || !Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      return res.status(400).json({ message: 'Schedule and at least one seat are required' });
    }

    const normalizedSeats = [...new Set(seatNumbers.map((s) => String(s).trim().toUpperCase()))];
    if (normalizedSeats.length !== seatNumbers.length) {
      return res.status(400).json({ message: 'Duplicate seat numbers are not allowed' });
    }

    if (!Array.isArray(passengers) || passengers.length !== normalizedSeats.length) {
      return res.status(400).json({ message: 'Passenger details must match the selected seats' });
    }

    if (!contactName || !contactEmail || !contactPhone) {
      return res.status(400).json({ message: 'Contact name, email, and phone are required' });
    }

    const schedule = await Schedule.findById(scheduleId).populate('bus').populate('route');
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    if (schedule.tripStatus === 'Cancelled' || schedule.tripStatus === 'Completed') {
      return res.status(400).json({
        message: `Cannot book seats on a ${schedule.tripStatus.toLowerCase()} trip`
      });
    }

    // Atomic conditional update to prevent double booking across concurrent requests
    const lockResult = await Seat.updateMany(
      {
        schedule: schedule._id,
        seatNumber: { $in: normalizedSeats },
        status: 'Available'
      },
      {
        $set: {
          status: 'Booked',
          bookedBy: req.user._id,
          booking: bookingObjectId
        }
      }
    );

    if (lockResult.modifiedCount !== normalizedSeats.length) {
      await Seat.updateMany(
        {
          schedule: schedule._id,
          booking: bookingObjectId
        },
        {
          $set: {
            status: 'Available',
            bookedBy: null,
            booking: null
          }
        }
      );
      return res.status(409).json({
        message: 'One or more selected seats have already been booked. Please refresh and select available seats.'
      });
    }

    const totalAmount = schedule.fare * normalizedSeats.length;

    const booking = await Booking.create({
      _id: bookingObjectId,
      bookingId: generateUniqueCode('BB'),
      user: req.user._id,
      schedule: schedule._id,
      bus: schedule.bus._id,
      route: schedule.route._id,
      seatNumbers: normalizedSeats,
      passengers: passengers.map((p, idx) => ({
        name: p.name.trim(),
        age: Number(p.age),
        gender: p.gender || 'Male',
        seatNumber: (p.seatNumber || normalizedSeats[idx]).toUpperCase()
      })),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      journeyDate: schedule.journeyDate,
      totalAmount,
      bookingStatus: 'Pending',
      paymentStatus: 'Pending'
    });

    await syncScheduleAvailableSeats(schedule._id);

    const populatedBooking = await Booking.findById(booking._id)
      .populate('bus')
      .populate('route')
      .populate('schedule');

    return res.status(201).json({
      message: 'Seats reserved. Complete payment to confirm booking.',
      booking: populatedBooking
    });
  } catch (error) {
    await Seat.updateMany(
      { booking: bookingObjectId },
      { $set: { status: 'Available', bookedBy: null, booking: null } }
    );
    return next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('bus')
      .populate('route')
      .populate('schedule')
      .sort({ createdAt: -1 });

    const bookingIds = bookings.map((b) => b._id);
    const [tickets, payments] = await Promise.all([
      Ticket.find({ booking: { $in: bookingIds } }),
      Payment.find({ booking: { $in: bookingIds } }).sort({ createdAt: -1 })
    ]);

    const ticketMap = new Map(tickets.map((t) => [t.booking.toString(), t]));
    const paymentMap = new Map();
    for (const p of payments) {
      const key = p.booking.toString();
      if (!paymentMap.has(key)) paymentMap.set(key, p);
    }

    const enriched = bookings.map((b) => ({
      ...b.toObject(),
      ticket: ticketMap.get(b._id.toString()) || null,
      payment: paymentMap.get(b._id.toString()) || null
    }));

    return res.json({ bookings: enriched });
  } catch (error) {
    return next(error);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('bus')
      .populate('route')
      .populate('schedule');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (req.user.role === 'passenger' && booking.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const [ticket, payments] = await Promise.all([
      Ticket.findOne({ booking: booking._id }),
      Payment.find({ booking: booking._id }).sort({ createdAt: -1 })
    ]);

    return res.json({
      booking,
      ticket,
      payment: payments[0] || null
    });
  } catch (error) {
    return next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (req.user.role === 'passenger' && booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only cancel your own bookings' });
    }

    if (booking.bookingStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    booking.bookingStatus = 'Cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = req.body.reason || 'Cancelled by user';

    await Seat.updateMany(
      { booking: booking._id },
      { $set: { status: 'Available', bookedBy: null, booking: null } }
    );

    await syncScheduleAvailableSeats(booking.schedule);

    await Ticket.updateMany(
      { booking: booking._id },
      { $set: { status: 'Cancelled' } }
    );

    const paidPayment = await Payment.findOne({ booking: booking._id, status: 'Success' });
    if (paidPayment) {
      paidPayment.status = 'Refunded';
      paidPayment.refundedAt = new Date();
      paidPayment.gatewayMessage = 'Refund processed via SandboxPay';
      await paidPayment.save();
      booking.paymentStatus = 'Refunded';
    }

    await booking.save();

    return res.json({
      message: paidPayment
        ? 'Booking cancelled, seats released, and payment refunded'
        : 'Booking cancelled and seats released',
      booking
    });
  } catch (error) {
    return next(error);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email phone')
      .populate('bus', 'busNumber busName busType')
      .populate('route', 'source destination routeName')
      .populate('schedule', 'journeyDate departureTime arrivalTime tripStatus')
      .sort({ createdAt: -1 });

    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
};

const updateBookingStatus = async (req, res, next) => {
  try {
    const { bookingStatus } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (bookingStatus === 'Cancelled' && booking.bookingStatus !== 'Cancelled') {
      req.body.reason = req.body.reason || 'Cancelled by admin';
      return cancelBooking(req, res, next);
    }

    booking.bookingStatus = bookingStatus;
    await booking.save();
    return res.json({ message: 'Booking status updated', booking });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings,
  updateBookingStatus
};

