const Ticket = require('../models/Ticket');

const getMyTickets = async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ user: req.user._id })
      .populate('booking')
      .sort({ createdAt: -1 });
    return res.json({ tickets });
  } catch (error) {
    return next(error);
  }
};

const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate('booking');
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (req.user.role === 'passenger' && ticket.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    return res.json({ ticket });
  } catch (error) {
    return next(error);
  }
};

const getTicketByBooking = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOne({ booking: req.params.bookingId }).populate('booking');
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found for this booking' });
    }

    if (req.user.role === 'passenger' && ticket.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    return res.json({ ticket });
  } catch (error) {
    return next(error);
  }
};

const getAllTickets = async (req, res, next) => {
  try {
    const tickets = await Ticket.find()
      .populate('user', 'name email phone')
      .populate('booking', 'bookingId bookingStatus paymentStatus')
      .sort({ createdAt: -1 });
    return res.json({ tickets });
  } catch (error) {
    return next(error);
  }
};

const updateTicketStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const valid = ['Valid', 'Used', 'Cancelled'];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: 'Invalid ticket status' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    ticket.status = status;
    await ticket.save();
    return res.json({ message: `Ticket marked as ${status}`, ticket });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyTickets,
  getTicketById,
  getTicketByBooking,
  getAllTickets,
  updateTicketStatus
};

