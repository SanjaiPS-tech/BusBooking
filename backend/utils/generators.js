const crypto = require('crypto');
const Seat = require('../models/Seat');
const Schedule = require('../models/Schedule');

const generateUniqueCode = (prefix) => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  const timestampPart = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${timestampPart}${randomPart}`;
};

const generateVerificationCode = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

const buildSeatDocsForSchedule = (scheduleId, bus) => {
  const totalSeats = Number(bus.totalSeats) || 32;
  const isSleeper = bus.busType === 'AC Sleeper';
  const seats = [];
  const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const cols = isSleeper ? 3 : 4;

  for (let index = 0; index < totalSeats; index += 1) {
    const rowIdx = Math.floor(index / cols);
    const colIdx = (index % cols) + 1;
    const rowLetter = rowLetters[rowIdx] || `R${rowIdx + 1}`;
    const seatNumber = `${rowLetter}${colIdx}`;

    let seatType = 'Aisle';
    if (isSleeper) {
      seatType = 'Sleeper';
    } else if (colIdx === 1 || colIdx === cols) {
      seatType = 'Window';
    }

    const deck = isSleeper && index >= Math.ceil(totalSeats / 2) ? 'Upper' : 'Lower';

    seats.push({
      schedule: scheduleId,
      bus: bus._id,
      seatNumber,
      row: rowIdx + 1,
      column: colIdx,
      seatType,
      deck,
      status: 'Available'
    });
  }

  return seats;
};

const createSeatsForSchedule = async (scheduleId, bus) => {
  const existingCount = await Seat.countDocuments({ schedule: scheduleId });
  if (existingCount > 0) return existingCount;

  const docs = buildSeatDocsForSchedule(scheduleId, bus);
  await Seat.insertMany(docs);
  return docs.length;
};

const syncScheduleAvailableSeats = async (scheduleId) => {
  const availableCount = await Seat.countDocuments({
    schedule: scheduleId,
    status: 'Available'
  });
  await Schedule.findByIdAndUpdate(scheduleId, { availableSeats: availableCount });
  return availableCount;
};

module.exports = {
  generateUniqueCode,
  generateVerificationCode,
  buildSeatDocsForSchedule,
  createSeatsForSchedule,
  syncScheduleAvailableSeats
};

