const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const { generateUniqueCode, generateVerificationCode } = require('../utils/generators');

const detectCardBrand = (cardNumber) => {
  const cleaned = cardNumber.replace(/\s+/g, '');
  if (cleaned.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(cleaned)) return 'Mastercard';
  if (/^3[47]/.test(cleaned)) return 'Amex';
  return 'SandboxCard';
};

const processSandboxPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      paymentMethod = 'Card',
      cardNumber = '',
      cardExpiry = '',
      cardCvv = '',
      upiId = '',
      bankName = '',
      walletProvider = '',
      simulateFailure = false
    } = req.body;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    const booking = await Booking.findById(bookingId)
      .populate('bus')
      .populate('route')
      .populate('schedule');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (req.user.role === 'passenger' && booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (booking.bookingStatus === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot pay for a cancelled booking' });
    }

    if (booking.paymentStatus === 'Paid') {
      const existingTicket = await Ticket.findOne({ booking: booking._id });
      const existingPayment = await Payment.findOne({ booking: booking._id, status: 'Success' });
      return res.json({
        message: 'Payment already completed',
        payment: existingPayment,
        booking,
        ticket: existingTicket
      });
    }

    let cardLast4 = '';
    let cardBrand = '';
    let isDeclined = Boolean(simulateFailure);
    let declineReason = 'Simulated payment decline in Sandbox mode';

    if (paymentMethod === 'Card') {
      const cleanedCard = cardNumber.replace(/\s+/g, '');
      if (!/^\d{16}$/.test(cleanedCard)) {
        return res.status(400).json({ message: 'Enter a valid 16-digit test card number' });
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        return res.status(400).json({ message: 'Enter expiry in MM/YY format' });
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        return res.status(400).json({ message: 'Enter a valid 3 or 4 digit CVV' });
      }
      cardLast4 = cleanedCard.slice(-4);
      cardBrand = detectCardBrand(cleanedCard);

      if (cleanedCard.endsWith('0000') || cleanedCard.startsWith('400000')) {
        isDeclined = true;
        declineReason = 'Test card declined by SandboxPay (400000 / *0000 test rule)';
      }
    } else if (paymentMethod === 'UPI') {
      if (!upiId || !upiId.includes('@')) {
        return res.status(400).json({ message: 'Enter a valid UPI ID (e.g. name@sandboxupi)' });
      }
      if (upiId.toLowerCase().startsWith('fail@')) {
        isDeclined = true;
        declineReason = 'UPI transaction declined by SandboxPay';
      }
    } else if (paymentMethod === 'NetBanking') {
      if (!bankName) {
        return res.status(400).json({ message: 'Please select a test bank' });
      }
    } else if (paymentMethod === 'Wallet') {
      if (!walletProvider) {
        return res.status(400).json({ message: 'Please select a wallet provider' });
      }
    }

    if (isDeclined) {
      const failedPayment = await Payment.create({
        transactionId: generateUniqueCode('TXN'),
        booking: booking._id,
        user: booking.user,
        amount: booking.totalAmount,
        currency: 'USD',
        paymentMethod,
        gateway: 'SandboxPay',
        cardLast4,
        cardBrand,
        status: 'Failed',
        gatewayMessage: declineReason
      });

      booking.paymentStatus = 'Failed';
      await booking.save();

      return res.status(402).json({
        message: declineReason,
        payment: failedPayment,
        booking
      });
    }

    const payment = await Payment.create({
      transactionId: generateUniqueCode('TXN'),
      booking: booking._id,
      user: booking.user,
      amount: booking.totalAmount,
      currency: 'USD',
      paymentMethod,
      gateway: 'SandboxPay',
      cardLast4,
      cardBrand,
      status: 'Success',
      gatewayMessage: `SandboxPay ${paymentMethod} payment approved`,
      paidAt: new Date()
    });

    booking.paymentStatus = 'Paid';
    booking.bookingStatus = 'Confirmed';
    await booking.save();

    let ticket = await Ticket.findOne({ booking: booking._id });
    if (!ticket) {
      ticket = await Ticket.create({
        ticketNumber: generateUniqueCode('TKT'),
        booking: booking._id,
        bookingId: booking.bookingId,
        user: booking.user,
        schedule: booking.schedule._id,
        passengerName: booking.passengers[0]?.name || booking.contactName,
        seatNumbers: booking.seatNumbers,
        source: booking.route.source,
        destination: booking.route.destination,
        journeyDate: booking.journeyDate,
        departureTime: booking.schedule.departureTime,
        arrivalTime: booking.schedule.arrivalTime,
        busNumber: booking.bus.busNumber,
        busName: booking.bus.busName,
        totalFare: booking.totalAmount,
        status: 'Valid',
        verificationCode: generateVerificationCode(),
        issuedAt: new Date()
      });
    }

    return res.status(201).json({
      message: 'Payment successful! Ticket generated.',
      payment,
      booking,
      ticket
    });
  } catch (error) {
    return next(error);
  }
};

const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('booking', 'bookingId journeyDate totalAmount bookingStatus')
      .sort({ createdAt: -1 });
    return res.json({ payments });
  } catch (error) {
    return next(error);
  }
};

const getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('booking', 'bookingId journeyDate bookingStatus')
      .sort({ createdAt: -1 });
    return res.json({ payments });
  } catch (error) {
    return next(error);
  }
};

const refundPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment record not found' });
    }
    if (payment.status !== 'Success') {
      return res.status(400).json({ message: 'Only successful payments can be refunded' });
    }

    payment.status = 'Refunded';
    payment.refundedAt = new Date();
    payment.gatewayMessage = 'Refunded by admin via SandboxPay';
    await payment.save();

    await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'Refunded' });

    return res.json({ message: 'Payment refunded successfully', payment });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  processSandboxPayment,
  getMyPayments,
  getAllPayments,
  refundPayment
};

